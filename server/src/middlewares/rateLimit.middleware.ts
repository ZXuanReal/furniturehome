import { NextFunction, Request, Response } from 'express';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

function getClientKey(req: Request, prefix: string): string {
  if (req.user?.userId) {
    return `${prefix}:user:${req.user.userId}`;
  }
  const forwardedFor = req.headers['x-forwarded-for'];
  const rawIp = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : typeof forwardedFor === 'string'
    ? forwardedFor.split(',')[0].trim()
    : req.ip || 'unknown';
  return `${prefix}:ip:${rawIp}`;
}

function createRateLimiter(options: {
  prefix: string;
  windowMs: number;
  maxRequests: number;
  message: string;
}) {
  const store = new Map<string, RateLimitEntry>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = getClientKey(req, options.prefix);
    const existing = store.get(key);

    if (!existing || now >= existing.resetAt) {
      store.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: options.message,
        },
      });
    }

    existing.count += 1;
    return next();
  };
}

export const chatMessageLimiter = createRateLimiter({
  prefix: 'chat_msg',
  windowMs: 60 * 1000,
  maxRequests: 20,
  message: 'Bạn đã gửi quá nhiều tin nhắn tư vấn. Vui lòng thử lại sau 1 phút.',
});

export const tryOnLimiter = createRateLimiter({
  prefix: 'chat_tryon',
  windowMs: 60 * 60 * 1000,
  maxRequests: 5,
  message: 'Bạn đã vượt quá giới hạn 5 lượt dùng thử phòng bằng AI trong 1 giờ. Vui lòng quay lại sau.',
});
