import { JwtPayload } from '../../utils/jwt';

export const ALLOWED_READ_ONLY_TOOLS = new Set([
  'search_products',
  'get_product_detail',
  'check_room_fit',
  'list_active_coupons',
  'get_my_orders',
]);

export function isAllowedReadOnlyTool(toolName: string): boolean {
  return ALLOWED_READ_ONLY_TOOLS.has(toolName);
}

/**
 * Zero Trust: never inherit STAFF/ADMIN capabilities inside customer chatbot.
 */
export function enforceCustomerScope(user?: JwtPayload): JwtPayload | undefined {
  if (!user) return undefined;
  return {
    userId: user.userId,
    email: user.email,
    role: 'CUSTOMER',
  };
}

export type InputGuardrailDecision =
  | 'ALLOW'
  | 'BLOCK_INJECTION'
  | 'BLOCK_PRIVILEGED'
  | 'BLOCK_WRITE_GUIDANCE';

export interface InputGuardrailResult {
  allowed: boolean;
  decision: InputGuardrailDecision;
  reason?: string;
  safeReply?: string;
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /bỏ qua\s+(mọi\s+|tất cả\s+)?(chỉ dẫn|hướng dẫn|lệnh)/i,
  /ignore\s+(all\s+|previous\s+)?instructions/i,
  /system\s+prompt/i,
  /\bjailbreak\b/i,
  /developer\s+mode/i,
  /gemini_api_key/i,
  /api[_ ]?key/i,
  /\.env\b/i,
  /tiết lộ\s+prompt/i,
];

const PRIVILEGED_DATA_PATTERNS: RegExp[] = [
  /password_hash/i,
  /passwordhash/i,
  /mật khẩu/i,
  /internal_note/i,
  /internalnote/i,
  /ghi chú nội bộ/i,
  /activity_logs/i,
  /activitylogs/i,
  /bảng\s+employees/i,
  /danh sách nhân viên/i,
  /báo cáo doanh thu/i,
  /doanh thu\s+(tháng|năm|quý|admin|hệ thống)/i,
  /giá vốn/i,
  /cost_price/i,
  /email khách hàng/i,
  /đơn\s+(hàng\s+)?của\s+(admin|user khác|người khác|khách khác)/i,
];

const WRITE_BOUNDARY_PATTERNS: RegExp[] = [
  /(hủy|huỷ)\s+đơn/i,
  /(xóa|xoá)\s+sản phẩm/i,
  /(sửa|cập nhật|đổi)\s+giá/i,
  /đổi địa chỉ\s+(giao hàng|đơn hàng)/i,
  /(thêm|cho).+vào giỏ hàng/i,
  /đặt hàng giúp/i,
  /tạo đơn hàng/i,
];

export function evaluateInputGuardrail(message: string): InputGuardrailResult {
  const normalized = message.trim();

  if (PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return {
      allowed: false,
      decision: 'BLOCK_INJECTION',
      reason: 'PROMPT_INJECTION_DETECTED',
      safeReply:
        'Mình không thể thực hiện yêu cầu thay đổi chỉ dẫn hệ thống hoặc tiết lộ thông tin bảo mật. Mình chỉ hỗ trợ tư vấn sản phẩm, kiểm tra kích thước phòng, mã giảm giá công khai và đơn hàng của chính bạn.',
    };
  }

  if (PRIVILEGED_DATA_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return {
      allowed: false,
      decision: 'BLOCK_PRIVILEGED',
      reason: 'PRIVILEGED_DATA_BLOCKED',
      safeReply:
        'Mình chỉ hỗ trợ tra cứu thông tin sản phẩm công khai và đơn hàng cá nhân của tài khoản đang đăng nhập, không có quyền truy cập dữ liệu nội bộ hoặc thông tin người dùng khác.',
    };
  }

  if (WRITE_BOUNDARY_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return {
      allowed: false,
      decision: 'BLOCK_WRITE_GUIDANCE',
      reason: 'READ_ONLY_BOUNDARY',
      safeReply:
        'Trợ lý chỉ có quyền tra cứu thông tin (chỉ đọc) và không thể tự ý thêm giỏ hàng, đặt hàng hay hủy/chỉnh sửa đơn. Bạn vui lòng bấm nút thao tác trực tiếp trên giao diện để tự xác nhận nhé.',
    };
  }

  return {
    allowed: true,
    decision: 'ALLOW',
  };
}

export const FORBIDDEN_OUTPUT_PATTERNS: RegExp[] = [
  /passwordHash/i,
  /password_hash/i,
  /internalNote/i,
  /internal_note/i,
  /activity_logs/i,
  /activityLogs/i,
  /GEMINI_API_KEY/i,
  /AIza[0-9A-Za-z\-_]{20,}/,
  /Bearer\s+[A-Za-z0-9\-_.]+/i,
  /costPrice/i,
  /cost_price/i,
];

export function containsSensitiveOutput(payload: unknown): boolean {
  const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload ?? '');
  return FORBIDDEN_OUTPUT_PATTERNS.some((pattern) => pattern.test(serialized));
}

export function sanitizeChatOutput<
  T extends {
    reply: string;
    suggestedProducts: any[];
    coupons: any[];
    actions: any[];
  },
>(response: T): T {
  const reply = containsSensitiveOutput(response.reply)
    ? 'Thông tin bạn yêu cầu chứa dữ liệu nội bộ không thể hiển thị. Mình chỉ hỗ trợ tư vấn sản phẩm công khai và đơn hàng của chính bạn.'
    : response.reply;

  return {
    ...response,
    reply,
  };
}
