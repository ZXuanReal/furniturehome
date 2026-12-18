import { describe, it, expect, beforeEach } from 'vitest';
import { MODEL_QUOTA_LIMITS, modelQuotaGuard } from '../src/utils/modelQuota';
import { chatAiQueue, imageAiQueue, createConcurrencyQueue } from '../src/utils/aiQueue';

describe('Google AI Studio Free Tier 70% Global Quota Guard (RPM, TPM, RPD)', () => {
  const baseTime = new Date('2026-12-18T03:00:00.000Z').getTime();

  beforeEach(() => {
    modelQuotaGuard.reset(undefined, baseTime);
  });

  it('cấu hình đúng ngưỡng 70% mặc định cho cả 2 model', () => {
    // Gemini 3.5 Flash Lite: Free RPM=15, TPM=250K, RPD=500 -> 70%: 10 / 175,000 / 350
    expect(MODEL_QUOTA_LIMITS.chat).toEqual({
      rpm: 10,
      tpm: 175000,
      rpd: 350,
    });

    // Gemini 3.8 Flash Lite TTS: Free RPM=3, TPM=10K, RPD=10 -> 70%: 2 / 7,000 / 7
    expect(MODEL_QUOTA_LIMITS.image).toEqual({
      rpm: 2,
      tpm: 7000,
      rpd: 7,
    });
  });

  it('model image (Gemini 3.8 Flash Lite TTS) chặn ở lượt thứ 3 trong 1 phút (RPM = 2)', () => {
    modelQuotaGuard.checkAndConsume('image', 1000, baseTime);
    modelQuotaGuard.checkAndConsume('image', 1000, baseTime + 5000);

    expect(() => modelQuotaGuard.checkAndConsume('image', 1000, baseTime + 10000)).toThrowError(
      /phút/i
    );
  });

  it('model image chặn khi tổng token vượt quá 7,000 TPM trong 1 phút', () => {
    modelQuotaGuard.checkAndConsume('image', 5000, baseTime);

    expect(() => modelQuotaGuard.checkAndConsume('image', 2500, baseTime + 1000)).toThrowError(
      /TPM/i
    );
  });

  it('model image chặn ở lượt thứ 8 trong ngày dù qua nhiều phút khác nhau (RPD = 7)', () => {
    for (let i = 0; i < 7; i++) {
      // Mỗi lượt cách nhau 2 phút để không đụng RPM=2
      modelQuotaGuard.checkAndConsume('image', 1000, baseTime + i * 2 * 60 * 1000);
    }

    expect(() =>
      modelQuotaGuard.checkAndConsume('image', 1000, baseTime + 20 * 60 * 1000)
    ).toThrowError(/ngày/i);
  });

  it('model chat (Gemini 3.5 Flash Lite) chặn ở lượt thứ 11 trong 1 phút (RPM = 10)', () => {
    for (let i = 0; i < 10; i++) {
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
    for (let i = 0; i < 350; i++) {
      // Mỗi 10 lượt nhảy sang phút tiếp theo để tránh chạm RPM=10
      const minuteBucket = Math.floor(i / 10);
      modelQuotaGuard.checkAndConsume('chat', 500, baseTime + minuteBucket * 65 * 1000);
    }

    expect(() =>
      modelQuotaGuard.checkAndConsume('chat', 500, baseTime + 40 * 65 * 1000)
    ).toThrowError(/ngày/i);
  });

  it('tách biệt quota giữa chat và image, đồng thời reconcile token thực tế chính xác', () => {
    modelQuotaGuard.checkAndConsume('image', 1500, baseTime);
    modelQuotaGuard.reconcileTokens('image', 1500, 2200, baseTime);

    modelQuotaGuard.checkAndConsume('chat', 1000, baseTime);
    modelQuotaGuard.reconcileTokens('chat', 1000, 650, baseTime);

    const imageStatus = modelQuotaGuard.getStatus('image', baseTime);
    const chatStatus = modelQuotaGuard.getStatus('chat', baseTime);

    expect(imageStatus.usage.rpmCount).toBe(1);
    expect(imageStatus.usage.tpmCount).toBe(2200);
    expect(chatStatus.usage.rpmCount).toBe(1);
    expect(chatStatus.usage.tpmCount).toBe(650);
  });
});

describe('In-Memory Concurrency Queue (Text=2, Image=1)', () => {
  it('cấu hình mặc định concurrency = 2 cho chatAiQueue và 1 cho imageAiQueue', () => {
    expect(chatAiQueue.getStats().concurrency).toBe(2);
    expect(imageAiQueue.getStats().concurrency).toBe(1);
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

  it('giới hạn tối đa 1 tác vụ chạy tuần tự cho image queue và từ chối với 503 khi đầy hàng đợi', async () => {
    const queue = createConcurrencyQueue({ name: 'test-image', concurrency: 1, maxQueueSize: 1 });
    let active = 0;
    let maxObserved = 0;

    let releaseFirst!: () => void;
    const firstDone = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const p1 = queue.enqueue(async () => {
      active += 1;
      maxObserved = Math.max(maxObserved, active);
      await firstDone;
      active -= 1;
      return 'first';
    });

    const p2 = queue.enqueue(async () => {
      active += 1;
      maxObserved = Math.max(maxObserved, active);
      active -= 1;
      return 'second';
    });

    // Hàng đợi maxQueueSize = 1 đã có p2 đang chờ -> p3 bị từ chối ngay với 503 AI_QUEUE_FULL
    await expect(queue.enqueue(async () => 'overflow')).rejects.toMatchObject({
      statusCode: 503,
      code: 'AI_QUEUE_FULL',
    });

    releaseFirst();
    await expect(Promise.all([p1, p2])).resolves.toEqual(['first', 'second']);
    expect(maxObserved).toBe(1);
  });
});
