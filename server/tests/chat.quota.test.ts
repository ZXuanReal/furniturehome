import { describe, it, expect, beforeEach } from 'vitest';
import { env } from '../src/config/env';
import { MODEL_QUOTA_LIMITS, modelQuotaGuard } from '../src/utils/modelQuota';
import { chatAiQueue, createConcurrencyQueue } from '../src/utils/aiQueue';

describe('Google AI Studio Free Tier 70% Global Quota Guard (RPM, TPM, RPD)', () => {
  const baseTime = new Date('2026-12-18T03:00:00.000Z').getTime();

  beforeEach(() => {
    modelQuotaGuard.reset(undefined, baseTime);
  });

  it('cấu hình đúng ngưỡng giới hạn theo env cho chat model', () => {
    expect(MODEL_QUOTA_LIMITS.chat).toEqual({
      rpm: env.GEMINI_CHAT_RPM_LIMIT,
      tpm: env.GEMINI_CHAT_TPM_LIMIT,
      rpd: env.GEMINI_CHAT_RPD_LIMIT,
    });
  });

  it('model chat (Gemini 3.5 Flash Lite) chặn ở lượt thứ 11 trong 1 phút (RPM = 10)', () => {
    for (let i = 0; i < MODEL_QUOTA_LIMITS.chat.rpm; i++) {
      modelQuotaGuard.checkAndConsume('chat', 500, baseTime + i * 1000);
    }

    expect(() => modelQuotaGuard.checkAndConsume('chat', 500, baseTime + 15000)).toThrowError(
      /phút/i
    );
  });

  it('model chat chặn khi vượt quá 175,000 TPM trong 1 phút', () => {
    modelQuotaGuard.checkAndConsume('chat', 100000, baseTime);

    expect(() => modelQuotaGuard.checkAndConsume('chat', 80000, baseTime + 1000)).toThrowError(
      /TPM/i
    );
  });

  it('model chat chặn ở lượt thứ 351 trong ngày dù trải đều nhiều phút (RPD = 350)', () => {
    const { rpm, rpd } = MODEL_QUOTA_LIMITS.chat;
    for (let i = 0; i < rpd; i++) {
      const minuteBucket = Math.floor(i / rpm);
      modelQuotaGuard.checkAndConsume('chat', 500, baseTime + minuteBucket * 65 * 1000);
    }

    const nextBucket = Math.floor(rpd / rpm) + 1;
    expect(() =>
      modelQuotaGuard.checkAndConsume('chat', 500, baseTime + nextBucket * 65 * 1000)
    ).toThrowError(/ngày/i);
  });

  it('reconcile token thực tế chính xác cho chat model', () => {
    modelQuotaGuard.checkAndConsume('chat', 1000, baseTime);
    modelQuotaGuard.reconcileTokens('chat', 1000, 650, baseTime);

    const chatStatus = modelQuotaGuard.getStatus('chat', baseTime);
    expect(chatStatus.usage.rpmCount).toBe(1);
    expect(chatStatus.usage.tpmCount).toBe(650);
  });
});

describe('In-Memory Concurrency Queue (Chat=2)', () => {
  it('cấu hình đúng concurrency theo env cho chatAiQueue', () => {
    expect(chatAiQueue.getStats().concurrency).toBe(env.GEMINI_CHAT_CONCURRENCY);
  });

  it('giới hạn tối đa 2 tác vụ chạy song song cho text queue và giữ thứ tự FIFO', async () => {
    const queue = createConcurrencyQueue({ name: 'test-chat', concurrency: 2, maxQueueSize: 10 });
    let active = 0;
    let maxObserved = 0;
    const order: number[] = [];

    const runTask = (id: number, delayMs: number) =>
      queue.enqueue(async () => {
        active += 1;
        maxObserved = Math.max(maxObserved, active);
        order.push(id);
        await new Promise((r) => setTimeout(r, delayMs));
        active -= 1;
        return id;
      });

    const results = await Promise.all([
      runTask(1, 30),
      runTask(2, 30),
      runTask(3, 10),
      runTask(4, 10),
    ]);

    expect(maxObserved).toBe(2);
    expect(results).toEqual([1, 2, 3, 4]);
    expect(order).toEqual([1, 2, 3, 4]);
  });

  it('từ chối với 503 AI_QUEUE_FULL khi hàng đợi đầy', async () => {
    const queue = createConcurrencyQueue({ name: 'test-full', concurrency: 1, maxQueueSize: 1 });
    let releaseFirst!: () => void;
    const firstDone = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const p1 = queue.enqueue(async () => {
      await firstDone;
      return 'first';
    });
    const p2 = queue.enqueue(async () => 'second');

    await expect(queue.enqueue(async () => 'overflow')).rejects.toMatchObject({
      statusCode: 503,
      code: 'AI_QUEUE_FULL',
    });

    releaseFirst();
    await expect(Promise.all([p1, p2])).resolves.toEqual(['first', 'second']);
  });
});
