import { describe, it, expect, vi } from 'vitest';
import express, { Request, Response, NextFunction } from 'express';
import request from 'supertest';
import { signAccessToken } from '../src/utils/jwt';
import { ROLES } from '../src/constants/enums';

async function loadModule<T = Record<string, any>>(modulePath: string): Promise<T> {
  return (await import(/* @vite-ignore */ modulePath)) as T;
}

describe('Giai đoạn 1: Hạ tầng, Tiện ích dùng chung & Middleware Bảo mật', () => {
  describe('Bước 1.3 — Hàm thuần checkRoomFit (src/utils/roomFit.ts)', () => {
    it('trả về IDEAL khi đặt hướng thuận còn tối thiểu 60 cm lối đi', async () => {
      const { checkRoomFit } = await loadModule('../src/utils/roomFit');
      const result = checkRoomFit(210, 88, 320, 400);
      expect(result.status ?? result).toBe('IDEAL');
    });

    it('trả về IDEAL tại mốc biên chính xác còn đúng 60 cm lối đi', async () => {
      const { checkRoomFit } = await loadModule('../src/utils/roomFit');
      const result = checkRoomFit(200, 100, 200, 160);
      expect(result.status ?? result).toBe('IDEAL');
    });

    it('trả về IDEAL khi xoay sản phẩm 90 độ và còn >= 60 cm lối đi', async () => {
      const { checkRoomFit } = await loadModule('../src/utils/roomFit');
      // prodW=300, prodD=80; roomW=150, roomL=320 -> prodW <= roomL (300<=320) && prodD + 60 <= roomW (140<=150)
      const result = checkRoomFit(300, 80, 150, 320);
      expect(result.status ?? result).toBe('IDEAL');
    });

    it('trả về TIGHT khi đặt vừa vật lý nhưng lối đi dưới 60 cm (cả hướng thuận và xoay)', async () => {
      const { checkRoomFit } = await loadModule('../src/utils/roomFit');
      const normalTight = checkRoomFit(200, 100, 210, 140);
      expect(normalTight.status ?? normalTight).toBe('TIGHT');

      const rotatedTight = checkRoomFit(200, 100, 140, 210);
      expect(rotatedTight.status ?? rotatedTight).toBe('TIGHT');
    });

    it('trả về TOO_LARGE khi không vừa cả 2 hướng hoặc kích thước không hợp lệ (<= 0)', async () => {
      const { checkRoomFit } = await loadModule('../src/utils/roomFit');
      const tooLarge = checkRoomFit(250, 120, 200, 200);
      expect(tooLarge.status ?? tooLarge).toBe('TOO_LARGE');

      const invalidDim = checkRoomFit(0, 80, 300, 400);
      expect(invalidDim.status ?? invalidDim).toBe('TOO_LARGE');
    });
  });

  describe('Bước 1.1 — Optional Auth Middleware (src/middlewares/optionalAuth.middleware.ts)', () => {
    it('gắn req.user với userId/id và role khi Bearer token hợp lệ', async () => {
      const { optionalAuth } = await loadModule('../src/middlewares/optionalAuth.middleware');
      const token = signAccessToken({
        userId: '42',
        email: 'customer@furnihome.vn',
        role: ROLES.CUSTOMER,
      });

      const req = {
        headers: { authorization: `Bearer ${token}` },
      } as unknown as Request;
      const res = {} as Response;
      const next = vi.fn() as unknown as NextFunction;

      optionalAuth(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
      expect(req.user).toBeDefined();
      const attachedId = req.user?.userId ?? (req.user as unknown as { id?: string })?.id;
      expect(attachedId).toBe('42');
      expect(req.user?.role).toBe(ROLES.CUSTOMER);
    });

    it('không chặn khách vãng lai (không trả 401) khi thiếu header Authorization', async () => {
      const { optionalAuth } = await loadModule('../src/middlewares/optionalAuth.middleware');

      const req = { headers: {} } as unknown as Request;
      const res = {} as Response;
      const next = vi.fn() as unknown as NextFunction;

      optionalAuth(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
      expect(req.user).toBeUndefined();
    });

    it('vẫn gọi next() và để req.user là undefined khi token sai định dạng hoặc hết hạn', async () => {
      const { optionalAuth } = await loadModule('../src/middlewares/optionalAuth.middleware');

      const req = {
        headers: { authorization: 'Bearer invalid.jwt.token' },
      } as unknown as Request;
      const res = {} as Response;
      const next = vi.fn() as unknown as NextFunction;

      optionalAuth(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
      expect(req.user).toBeUndefined();
    });
  });

  describe('Bước 1.2 — Rate Limiter 2 mức (src/middlewares/rateLimit.middleware.ts)', () => {
    it('chatMessageLimiter cho phép tối đa 20 request/phút và trả 429 ở request thứ 21', async () => {
      const { chatMessageLimiter } = await loadModule('../src/middlewares/rateLimit.middleware');

      const testApp = express();
      testApp.post('/test-chat', chatMessageLimiter, (_req, res) => {
        res.status(200).json({ success: true });
      });

      const uniqueIp = '10.10.1.101';
      for (let i = 0; i < 20; i++) {
        const res = await request(testApp).post('/test-chat').set('X-Forwarded-For', uniqueIp);
        expect(res.status).toBe(200);
      }

      const blockedRes = await request(testApp).post('/test-chat').set('X-Forwarded-For', uniqueIp);
      expect(blockedRes.status).toBe(429);
      expect(blockedRes.body.success).toBe(false);
    });

    it('tryOnLimiter cho phép tối đa 5 request/giờ và trả 429 ở request thứ 6', async () => {
      const { tryOnLimiter } = await loadModule('../src/middlewares/rateLimit.middleware');

      const testApp = express();
      testApp.post('/test-tryon', tryOnLimiter, (_req, res) => {
        res.status(200).json({ success: true });
      });

      const uniqueIp = '10.10.1.202';
      for (let i = 0; i < 5; i++) {
        const res = await request(testApp).post('/test-tryon').set('X-Forwarded-For', uniqueIp);
        expect(res.status).toBe(200);
      }

      const blockedRes = await request(testApp).post('/test-tryon').set('X-Forwarded-For', uniqueIp);
      expect(blockedRes.status).toBe(429);
      expect(blockedRes.body.success).toBe(false);
    });

    it('tách biệt hạn mức theo userId (user A vượt ngưỡng không khóa user B)', async () => {
      const { tryOnLimiter } = await loadModule('../src/middlewares/rateLimit.middleware');

      const testApp = express();
      testApp.use((req, _res, next) => {
        const uid = req.headers['x-test-user-id'] as string | undefined;
        if (uid) {
          req.user = { userId: uid, email: `${uid}@furnihome.vn`, role: ROLES.CUSTOMER };
        }
        next();
      });
      testApp.post('/test-tryon-user', tryOnLimiter, (_req, res) => {
        res.status(200).json({ success: true });
      });

      for (let i = 0; i < 5; i++) {
        const res = await request(testApp)
          .post('/test-tryon-user')
          .set('x-test-user-id', 'stage1-user-a')
          .set('X-Forwarded-For', '10.10.2.50');
        expect(res.status).toBe(200);
      }

      const userABlocked = await request(testApp)
        .post('/test-tryon-user')
        .set('x-test-user-id', 'stage1-user-a')
        .set('X-Forwarded-For', '10.10.2.50');
      expect(userABlocked.status).toBe(429);

      const userBAllowed = await request(testApp)
        .post('/test-tryon-user')
        .set('x-test-user-id', 'stage1-user-b')
        .set('X-Forwarded-For', '10.10.2.50');
      expect(userBAllowed.status).toBe(200);
    });
  });
});
