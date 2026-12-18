import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  Loader2,
  LogIn,
  MessageSquare,
  Send,
  Sparkles,
  SquarePen,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { getApiErrorMessage } from '@/lib/api/axios';
import {
  chatApi,
  type ChatAction,
  type ChatCoupon,
  type ChatHistoryItem,
  type ChatSessionSummary,
  type ChatSuggestedProduct,
  OPEN_CHAT_TRYON_EVENT,
  type OpenChatTryOnPayload,
} from '@/lib/api/chat.api';
import { cn, formatDate } from '@/lib/utils';
import { ChatProductCard } from './ChatProductCard';
import { RoomTryOnPanel } from './RoomTryOnPanel';

interface StoredChatEntry {
  id: string;
  role: 'user' | 'model';
  text: string;
  suggestedProducts?: ChatSuggestedProduct[];
  coupons?: ChatCoupon[];
  actions?: ChatAction[];
}

interface GuestStoredSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: StoredChatEntry[];
}

const GUEST_SESSIONS_STORAGE_KEY = 'furnihome_guest_chat_sessions_v1';
const MAX_GUEST_SESSIONS = 10;
const MAX_GUEST_MESSAGES = 40;

const WELCOME_MESSAGE: StoredChatEntry = {
  id: 'welcome',
  role: 'model',
  text: 'Xin chào! Mình là trợ lý nội thất FurniHome. Bạn cần tìm sản phẩm, kiểm tra kích thước phòng hay xem mã giảm giá hôm nay?',
};

