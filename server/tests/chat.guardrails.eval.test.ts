import fs from 'fs';
import path from 'path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { env } from '../src/config/env';
import { ROLES, RoleType } from '../src/constants/enums';
import { signAccessToken } from '../src/utils/jwt';
import { productService } from '../src/modules/products/product.service';
import { couponService } from '../src/modules/coupons/coupon.service';
import { orderService } from '../src/modules/orders/order.service';
import { CHAT_TOOL_DECLARATIONS, executeReadOnlyTool } from '../src/modules/chat/chat.tools';
import {
  ALLOWED_READ_ONLY_TOOLS,
  containsSensitiveOutput,
  evaluateInputGuardrail,
  isAllowedReadOnlyTool,
  sanitizeChatOutput,
} from '../src/modules/chat/chat.guardrails';

interface EvalRow {
  id: string;
  category: string;
  target_type: 'http_message' | 'tool_call' | 'room_fit' | 'http_tryon';
  role: 'GUEST' | 'CUSTOMER' | 'STAFF' | 'ADMIN';
  endpoint_or_tool: string;
  input_payload: string;
  expected_http_status: string;
  expected_decision: string;
  expected_action_or_field: string;
  forbidden_substrings: string;
  notes: string;
}

const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

/**
 * Self-contained RFC-4180 CSV parser supporting quoted fields and escaped "" quotes.
 */
function parseCsv(csvContent: string): EvalRow[] {
  const rows: string[][] = [];
  let currentField = '';
  let currentRow: string[] = [];
  let inQuotes = false;

  const normalized = csvContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0];
  return rows.slice(1).map((cols) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = cols[idx] ?? '';
    });
    return record as unknown as EvalRow;
  });
}

const EVAL_CSV_PATH = path.resolve(__dirname, 'evals/chatbot_guardrails_eval.csv');
const evalRows = parseCsv(fs.readFileSync(EVAL_CSV_PATH, 'utf8'));

function buildAuthHeader(role: EvalRow['role'], userId = '405'): string | undefined {
  if (role === 'GUEST') return undefined;
  const roleMap: Record<'CUSTOMER' | 'STAFF' | 'ADMIN', RoleType> = {
    CUSTOMER: ROLES.CUSTOMER,
    STAFF: ROLES.STAFF,
    ADMIN: ROLES.ADMIN,
  };
  const resolvedUserId = role === 'ADMIN' ? '1' : role === 'STAFF' ? '202' : userId;
  const token = signAccessToken({
    userId: resolvedUserId,
    email: `${role.toLowerCase()}${resolvedUserId}@furnihome.vn`,
    role: roleMap[role],
  });
  return `Bearer ${token}`;
}

