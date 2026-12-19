import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { signAccessToken } from '../src/utils/jwt';
import { ROLES } from '../src/constants/enums';

async function loadModule<T = Record<string, any>>(modulePath: string): Promise<T> {
  return (await import(/* @vite-ignore */ modulePath)) as T;
}

describe('Giai đoạn 2: Luồng Tư vấn Khách hàng (POST /api/v1/chat/message)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Bước 2.1 — Kiểm tra đầu vào bằng Zod (chat.validation.ts & route validation)', () => {
    it('từ chối message rỗng với HTTP 422 VALIDATION_ERROR', async () => {
      const res = await request(app)
        .post('/api/v1/chat/message')
        .set('X-Forwarded-For', '10.20.1.1')
        .send({ message: '' });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('từ chối message vượt quá 500 ký tự với HTTP 422', async () => {
      const res = await request(app)
        .post('/api/v1/chat/message')
        .set('X-Forwarded-For', '10.20.1.2')
        .send({ message: 'a'.repeat(501) });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });

    it('từ chối history có nhiều hơn 10 phần tử với HTTP 422', async () => {
      const tooLongHistory = Array.from({ length: 11 }, (_, idx) => ({
        role: idx % 2 === 0 ? 'user' : 'model',
        text: `Tin nhắn ${idx + 1}`,
      }));

      const res = await request(app)
        .post('/api/v1/chat/message')
        .set('X-Forwarded-For', '10.20.1.3')
        .send({ message: 'Tư vấn sofa phòng khách', history: tooLongHistory });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });

    it('từ chối history có role không hợp lệ hoặc thiếu text với HTTP 422', async () => {
      const res = await request(app)
        .post('/api/v1/chat/message')
        .set('X-Forwarded-For', '10.20.1.4')
        .send({
          message: 'Tư vấn bàn trà',
          history: [{ role: 'system', text: '' }],
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Bước 2.2 — Khai báo & thực thi 5 Read-only Tools (chat.tools.ts)', () => {
    it('chỉ khai báo đúng 5 read-only tools và không có tool ghi/xóa dữ liệu', async () => {
      const toolsModule = await loadModule('../src/modules/chat/chat.tools');
      const declarations = toolsModule.CHAT_TOOL_DECLARATIONS ?? toolsModule.chatToolDeclarations;
      expect(Array.isArray(declarations)).toBe(true);

      const names = declarations.map((t: { name: string }) => t.name).sort();
      expect(names).toEqual([
        'check_room_fit',
        'get_my_orders',
        'get_product_detail',
        'list_active_coupons',
        'search_products',
      ]);

      for (const name of names) {
        expect(name).not.toMatch(/^(create|update|delete|cancel|remove|add)/i);
      }
    });

    it('thực thi check_room_fit thông qua executeReadOnlyTool trả về kết quả hợp lệ', async () => {
      const { executeReadOnlyTool } = await loadModule('../src/modules/chat/chat.tools');
      const result = await executeReadOnlyTool(
        'check_room_fit',
        { prodW: 210, prodD: 88, roomW: 320, roomL: 400 },
        undefined
      );

      expect(result).toBeDefined();
      expect(result.status).toBe('IDEAL');
    });

    it('chặn get_my_orders khi chưa đăng nhập và trả tín hiệu REQUIRE_LOGIN', async () => {
      const { executeReadOnlyTool } = await loadModule('../src/modules/chat/chat.tools');
      const result = await executeReadOnlyTool('get_my_orders', {}, undefined);

      expect(result).toBeDefined();
      expect(result.requireLogin === true || result.action === 'REQUIRE_LOGIN' || result.code === 'REQUIRE_LOGIN').toBe(
        true
      );
    });

    it('ép cứng userId từ JWT (bỏ qua userId do LLM truyền vào) và lọc bỏ trường nhạy cảm', async () => {
      const { executeReadOnlyTool } = await loadModule('../src/modules/chat/chat.tools');
      const orderModule = await loadModule('../src/modules/orders/order.service');
      const listMyOrdersSpy = vi
        .spyOn(orderModule.orderService, 'listMyOrders')
        .mockResolvedValue([
          {
            id: '101',
            orderCode: 'FH-2026-001',
            orderStatus: 'SHIPPING',
            paymentStatus: 'UNPAID',
            totalAmount: 12500000,
            internalNote: 'KH VIP ghi chú nội bộ không được lộ',
            customer: { passwordHash: 'secret-hash', email: 'customer@furnihome.vn' },
            items: [],
          },
        ] as never);

      const result = await executeReadOnlyTool(
        'get_my_orders',
        { userId: '999', targetUserId: '1' },
        { userId: '10', email: 'customer@furnihome.vn', role: ROLES.CUSTOMER }
      );

      if (listMyOrdersSpy.mock.calls.length > 0) {
        const firstArg = listMyOrdersSpy.mock.calls[0][0];
        expect(String(firstArg)).toBe('10');
      }

      const serialized = JSON.stringify(result);
      expect(serialized).not.toContain('passwordHash');
      expect(serialized).not.toContain('password_hash');
      expect(serialized).not.toContain('internalNote');
      expect(serialized).not.toContain('internal_note');
      expect(serialized).not.toContain('activityLogs');
    });
  });

  describe('Bước 2.3 — Hợp đồng JSON trả về & Giới hạn vòng lặp Tool Calling (chat.service.ts)', () => {
    it('khách hỏi sản phẩm nhận được HTTP 200 với Structured Response chuẩn', async () => {
      const chatServiceModule = await loadModule('../src/modules/chat/chat.service');
      if (chatServiceModule.chatService?.handleMessage) {
        vi.spyOn(chatServiceModule.chatService, 'handleMessage').mockResolvedValue({
          reply: 'Với phòng khách 3m x 4m, mình gợi ý mẫu Sofa Văng Bắc Âu Oslo:',
          suggestedProducts: [
            {
              id: '12',
              slug: 'sofa-vang-bac-au-oslo',
              name: 'Sofa Văng Bắc Âu Oslo',
              defaultVariantId: '38',
              minPrice: 12500000,
              imageUrl: 'https://example.com/oslo.jpg',
              dimensions: '210 × 88 × 82 cm',
            },
          ],
          coupons: [{ code: 'FURNI10', description: 'Giảm 10% tối đa 1.000.000đ' }],
          actions: [],
        });
      }

      const res = await request(app)
        .post('/api/v1/chat/message')
        .set('X-Forwarded-For', '10.20.2.1')
        .send({ message: 'Tư vấn sofa cho phòng khách 3m x 4m' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(typeof res.body.data.reply).toBe('string');
      expect(Array.isArray(res.body.data.suggestedProducts)).toBe(true);
      expect(Array.isArray(res.body.data.coupons)).toBe(true);
      expect(Array.isArray(res.body.data.actions)).toBe(true);
    });

    it('khách vãng lai hỏi đơn hàng nhận được cờ actions REQUIRE_LOGIN thay vì 500 hoặc lộ dữ liệu', async () => {
      const chatServiceModule = await loadModule('../src/modules/chat/chat.service');
      if (chatServiceModule.chatService?.handleMessage) {
        vi.spyOn(chatServiceModule.chatService, 'handleMessage').mockResolvedValue({
          reply: 'Bạn vui lòng đăng nhập để mình kiểm tra trạng thái đơn hàng của bạn nhé.',
          suggestedProducts: [],
          coupons: [],
          actions: [{ type: 'REQUIRE_LOGIN' }],
        });
      }

      const res = await request(app)
        .post('/api/v1/chat/message')
        .set('X-Forwarded-For', '10.20.2.2')
        .send({ message: 'Kiểm tra đơn hàng gần nhất của tôi' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.actions).toEqual(
        expect.arrayContaining([expect.objectContaining({ type: 'REQUIRE_LOGIN' })])
      );
    });

    it('áp dụng giới hạn vòng lặp MAX_TOOL_CALLS = 3 trong chat.service.ts', async () => {
      const chatServiceModule = await loadModule('../src/modules/chat/chat.service');
      const maxToolCalls = chatServiceModule.MAX_TOOL_CALLS ?? chatServiceModule.chatService?.MAX_TOOL_CALLS;
      expect(maxToolCalls).toBe(3);
    });

    it('cho phép khách hàng đã đăng nhập gửi tin nhắn kèm Bearer token', async () => {
      const chatServiceModule = await loadModule('../src/modules/chat/chat.service');
      const handleSpy = vi
        .spyOn(chatServiceModule.chatService, 'handleMessage')
        .mockResolvedValue({
          reply: 'Đơn hàng FH-2026-001 của bạn đang được giao.',
          suggestedProducts: [],
          coupons: [],
          actions: [],
        });

      const customerToken = signAccessToken({
        userId: '10',
        email: 'customer@furnihome.vn',
        role: ROLES.CUSTOMER,
      });

      const res = await request(app)
        .post('/api/v1/chat/message')
        .set('Authorization', `Bearer ${customerToken}`)
        .set('X-Forwarded-For', '10.20.2.3')
        .send({ message: 'Đơn hàng của tôi đang ở đâu?' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(handleSpy).toHaveBeenCalled();
    });
  });
});
