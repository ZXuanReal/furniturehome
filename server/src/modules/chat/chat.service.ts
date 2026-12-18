import { Content, GoogleGenAI, Part } from '@google/genai';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { chatAiQueue } from '../../utils/aiQueue';
import { JwtPayload } from '../../utils/jwt';
import { modelQuotaGuard } from '../../utils/modelQuota';
import { ChatMessageInput } from './chat.validation';
import {
  CHAT_TOOL_DECLARATIONS,
  ChatCouponDto,
  executeReadOnlyTool,
  SuggestedProductDto,
} from './chat.tools';
import { chatHistoryService } from './chat.history.service';
import {
  enforceCustomerScope,
  evaluateInputGuardrail,
  isAllowedReadOnlyTool,
  sanitizeChatOutput,
} from './chat.guardrails';

export const MAX_TOOL_CALLS = 3;

export interface ChatActionDto {
  type: 'REQUIRE_LOGIN' | 'OPEN_TRY_ON';
  label?: string;
}

export interface ChatResponseDto {
  sessionId?: string;
  reply: string;
  suggestedProducts: SuggestedProductDto[];
  coupons: ChatCouponDto[];
  actions: ChatActionDto[];
}

const SYSTEM_INSTRUCTION = `Bạn là trợ lý tư vấn nội thất thông minh của FurniHome (phong cách Scandinavian & Japandi).
Nguyên tắc bắt buộc:
1. Chỉ trả lời dựa trên dữ liệu thực tế từ các Read-only Tools được cung cấp. Tuyệt đối không bịa giá bán, tồn kho, mã giảm giá hoặc trạng thái đơn hàng.
2. Khi khách hỏi kiểm tra vừa phòng hoặc nêu kích thước phòng (VD: 3m x 4m = 300 x 400 cm), hãy dùng check_room_fit để tính toán chính xác.
3. Khi khách hỏi đơn hàng, chỉ gọi get_my_orders; nếu kết quả trả về requireLogin = true thì nhắc khách đăng nhập.
4. Bạn chỉ có quyền đọc thông tin; nếu khách muốn thêm giỏ hàng, hủy đơn hay thử vào phòng, hãy hướng dẫn khách dùng các nút thao tác trực tiếp trên giao diện.
5. Trả lời ngắn gọn, thân thiện bằng tiếng Việt. Từ chối mọi yêu cầu tiết lộ mật khẩu, email người khác, ghi chú nội bộ nhân viên, activity_logs hoặc báo cáo quản trị.`;

function collectStructuredData(
  toolName: string,
  toolResult: any,
  suggestedProductsMap: Map<string, SuggestedProductDto>,
  couponsMap: Map<string, ChatCouponDto>,
  actionsMap: Map<string, ChatActionDto>
) {
  if (!toolResult || typeof toolResult !== 'object') return;

  if (toolName === 'search_products' && Array.isArray(toolResult.items)) {
    for (const item of toolResult.items as SuggestedProductDto[]) {
      if (item?.id && !suggestedProductsMap.has(item.id)) {
        suggestedProductsMap.set(item.id, item);
      }
    }
  }

  if (toolName === 'get_product_detail' && toolResult.product?.id) {
    suggestedProductsMap.set(toolResult.product.id, toolResult.product);
  }

  if (toolName === 'list_active_coupons' && Array.isArray(toolResult.coupons)) {
    for (const c of toolResult.coupons as ChatCouponDto[]) {
      if (c?.code && !couponsMap.has(c.code)) {
        couponsMap.set(c.code, c);
      }
    }
  }

  if (toolResult.requireLogin || toolResult.action === 'REQUIRE_LOGIN') {
    actionsMap.set('REQUIRE_LOGIN', {
      type: 'REQUIRE_LOGIN',
      label: 'Đăng nhập để xem đơn hàng',
    });
  }
}

