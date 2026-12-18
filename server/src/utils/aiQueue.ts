import { env } from '../config/env';
import { ApiError } from './ApiError';

export interface ConcurrencyQueueOptions {
  name: string;
  concurrency: number;
  maxQueueSize?: number;
}

interface QueuedTask<T> {
  task: () => Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
}

/**
 * Lightweight FIFO in-memory concurrency queue to cap simultaneous AI calls
 * without requiring an external Redis broker.
 */
export function createConcurrencyQueue(options: ConcurrencyQueueOptions) {
  const concurrency = Math.max(1, Math.floor(options.concurrency));
  const maxQueueSize = Math.max(1, Math.floor(options.maxQueueSize ?? 20));

  let active = 0;
  const queue: Array<QueuedTask<any>> = [];

  const pump = () => {
    while (active < concurrency && queue.length > 0) {
      const nextItem = queue.shift()!;
      active += 1;

      Promise.resolve()
        .then(() => nextItem.task())
        .then(
          (res) => nextItem.resolve(res),
          (err) => nextItem.reject(err)
        )
        .finally(() => {
          active -= 1;
          pump();
        });
    }
  };

  return {
    enqueue<T>(task: () => Promise<T>): Promise<T> {
      if (active >= concurrency && queue.length >= maxQueueSize) {
        return Promise.reject(
          new ApiError(
            503,
            'AI_QUEUE_FULL',
            'Hệ thống AI đang bận xử lý nhiều yêu cầu. Vui lòng thử lại sau giây lát.'
          )
        );
      }

      return new Promise<T>((resolve, reject) => {
        queue.push({ task, resolve, reject });
        pump();
      });
    },

    getStats() {
      return {
        name: options.name,
        active,
        queued: queue.length,
        concurrency,
        maxQueueSize,
      };
    },
  };
}

export const chatAiQueue = createConcurrencyQueue({
  name: 'gemini-chat',
  concurrency: env.GEMINI_CHAT_CONCURRENCY,
  maxQueueSize: env.GEMINI_QUEUE_MAX_SIZE,
});

export const imageAiQueue = createConcurrencyQueue({
  name: 'gemini-image',
  concurrency: env.GEMINI_IMAGE_CONCURRENCY,
  maxQueueSize: env.GEMINI_QUEUE_MAX_SIZE,
});
