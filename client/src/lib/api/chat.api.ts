import { apiClient } from '@/lib/api/axios';
import type { ApiSuccessResponse } from '@/lib/api/types';

export type PlacementHint =
  | 'CENTER'
  | 'LEFT_WALL'
  | 'RIGHT_WALL'
  | 'BY_WINDOW'
  | 'CORNER';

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
  type: 'REQUIRE_LOGIN' | 'OPEN_TRY_ON';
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

export interface RoomTryOnResponse {
  imageUrl: string;
  variant: {
    id: string;
    productId: string;
    productName: string;
    sku: string;
    color: string | null;
    material: string | null;
    price: number;
    dimensions: string;
  };
  disclaimer: string;
}

export interface OpenChatTryOnPayload {
  variantId: string;
  productName?: string;
  variantLabel?: string;
}

export const OPEN_CHAT_TRYON_EVENT = 'furnihome:open-chat-tryon';

export function openChatTryOn(payload: OpenChatTryOnPayload) {
  window.dispatchEvent(new CustomEvent<OpenChatTryOnPayload>(OPEN_CHAT_TRYON_EVENT, { detail: payload }));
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

  roomTryOn: (formData: FormData) =>
    apiClient
      .post<ApiSuccessResponse<RoomTryOnResponse>>('/chat/try-on', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data.data),
};