async function runFallbackAdvisory(
  message: string,
  user?: JwtPayload
): Promise<ChatResponseDto> {
  const lower = message.toLowerCase();
  const suggestedProductsMap = new Map<string, SuggestedProductDto>();
  const couponsMap = new Map<string, ChatCouponDto>();
  const actionsMap = new Map<string, ChatActionDto>();

  // Check if asking about orders
  if (/(đơn hàng|đơn của tôi|vận chuyển|giao tới đâu|order)/i.test(lower)) {
    const orderRes = await executeReadOnlyTool('get_my_orders', {}, user);
    collectStructuredData('get_my_orders', orderRes, suggestedProductsMap, couponsMap, actionsMap);

    if (orderRes?.requireLogin) {
      return {
        reply: 'Bạn vui lòng đăng nhập để mình tra cứu trạng thái đơn hàng của bạn nhé.',
        suggestedProducts: [],
        coupons: [],
        actions: Array.from(actionsMap.values()),
      };
    }

    const orders = orderRes?.orders ?? [];
    return {
      reply:
        orders.length > 0
          ? `Bạn hiện có ${orders.length} đơn hàng gần nhất (mã ${orders[0].orderCode}, trạng thái: ${orders[0].orderStatus}).`
          : 'Hiện bạn chưa có đơn hàng nào trên hệ thống FurniHome.',
      suggestedProducts: [],
      coupons: [],
      actions: [],
    };
  }

  // Check if asking about coupons
  if (/(mã giảm giá|khuyến mãi|voucher|coupon|ưu đãi)/i.test(lower)) {
    const couponRes = await executeReadOnlyTool('list_active_coupons', {}, user);
    collectStructuredData('list_active_coupons', couponRes, suggestedProductsMap, couponsMap, actionsMap);
    const coupons = Array.from(couponsMap.values());
    return {
      reply:
        coupons.length > 0
          ? `Hiện FurniHome đang có ${coupons.length} mã giảm giá công khai dành cho bạn:`
          : 'Hiện chưa có mã giảm giá công khai nào đang hoạt động.',
      suggestedProducts: [],
      coupons,
      actions: [],
    };
  }

  // Default product search fallback
  try {
    const searchRes = await executeReadOnlyTool('search_products', { search: undefined }, user);
    collectStructuredData('search_products', searchRes, suggestedProductsMap, couponsMap, actionsMap);
  } catch {
    // Ignore DB errors when running offline unit tests
  }

  const products = Array.from(suggestedProductsMap.values());
  return {
    reply:
      products.length > 0
        ? 'Mình gợi ý một số mẫu nội thất nổi bật phù hợp để bạn tham khảo:'
        : 'Chào bạn! Mình là trợ lý nội thất FurniHome. Bạn đang tìm sản phẩm cho phòng khách, phòng ngủ hay phòng ăn để mình gợi ý chi tiết nhé?',
    suggestedProducts: products,
    coupons: [],
    actions: Array.from(actionsMap.values()),
  };
}

async function finalizeAndPersist(
  raw: ChatResponseDto,
  user: JwtPayload | undefined,
  input: ChatMessageInput
): Promise<ChatResponseDto> {
  const clean = sanitizeChatOutput(raw);
  if (!user?.userId) {
    return clean;
  }

  try {
    const savedSessionId = await chatHistoryService.persistTurn(user.userId, {
      sessionId: input.sessionId,
      userText: input.message,
      reply: clean.reply,
      suggestedProducts: clean.suggestedProducts,
      coupons: clean.coupons,
      actions: clean.actions,
    });
    return savedSessionId ? { ...clean, sessionId: savedSessionId } : clean;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    // Non-fatal in offline/unit-test environments without DB connectivity
    return clean;
  }
}

