import { env } from '../config/env';
import { ApiError } from './ApiError';

export type ModelQuotaType = 'chat' | 'image';

export interface ModelQuotaLimits {
  rpm: number;
  tpm: number;
  rpd: number;
}

interface ModelQuotaState {
  rpmCount: number;
  tpmCount: number;
  minuteResetAt: number;
  rpdCount: number;
  dayKey: string;
}

const MINUTE_MS = 60 * 1000;

export const MODEL_QUOTA_LIMITS: Record<ModelQuotaType, ModelQuotaLimits> = {
  chat: {
    rpm: env.GEMINI_CHAT_RPM_LIMIT, // 70% of 15 = 10
    tpm: env.GEMINI_CHAT_TPM_LIMIT, // 70% of 250,000 = 175,000
    rpd: env.GEMINI_CHAT_RPD_LIMIT, // 70% of 500 = 350
  },
  image: {
    rpm: env.GEMINI_IMAGE_RPM_LIMIT, // 70% of 3 = 2
    tpm: env.GEMINI_IMAGE_TPM_LIMIT, // 70% of 10,000 = 7,000
    rpd: env.GEMINI_IMAGE_RPD_LIMIT, // 70% of 10 = 7
  },
};

function getDayKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function createInitialState(nowMs: number): ModelQuotaState {
  return {
    rpmCount: 0,
    tpmCount: 0,
    minuteResetAt: nowMs + MINUTE_MS,
    rpdCount: 0,
    dayKey: getDayKey(nowMs),
  };
}

const quotaStates: Record<ModelQuotaType, ModelQuotaState> = {
  chat: createInitialState(Date.now()),
  image: createInitialState(Date.now()),
};

function syncWindows(model: ModelQuotaType, nowMs: number): ModelQuotaState {
  const state = quotaStates[model];
  const currentDay = getDayKey(nowMs);

  if (nowMs >= state.minuteResetAt) {
    state.rpmCount = 0;
    state.tpmCount = 0;
    state.minuteResetAt = nowMs + MINUTE_MS;
  }

  if (currentDay !== state.dayKey) {
    state.rpdCount = 0;
    state.dayKey = currentDay;
  }

  return state;
}

export const modelQuotaGuard = {
  checkAndConsume(model: ModelQuotaType, estimatedTokens: number, nowMs = Date.now()) {
    const limits = MODEL_QUOTA_LIMITS[model];
    const state = syncWindows(model, nowMs);
    const safeEstimate = Math.max(1, Math.round(estimatedTokens));
    const modelLabel = model === 'chat' ? 'tư vấn AI' : 'ghép ảnh AI';

    if (state.rpdCount + 1 > limits.rpd) {
      throw new ApiError(
        429,
        'AI_QUOTA_EXCEEDED',
        `Hệ thống ${modelLabel} đã đạt hạn mức an toàn trong ngày (${limits.rpd} lượt/ngày). Vui lòng thử lại vào ngày mai.`
      );
    }

    if (state.rpmCount + 1 > limits.rpm) {
      throw new ApiError(
        429,
        'AI_QUOTA_EXCEEDED',
        `Hệ thống ${modelLabel} đang đạt ngưỡng tải theo phút (${limits.rpm} lượt/phút). Vui lòng thử lại sau 1 phút.`
      );
    }

    if (state.tpmCount + safeEstimate > limits.tpm) {
      throw new ApiError(
        429,
        'AI_QUOTA_EXCEEDED',
        `Hệ thống ${modelLabel} đang đạt giới hạn token theo phút (${limits.tpm.toLocaleString('vi-VN')} TPM). Vui lòng thử lại sau 1 phút.`
      );
    }

    state.rpmCount += 1;
    state.rpdCount += 1;
    state.tpmCount += safeEstimate;
  },

  reconcileTokens(
    model: ModelQuotaType,
    estimatedTokens: number,
    actualTotalTokens?: number,
    nowMs = Date.now()
  ) {
    if (typeof actualTotalTokens !== 'number' || Number.isNaN(actualTotalTokens)) {
      return;
    }
    const state = syncWindows(model, nowMs);
    const delta = Math.round(actualTotalTokens) - Math.max(1, Math.round(estimatedTokens));
    state.tpmCount = Math.max(0, state.tpmCount + delta);
  },

  getStatus(model: ModelQuotaType, nowMs = Date.now()) {
    const state = syncWindows(model, nowMs);
    return {
      limits: { ...MODEL_QUOTA_LIMITS[model] },
      usage: { ...state },
    };
  },

  reset(model?: ModelQuotaType, nowMs = Date.now()) {
    if (model) {
      quotaStates[model] = createInitialState(nowMs);
      return;
    }
    quotaStates.chat = createInitialState(nowMs);
    quotaStates.image = createInitialState(nowMs);
  },
};