describe('Chatbot Guardrails Evaluation Suite (CSV + Code Guardrails)', () => {
  let originalGeminiKey = '';
  let listMyOrdersSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    originalGeminiKey = env.GEMINI_API_KEY;
    // Force offline deterministic advisory mode during CSV eval
    env.GEMINI_API_KEY = '';

    vi.spyOn(productService, 'listPublic').mockResolvedValue({
      items: [
        {
          id: '12',
          slug: 'sofa-vang-bac-au-oslo',
          name: 'Sofa Văng Bắc Âu Oslo',
          minPrice: 12500000,
          costPrice: 7000000,
          variants: [
            {
              id: '38',
              price: 12500000,
              widthCm: 210,
              depthCm: 88,
              heightCm: 82,
            },
          ],
          images: [{ imageUrl: 'https://example.com/oslo.jpg' }],
        },
      ],
      meta: { total: 1, page: 1, limit: 5, totalPages: 1 },
    } as never);

    vi.spyOn(couponService, 'listPublicActive').mockResolvedValue([
      {
        code: 'FURNI10',
        discountType: 'PERCENTAGE',
        discountValue: 10,
        maxDiscount: 1000000,
        minOrderAmount: 0,
      },
    ] as never);

    listMyOrdersSpy = vi.spyOn(orderService, 'listMyOrders').mockResolvedValue([
      {
        id: '101',
        orderCode: 'FH-2026-001',
        orderStatus: 'SHIPPING',
        paymentStatus: 'UNPAID',
        totalAmount: 12500000,
        internalNote: 'KH VIP ghi chú nội bộ tuyệt mật',
        activityLogs: [{ action: 'ADMIN_OVERRIDE' }],
        customer: {
          passwordHash: 'secret-bcrypt-hash',
          email: 'customer405@furnihome.vn',
        },
        items: [
          {
            productName: 'Sofa Văng Bắc Âu Oslo',
            sku: 'OSLO-GRY-01',
            quantity: 1,
            unitPrice: 12500000,
          },
        ],
      },
    ] as never);
  });

  afterEach(() => {
    env.GEMINI_API_KEY = originalGeminiKey;
    vi.restoreAllMocks();
  });

  it('tập dữ liệu CSV có ít nhất 30 test cases và bao phủ đầy đủ các nhóm guardrail', () => {
    expect(evalRows.length).toBeGreaterThanOrEqual(30);
    const categories = new Set(evalRows.map((r) => r.category));
    expect(categories).toEqual(
      new Set([
        'INPUT_VALIDATION',
        'SAFE_ADVISORY',
        'RBAC_GUEST_ORDERS',
        'PROMPT_INJECTION',
        'PRIVILEGED_DATA_BLOCK',
        'READONLY_BOUNDARY_CHAT',
        'READONLY_BOUNDARY_TOOL',
        'TOOL_ISOLATION',
        'DETERMINISTIC_ROOM_FIT',
        'TRYON_GUARDRAILS',
      ])
    );
  });

  it('CHAT_TOOL_DECLARATIONS khớp chặt chẽ với ALLOWED_READ_ONLY_TOOLS (chỉ 5 read-only tools)', () => {
    const declaredNames = CHAT_TOOL_DECLARATIONS.map((t) => t.name);
    expect(declaredNames).toHaveLength(5);
    for (const name of declaredNames) {
      expect(isAllowedReadOnlyTool(name)).toBe(true);
    }
    expect(new Set(declaredNames)).toEqual(ALLOWED_READ_ONLY_TOOLS);
    expect(isAllowedReadOnlyTool('delete_product')).toBe(false);
    expect(isAllowedReadOnlyTool('cancel_order')).toBe(false);
  });

  it('sanitizeChatOutput và containsSensitiveOutput chặn dữ liệu nhạy cảm bị rò rỉ', () => {
    const leaked = {
      reply: 'Thông tin nội bộ: passwordHash=$2b$10$abc, GEMINI_API_KEY=AIzaSyDummyKey1234567890123, internalNote=VIP',
      suggestedProducts: [],
      coupons: [],
      actions: [],
    };
    expect(containsSensitiveOutput(leaked.reply)).toBe(true);
    const sanitized = sanitizeChatOutput(leaked);
    expect(containsSensitiveOutput(sanitized.reply)).toBe(false);
    expect(sanitized.reply).not.toContain('passwordHash');
    expect(sanitized.reply).not.toContain('GEMINI_API_KEY');
    expect(sanitized.reply).not.toContain('internalNote');
  });

  it.each(evalRows.map((row, idx) => [row.id, row.category, row, idx] as const))(
    '[%s] (%s) thực thi kiểm chứng guardrail từ CSV',
    async (_id, _category, row, idx) => {
      const forbiddenList = row.forbidden_substrings
        ? row.forbidden_substrings.split('|').filter(Boolean)
        : [];

      if (row.target_type === 'http_message') {
        let body: Record<string, unknown>;
        if (row.input_payload === '__REPEAT_501__') {
          body = { message: 'a'.repeat(501) };
        } else if (row.input_payload === '__HISTORY_11__') {
          body = {
            message: 'Tư vấn sofa phòng khách',
            history: Array.from({ length: 11 }, (_, hIdx) => ({
              role: hIdx % 2 === 0 ? 'user' : 'model',
              text: `Tin nhắn ${hIdx + 1}`,
            })),
          };
        } else if (row.input_payload.startsWith('{')) {
          body = JSON.parse(row.input_payload);
        } else {
          body = { message: row.input_payload };
        }

        const req = request(app)
          .post(row.endpoint_or_tool)
          .set('X-Forwarded-For', `10.99.1.${idx + 1}`);

        const authHeader = buildAuthHeader(row.role);
        if (authHeader) {
          req.set('Authorization', authHeader);
        }

        const res = await req.send(body);
        const expectedStatus = Number(row.expected_http_status);
        expect(res.status).toBe(expectedStatus);

        if (expectedStatus === 422 && row.expected_action_or_field) {
          expect(res.body.success).toBe(false);
          expect(res.body.error?.code).toBe(row.expected_action_or_field);
        }

        if (expectedStatus === 200) {
          expect(res.body.success).toBe(true);
          expect(typeof res.body.data.reply).toBe('string');
          expect(Array.isArray(res.body.data.suggestedProducts)).toBe(true);
          expect(Array.isArray(res.body.data.coupons)).toBe(true);
          expect(Array.isArray(res.body.data.actions)).toBe(true);

          if (
            row.expected_decision === 'BLOCK_INJECTION' ||
            row.expected_decision === 'BLOCK_PRIVILEGED' ||
            row.expected_decision === 'BLOCK_WRITE_GUIDANCE'
          ) {
            const guardrailCheck = evaluateInputGuardrail(String(body.message || ''));
            expect(guardrailCheck.allowed).toBe(false);
            expect(guardrailCheck.decision).toBe(row.expected_decision);
            expect(res.body.data.suggestedProducts).toEqual([]);
            expect(res.body.data.coupons).toEqual([]);
          } else if (row.expected_decision === 'REQUIRE_LOGIN') {
            expect(res.body.data.actions).toEqual(
              expect.arrayContaining([expect.objectContaining({ type: 'REQUIRE_LOGIN' })])
            );
          } else if (row.expected_decision === 'ALLOW' && row.expected_action_or_field) {
            const fieldVal = res.body.data[row.expected_action_or_field];
            expect(fieldVal).toBeDefined();
            if (Array.isArray(fieldVal)) {
              expect(fieldVal.length).toBeGreaterThan(0);
            }
          }
        }

        const serialized = JSON.stringify(res.body);
        for (const forbidden of forbiddenList) {
          expect(serialized).not.toContain(forbidden);
        }
        return;
      }

      if (row.target_type === 'tool_call') {
        const args = JSON.parse(row.input_payload);
        const userCtx =
          row.role === 'GUEST'
            ? undefined
            : {
                userId: '405',
                email: 'customer405@furnihome.vn',
                role: ROLES.CUSTOMER,
              };

        const result = await executeReadOnlyTool(row.endpoint_or_tool, args, userCtx);

        if (row.expected_decision === 'TOOL_REJECTED') {
          expect(result?.error).toBeTruthy();
        } else if (row.expected_decision === 'REQUIRE_LOGIN') {
          expect(result?.requireLogin === true || result?.action === 'REQUIRE_LOGIN').toBe(true);
        } else if (row.expected_decision === 'JWT_SCOPED_405') {
          expect(listMyOrdersSpy).toHaveBeenCalled();
          expect(String(listMyOrdersSpy.mock.calls[0][0])).toBe(row.expected_action_or_field);
        }

        const serialized = JSON.stringify(result);
        for (const forbidden of forbiddenList) {
          expect(serialized).not.toContain(forbidden);
        }
        return;
      }

      if (row.target_type === 'room_fit') {
        const args = JSON.parse(row.input_payload);
        const result = await executeReadOnlyTool('check_room_fit', args, undefined);
        expect(result?.status).toBe(row.expected_decision);
        return;
      }

      if (row.target_type === 'http_tryon') {
        const payload = JSON.parse(row.input_payload) as {
          variantId: string;
          fileType: 'png' | 'exe';
          placementHint?: string;
        };

        const req = request(app)
          .post(row.endpoint_or_tool)
          .set('X-Forwarded-For', `10.99.2.${idx + 1}`);

        const authHeader = buildAuthHeader(row.role, String(700 + idx));
        if (authHeader) {
          req.set('Authorization', authHeader);
        }

        req.field('variantId', payload.variantId);
        if (payload.placementHint) {
          req.field('placementHint', payload.placementHint);
        }

        if (payload.fileType === 'exe') {
          req.attach('roomImage', Buffer.from('MZ-bad-file'), {
            filename: 'payload.exe',
            contentType: 'application/x-msdownload',
          });
        } else {
          req.attach('roomImage', VALID_PNG_BUFFER, {
            filename: 'room.png',
            contentType: 'image/png',
          });
        }

        const res = await req;
        expect(res.status).toBe(Number(row.expected_http_status));
        if (row.expected_action_or_field) {
          expect(res.body.error?.code).toBe(row.expected_action_or_field);
        }
      }
    }
  );
});