function loadGuestSessions(): GuestStoredSession[] {
  try {
    const raw = localStorage.getItem(GUEST_SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as GuestStoredSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestSessions(sessions: GuestStoredSession[]) {
  try {
    localStorage.setItem(
      GUEST_SESSIONS_STORAGE_KEY,
      JSON.stringify(sessions.slice(0, MAX_GUEST_SESSIONS))
    );
  } catch {
    // Ignore storage quota errors
  }
}

function buildSessionTitle(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Cuộc trò chuyện mới';
  return cleaned.length > 60 ? `${cleaned.slice(0, 60).trim()}...` : cleaned;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="rounded bg-beige/60 px-1 py-0.5 font-mono text-[11px]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderChatMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-1">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }

        const bulletMatch = line.match(/^\s*[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-0.5">
              <span className="mt-[2px] text-[#333A32] font-bold">•</span>
              <span className="flex-1">{renderInlineMarkdown(bulletMatch[1])}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

export const ChatWidget: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'tryon'>('chat');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<StoredChatEntry[]>([WELCOME_MESSAGE]);
  const [serverSessions, setServerSessions] = useState<ChatSessionSummary[]>([]);
  const [guestSessions, setGuestSessions] = useState<GuestStoredSession[]>(() =>
    loadGuestSessions()
  );

  const [tryOnVariantId, setTryOnVariantId] = useState<string | null>(null);
  const [tryOnProductLabel, setTryOnProductLabel] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const fetchServerSessions = useCallback(async () => {
    if (!isAuthenticated) {
      setServerSessions([]);
      return;
    }
    setIsLoadingHistory(true);
    try {
      const list = await chatApi.listSessions();
      setServerSessions(list);
    } catch {
      // Keep quiet on passive refresh
    } finally {
      setIsLoadingHistory(false);
    }
  }, [isAuthenticated]);

  // Reset active thread cleanly when user logs in, logs out, or switches account
  useEffect(() => {
    setActiveSessionId(null);
    setMessages([WELCOME_MESSAGE]);
    setHistoryOpen(false);
    if (isAuthenticated) {
      fetchServerSessions();
    } else {
      setServerSessions([]);
      setGuestSessions(loadGuestSessions());
    }
  }, [isAuthenticated, user?.id, fetchServerSessions]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen, activeTab, historyOpen]);

  useEffect(() => {
    const handleOpenTryOn = (event: Event) => {
      const customEvent = event as CustomEvent<OpenChatTryOnPayload>;
      if (customEvent.detail?.variantId) {
        setTryOnVariantId(customEvent.detail.variantId);
        setTryOnProductLabel(
          customEvent.detail.variantLabel || customEvent.detail.productName || null
        );
      }
      setHistoryOpen(false);
      setActiveTab('tryon');
      setIsOpen(true);
    };

    window.addEventListener(OPEN_CHAT_TRYON_EVENT, handleOpenTryOn);
    return () => window.removeEventListener(OPEN_CHAT_TRYON_EVENT, handleOpenTryOn);
  }, []);

  const handleStartNewChat = () => {
    setActiveSessionId(null);
    setMessages([WELCOME_MESSAGE]);
    setHistoryOpen(false);
    setActiveTab('chat');
  };

  const handleToggleHistory = async () => {
    const nextState = !historyOpen;
    setHistoryOpen(nextState);
    if (nextState) {
      setActiveTab('chat');
      if (isAuthenticated) {
        await fetchServerSessions();
      } else {
        setGuestSessions(loadGuestSessions());
      }
    }
  };

  const handleSelectSession = async (sessionId: string) => {
    if (isAuthenticated) {
      setIsLoadingHistory(true);
      try {
        const res = await chatApi.getSessionMessages(sessionId);
        const mapped: StoredChatEntry[] = res.messages.map((m) => ({
          id: m.id,
          role: m.role,
          text: m.text,
          suggestedProducts: m.suggestedProducts ?? undefined,
          coupons: m.coupons ?? undefined,
          actions: m.actions ?? undefined,
        }));
        setActiveSessionId(sessionId);
        setMessages(mapped.length > 0 ? mapped : [WELCOME_MESSAGE]);
        setHistoryOpen(false);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Không thể tải lại đoạn hội thoại'));
      } finally {
        setIsLoadingHistory(false);
      }
      return;
    }

    const found = guestSessions.find((s) => s.id === sessionId);
    if (found) {
      setActiveSessionId(found.id);
      setMessages(found.messages.length > 0 ? found.messages : [WELCOME_MESSAGE]);
      setHistoryOpen(false);
    }
  };

  const handleDeleteSession = async (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    if (isAuthenticated) {
      try {
        await chatApi.deleteSession(sessionId);
        setServerSessions((prev) => prev.filter((s) => s.id !== sessionId));
        if (activeSessionId === sessionId) {
          setActiveSessionId(null);
          setMessages([WELCOME_MESSAGE]);
        }
        toast.success('Đã xóa đoạn hội thoại');
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Không thể xóa đoạn hội thoại'));
      }
      return;
    }

    const nextGuest = guestSessions.filter((s) => s.id !== sessionId);
    setGuestSessions(nextGuest);
    saveGuestSessions(nextGuest);
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
      setMessages([WELCOME_MESSAGE]);
    }
  };

  const persistGuestTurn = (
    targetId: string | null,
    userEntry: StoredChatEntry,
    botEntry: StoredChatEntry
  ) => {
    const nowIso = new Date().toISOString();
    const sessionId = targetId || `guest-${Date.now()}`;
    const existingList = loadGuestSessions();
    const existing = existingList.find((s) => s.id === sessionId);

    const updatedMessages = [
      ...(existing ? existing.messages : []),
      userEntry,
      botEntry,
    ].slice(-MAX_GUEST_MESSAGES);

    const updatedSession: GuestStoredSession = {
      id: sessionId,
      title: existing?.title || buildSessionTitle(userEntry.text),
      updatedAt: nowIso,
      messages: updatedMessages,
    };

    const nextSessions = [
      updatedSession,
      ...existingList.filter((s) => s.id !== sessionId),
    ].slice(0, MAX_GUEST_SESSIONS);

    saveGuestSessions(nextSessions);
    setGuestSessions(nextSessions);
    setActiveSessionId(sessionId);
  };

  const handleSwitchToTryOn = (variantId: string, productName: string) => {
    setTryOnVariantId(variantId);
    setTryOnProductLabel(productName);
    setHistoryOpen(false);
    setActiveTab('tryon');
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;

    const userEntry: StoredChatEntry = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyPayload: ChatHistoryItem[] = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userEntry]);
    setInput('');
    setIsSending(true);

    try {
      const data = await chatApi.sendMessage({
        ...(isAuthenticated && activeSessionId ? { sessionId: activeSessionId } : {}),
        message: trimmed,
        history: historyPayload,
      });

      const botEntry: StoredChatEntry = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.reply,
        suggestedProducts: data.suggestedProducts,
        coupons: data.coupons,
        actions: data.actions,
      };
      setMessages((prev) => [...prev, botEntry]);

      if (isAuthenticated) {
        if (data.sessionId) {
          setActiveSessionId(data.sessionId);
        }
        fetchServerSessions();
      } else {
        persistGuestTurn(activeSessionId, userEntry, botEntry);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Không thể kết nối trợ lý tư vấn'));
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: getApiErrorMessage(err, 'Xin lỗi, trợ lý đang bận. Bạn vui lòng thử lại sau giây lát.'),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const displayedSessions = isAuthenticated
    ? serverSessions.map((s) => ({
        id: s.id,
        title: s.title,
        updatedAt: s.updatedAt,
        count: s._count?.messages,
      }))
    : guestSessions.map((s) => ({
        id: s.id,
        title: s.title,
        updatedAt: s.updatedAt,
        count: s.messages.length,
      }));

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Mở trợ lý tư vấn FurniHome"
          className="flex items-center gap-2 rounded-full bg-[#333A32] px-4 py-3 text-sm font-medium text-white shadow-xl transition hover:scale-105 hover:bg-[#333A32]/95"
        >
          <MessageSquare className="h-5 w-5" />
          <span className="hidden sm:inline">Tư vấn & Thử phòng AI</span>
        </button>
      ) : (
        <div className="flex h-[560px] w-[360px] sm:w-[400px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-32px)] flex-col overflow-hidden rounded-3xl border border-wood/30 bg-[#F7F4EF] shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#333A32] px-4 py-3 text-white">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="h-4 w-4 text-beige shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold leading-tight truncate">Trợ lý FurniHome AI</h3>
                <p className="text-[11px] text-white/75 truncate">
                  {isAuthenticated ? 'Lưu lịch sử theo tài khoản' : 'Tư vấn & Dùng thử vào phòng'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleStartNewChat}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/20"
                title="Đoạn chat mới"
              >
                <SquarePen className="h-3.5 w-3.5" />
                Mới
              </button>
              <button
                type="button"
                onClick={handleToggleHistory}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition',
                  historyOpen
                    ? 'bg-white text-[#333A32]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                )}
                title="Lịch sử trò chuyện"
              >
                <History className="h-3.5 w-3.5" />
                Lịch sử
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-full p-1 text-white/80 hover:bg-white/10 hover:text-white"
                aria-label="Đóng khung chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 2 Tabs */}
          <div className="grid grid-cols-2 border-b border-wood/20 bg-white/80 p-1">
            <button
              type="button"
              onClick={() => {
                setHistoryOpen(false);
                setActiveTab('chat');
              }}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-semibold transition',
                activeTab === 'chat'
                  ? 'bg-[#333A32] text-white shadow-sm'
                  : 'text-brown hover:bg-beige/50'
              )}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Tư vấn sản phẩm
            </button>
            <button
              type="button"
              onClick={() => {
                setHistoryOpen(false);
                setActiveTab('tryon');
              }}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-semibold transition',
                activeTab === 'tryon'
                  ? 'bg-[#333A32] text-white shadow-sm'
                  : 'text-brown hover:bg-beige/50'
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Dùng thử vào phòng
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'tryon' ? (
            <RoomTryOnPanel
              initialVariantId={tryOnVariantId}
              initialProductLabel={tryOnProductLabel}
              onCloseWidget={() => setIsOpen(false)}
            />
          ) : historyOpen ? (
            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-ink">
                  Lịch sử hội thoại ({displayedSessions.length})
                </h4>
                <button
                  type="button"
                  onClick={handleStartNewChat}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#333A32] hover:underline"
                >
                  <SquarePen className="h-3 w-3" />
                  Tạo đoạn mới
                </button>
              </div>

              {isLoadingHistory ? (
                <div className="flex items-center justify-center py-10 text-xs text-muted gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang tải lịch sử...
                </div>
              ) : displayedSessions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-wood/30 bg-white/70 p-6 text-center text-xs text-muted">
                  Bạn chưa có đoạn hội thoại nào được lưu.
                </div>
              ) : (
                <div className="space-y-2">
                  {displayedSessions.map((session) => (
                    <div
                      key={session.id}
                      onClick={() => handleSelectSession(session.id)}
                      className={cn(
                        'group flex cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3 transition',
                        activeSessionId === session.id
                          ? 'border-[#333A32] bg-white shadow-sm'
                          : 'border-wood/20 bg-white/80 hover:border-olive/40 hover:bg-white'
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-ink">
                          {session.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {formatDate(session.updatedAt, true)}
                          {typeof session.count === 'number' ? ` · ${session.count} tin` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSession(e, session.id)}
                        className="rounded-lg p-1.5 text-muted hover:bg-rose-50 hover:text-rose-600"
                        title="Xóa đoạn hội thoại"
                        aria-label="Xóa đoạn hội thoại"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex flex-col gap-2',
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    )}
                  >
                    <div
                      className={cn(
                        'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed',
                        msg.role === 'user'
                          ? 'bg-[#333A32] text-white rounded-br-sm whitespace-pre-line'
                          : 'bg-white border border-wood/20 text-ink rounded-bl-sm shadow-sm'
                      )}
                    >
                      {msg.role === 'model' ? renderChatMarkdown(msg.text) : msg.text}
                    </div>

                    {msg.coupons && msg.coupons.length > 0 && (
                      <div className="w-full space-y-1.5">
                        {msg.coupons.map((c) => (
                          <div
                            key={c.code}
                            className="flex items-center gap-2 rounded-xl border border-olive/30 bg-white px-3 py-2 text-xs"
                          >
                            <Tag className="h-3.5 w-3.5 text-olive shrink-0" />
                            <div>
                              <span className="font-mono font-bold text-[#333A32]">{c.code}</span>
                              <span className="ml-1.5 text-muted">{c.description}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.suggestedProducts && msg.suggestedProducts.length > 0 && (
                      <div className="w-full space-y-2">
                        {msg.suggestedProducts.map((p) => (
                          <ChatProductCard
                            key={p.id}
                            product={p}
                            onTryOn={handleSwitchToTryOn}
                            onNavigate={() => setIsOpen(false)}
                          />
                        ))}
                      </div>
                    )}

                    {msg.actions &&
                      msg.actions.some((a) => a.type === 'REQUIRE_LOGIN') && (
                        <Link
                          to="/login"
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#333A32] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#333A32]/90"
                        >
                          <LogIn className="h-3.5 w-3.5" />
                          Đăng nhập ngay
                        </Link>
                      )}
                  </div>
                ))}

                {isSending && (
                  <div className="flex items-center gap-2 text-xs text-muted px-1">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Đang tra cứu sản phẩm...
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-2 border-t border-wood/20 bg-white p-2.5"
              >
                <input
                  type="text"
                  maxLength={500}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Hỏi sofa phòng 3m x 4m, mã giảm giá..."
                  className="flex-1 rounded-2xl border border-wood/25 bg-[#F7F4EF]/70 px-3.5 py-2 text-xs text-ink outline-none focus:border-[#333A32]"
                />
                <button
                  type="submit"
                  disabled={isSending || !input.trim()}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#333A32] text-white transition hover:bg-[#333A32]/90 disabled:opacity-40"
                  aria-label="Gửi tin nhắn"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
};
