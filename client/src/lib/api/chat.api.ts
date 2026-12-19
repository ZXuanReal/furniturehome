import { apiClient } from '@/lib/api/axios';
import type { ApiSuccessResponse } from '@/lib/api/types';

export interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

export interface ChatSuggestedProduct {
  id: string;
  slug: string;
  name: string;
  defaultVariantId: string | null;
  minPrice: number;
  imageUrl: string | null;
  dimensions: string | null;
}

export interface ChatCoupon {
  code: string;
  description: string;
}

export interface ChatAction {
  type: 'REQUIRE_LOGIN';
  label?: string;
}

export interface ChatMessageResponse {
  sessionId?: string;
  reply: string;
  suggestedProducts: ChatSuggestedProduct[];
  coupons: ChatCoupon[];
  actions: ChatAction[];
}

export interface ChatSessionSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number };
}

export interface ChatStoredMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  suggestedProducts?: ChatSuggestedProduct[] | null;
  coupons?: ChatCoupon[] | null;
  actions?: ChatAction[] | null;
  createdAt: string;
}

export const chatApi = {
  sendMessage: (body: { sessionId?: string; message: string; history?: ChatHistoryItem[] }) =>
    apiClient
      .post<ApiSuccessResponse<ChatMessageResponse>>('/chat/message', body)
      .then((r) => r.data.data),

  listSessions: () =>
    apiClient
      .get<ApiSuccessResponse<ChatSessionSummary[]>>('/chat/sessions')
      .then((r) => r.data.data),

  createSession: (title?: string) =>
    apiClient
      .post<ApiSuccessResponse<ChatSessionSummary>>('/chat/sessions', title ? { title } : {})
      .then((r) => r.data.data),

  getSessionMessages: (sessionId: string) =>
    apiClient
      .get<ApiSuccessResponse<{ session: ChatSessionSummary; messages: ChatStoredMessage[] }>>(
        `/chat/sessions/${sessionId}/messages`
      )
      .then((r) => r.data.data),

  deleteSession: (sessionId: string) =>
    apiClient
      .delete<ApiSuccessResponse<{ deleted: boolean; id: string }>>(`/chat/sessions/${sessionId}`)
      .then((r) => r.data.data),
};
