import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { signAccessToken } from '../src/utils/jwt';
import { ROLES } from '../src/constants/enums';
import { ApiError } from '../src/utils/ApiError';
import { chatHistoryService } from '../src/modules/chat/chat.history.service';
import { chatService } from '../src/modules/chat/chat.service';

describe('Lưu lịch sử đoạn chat & Mở đoạn hội thoại mới', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('chặn khách vãng lai truy cập /api/v1/chat/sessions* với HTTP 401 UNAUTHORIZED', async () => {
    const listRes = await request(app).get('/api/v1/chat/sessions');
    expect(listRes.status).toBe(401);
    expect(listRes.body.error.code).toBe('UNAUTHORIZED');

    const createRes = await request(app).post('/api/v1/chat/sessions').send({});
    expect(createRes.status).toBe(401);

    const msgRes = await request(app).get('/api/v1/chat/sessions/1/messages');
    expect(msgRes.status).toBe(401);

    const delRes = await request(app).delete('/api/v1/chat/sessions/1');
    expect(delRes.status).toBe(401);
  });

  it('từ chối :id không phải số với HTTP 422 VALIDATION_ERROR', async () => {
    const token = signAccessToken({
      userId: '501',
      email: 'history501@furnihome.vn',
      role: ROLES.CUSTOMER,
    });

    const msgRes = await request(app)
      .get('/api/v1/chat/sessions/abc-invalid/messages')
      .set('Authorization', `Bearer ${token}`);
    expect(msgRes.status).toBe(422);

    const delRes = await request(app)
      .delete('/api/v1/chat/sessions/not-a-number')
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(422);
  });

  it('cho phép user đã đăng nhập tạo, liệt kê, tải tin nhắn và xóa đoạn hội thoại của chính mình', async () => {
    const token = signAccessToken({
      userId: '502',
      email: 'history502@furnihome.vn',
      role: ROLES.CUSTOMER,
    });

    const createSpy = vi.spyOn(chatHistoryService, 'createSession').mockResolvedValue({
      id: BigInt(15),
      title: 'Tư vấn sofa phòng khách',
      createdAt: new Date('2026-12-18T04:00:00.000Z'),
      updatedAt: new Date('2026-12-18T04:00:00.000Z'),
    });

    const createRes = await request(app)
      .post('/api/v1/chat/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Tư vấn sofa phòng khách' });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.id).toBe('15');
    expect(createSpy).toHaveBeenCalledWith('502', 'Tư vấn sofa phòng khách');

    vi.spyOn(chatHistoryService, 'listSessions').mockResolvedValue([
      {
        id: BigInt(15),
        title: 'Tư vấn sofa phòng khách',
        createdAt: new Date('2026-12-18T04:00:00.000Z'),
        updatedAt: new Date('2026-12-18T04:05:00.000Z'),
        _count: { messages: 2 },
      },
    ]);

    const listRes = await request(app)
      .get('/api/v1/chat/sessions')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].id).toBe('15');

    vi.spyOn(chatHistoryService, 'getSessionMessages').mockResolvedValue({
      session: {
        id: BigInt(15),
        title: 'Tư vấn sofa phòng khách',
        createdAt: new Date('2026-12-18T04:00:00.000Z'),
        updatedAt: new Date('2026-12-18T04:05:00.000Z'),
      },
      messages: [
        {
          id: BigInt(101),
          role: 'user',
          text: 'Tìm sofa gỗ sồi',
          suggestedProducts: null,
          coupons: null,
          actions: null,
          createdAt: new Date('2026-12-18T04:01:00.000Z'),
        },
      ],
    });

    const messagesRes = await request(app)
      .get('/api/v1/chat/sessions/15/messages')
      .set('Authorization', `Bearer ${token}`);
    expect(messagesRes.status).toBe(200);
    expect(messagesRes.body.data.messages[0].text).toBe('Tìm sofa gỗ sồi');

    vi.spyOn(chatHistoryService, 'deleteSession').mockResolvedValue({
      deleted: true,
      id: '15',
    });

    const delRes = await request(app)
      .delete('/api/v1/chat/sessions/15')
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);
  });

  it('chống IDOR: user khác không thể xem hoặc xóa đoạn hội thoại của user khác (404 NOT_FOUND)', async () => {
    const attackerToken = signAccessToken({
      userId: '999',
      email: 'other@furnihome.vn',
      role: ROLES.CUSTOMER,
    });

    vi.spyOn(chatHistoryService, 'getSessionMessages').mockRejectedValue(
      ApiError.notFound('Không tìm thấy đoạn hội thoại')
    );
    vi.spyOn(chatHistoryService, 'deleteSession').mockRejectedValue(
      ApiError.notFound('Không tìm thấy đoạn hội thoại')
    );

    const getRes = await request(app)
      .get('/api/v1/chat/sessions/15/messages')
      .set('Authorization', `Bearer ${attackerToken}`);
    expect(getRes.status).toBe(404);

    const delRes = await request(app)
      .delete('/api/v1/chat/sessions/15')
      .set('Authorization', `Bearer ${attackerToken}`);
    expect(delRes.status).toBe(404);
  });

  it('POST /api/v1/chat/message hỗ trợ sessionId hợp lệ, trả về sessionId và từ chối sessionId sai định dạng (422)', async () => {
    const token = signAccessToken({
      userId: '503',
      email: 'history503@furnihome.vn',
      role: ROLES.CUSTOMER,
    });

    const badRes = await request(app)
      .post('/api/v1/chat/message')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Forwarded-For', '10.60.1.1')
      .send({ sessionId: 'not-numeric', message: 'Xin chào' });
    expect(badRes.status).toBe(422);

    vi.spyOn(chatService, 'handleMessage').mockResolvedValue({
      sessionId: '88',
      reply: 'Chào bạn, mình gợi ý các mẫu sofa mới nhất.',
      suggestedProducts: [],
      coupons: [],
      actions: [],
    });

    const okRes = await request(app)
      .post('/api/v1/chat/message')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Forwarded-For', '10.60.1.2')
      .send({ sessionId: '88', message: 'Gợi ý sofa cho tôi' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.sessionId).toBe('88');
  });
});