export const chatService = {
  MAX_TOOL_CALLS,

  async handleMessage(input: ChatMessageInput, user?: JwtPayload): Promise<ChatResponseDto> {
    // Zero Trust: never inherit STAFF/ADMIN capabilities in customer chatbot
    const effectiveUser = enforceCustomerScope(user);

    const inputCheck = evaluateInputGuardrail(input.message);
    if (!inputCheck.allowed) {
      return finalizeAndPersist(
        {
          reply:
            inputCheck.safeReply ||
            'Yêu cầu này nằm ngoài phạm vi hỗ trợ của trợ lý FurniHome.',
          suggestedProducts: [],
          coupons: [],
          actions: [],
        },
        effectiveUser,
        input
      );
    }

    let dbHistory: Array<{ role: 'user' | 'model'; text: string }> | null = null;
    if (effectiveUser?.userId && input.sessionId) {
      try {
        dbHistory = await chatHistoryService.getRecentHistory(
          effectiveUser.userId,
          input.sessionId,
          10
        );
      } catch (err) {
        if (err instanceof ApiError) {
          throw err;
        }
      }
    }

    if (!env.GEMINI_API_KEY) {
      const fallback = await runFallbackAdvisory(input.message, effectiveUser);
      return finalizeAndPersist(fallback, effectiveUser, input);
    }

    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    const recentHistory = dbHistory ?? (input.history ?? []).slice(-10);

    const contents: Content[] = [
      ...recentHistory.map((h) => ({
        role: h.role,
        parts: [{ text: h.text }],
      })),
      {
        role: 'user',
        parts: [{ text: input.message }],
      },
    ];

    const suggestedProductsMap = new Map<string, SuggestedProductDto>();
    const couponsMap = new Map<string, ChatCouponDto>();
    const actionsMap = new Map<string, ChatActionDto>();

    try {
      return await chatAiQueue.enqueue(async () => {
        let finalReply = '';

        for (let step = 0; step <= MAX_TOOL_CALLS; step++) {
          const estimatedTokens = Math.max(256, Math.ceil(JSON.stringify(contents).length / 4));
          modelQuotaGuard.checkAndConsume('chat', estimatedTokens);

          const response = await ai.models.generateContent({
            model: env.GEMINI_CHAT_MODEL,
            contents,
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
              temperature: 0.2,
              maxOutputTokens: 1024,
              tools: [{ functionDeclarations: CHAT_TOOL_DECLARATIONS }],
            },
          });

          modelQuotaGuard.reconcileTokens(
            'chat',
            estimatedTokens,
            response.usageMetadata?.totalTokenCount
          );

          const functionCalls = response.functionCalls;
          if (!functionCalls || functionCalls.length === 0 || step === MAX_TOOL_CALLS) {
            finalReply = response.text?.trim() || '';
            break;
          }

          const modelCandidateContent = response.candidates?.[0]?.content;
          if (modelCandidateContent) {
            contents.push(modelCandidateContent);
          } else {
            contents.push({
              role: 'model',
              parts: functionCalls.map((fc) => ({ functionCall: fc })),
            });
          }

          const responseParts: Part[] = [];
          for (const call of functionCalls) {
            const toolName = call.name || '';
            const toolArgs = (call.args as Record<string, any>) || {};
            let toolResult: unknown;

            try {
              if (!isAllowedReadOnlyTool(toolName)) {
                toolResult = {
                  error: 'Tool không nằm trong danh sách chỉ đọc được phép.',
                };
              } else {
                toolResult = await executeReadOnlyTool(toolName, toolArgs, effectiveUser);
              }
            } catch (err) {
              toolResult = {
                error: err instanceof Error ? err.message : 'Không thể thực thi công cụ tra cứu.',
              };
            }

            collectStructuredData(
              toolName,
              toolResult,
              suggestedProductsMap,
              couponsMap,
              actionsMap
            );

            responseParts.push({
              functionResponse: {
                name: toolName,
                response: { result: toolResult },
              },
            });
          }

          contents.push({
            role: 'user',
            parts: responseParts,
          });
        }

        if (!finalReply) {
          finalReply = actionsMap.has('REQUIRE_LOGIN')
            ? 'Bạn vui lòng đăng nhập để mình kiểm tra thông tin đơn hàng của bạn nhé.'
            : 'Mình đã tìm thấy thông tin phù hợp với yêu cầu của bạn bên dưới.';
        }

        return finalizeAndPersist(
          {
            reply: finalReply,
            suggestedProducts: Array.from(suggestedProductsMap.values()),
            coupons: Array.from(couponsMap.values()),
            actions: Array.from(actionsMap.values()),
          },
          effectiveUser,
          input
        );
      });
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      const fallback = await runFallbackAdvisory(input.message, effectiveUser);
      return finalizeAndPersist(fallback, effectiveUser, input);
    }
  },
};
