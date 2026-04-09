'use client';

import { useState, useEffect, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { sendMessage, markConversationRead, getLastSeen } from '@/app/actions/messages';
import { createClient } from '@/lib/supabase/client';
import { formatRelativeTime } from '@/lib/utils/time';
import { Avatar } from '@/components/ui/avatar';
import type { Message } from '@/types/database';

type PresenceUser = { user_id: string };
type TypingBroadcast = { payload: { user_id: string; isTyping: boolean } };

type Props = {
  conversationId: string;
  currentUserId: string;
  otherUserId: string;
  carTitle: string;
  initialMessages: Message[];
};

export function ChatView({
  conversationId,
  currentUserId,
  otherUserId,
  carTitle,
  initialMessages,
}: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [currentUserAvatarUrl, setCurrentUserAvatarUrl] = useState<string | null>(null);
  const [currentUserName, setCurrentUserName] = useState<string | null>(null);
  const [otherUserAvatarUrl, setOtherUserAvatarUrl] = useState<string | null>(null);
  const [otherUserName, setOtherUserName] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [otherOnline, setOtherOnline] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const [otherLastSeen, setOtherLastSeen] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const markReadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopTypingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const otherTypingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  // Mark all existing unread incoming messages as read on mount (once per conversation load)
  useEffect(() => {
    markConversationRead(conversationId).catch(() => {});
  }, [conversationId]);

  // Fetch other user's last seen once on mount
  useEffect(() => {
    getLastSeen(otherUserId).then((ts) => setOtherLastSeen(ts)).catch(() => {});
  }, [otherUserId]);

  useEffect(() => {
    const supabase = createClient();

    const loadProfiles = async () => {
      const { data: me } = await supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', currentUserId)
        .maybeSingle();

      const { data: other } = await supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', otherUserId)
        .maybeSingle();

      setCurrentUserAvatarUrl(me?.avatar_url ?? null);
      setCurrentUserName(me?.full_name ?? null);
      setOtherUserAvatarUrl(other?.avatar_url ?? null);
      setOtherUserName(other?.full_name ?? null);
    };

    loadProfiles().catch(() => {});
  }, [currentUserId, otherUserId]);

  // Smart auto-scroll: only scroll if user is near bottom OR the last message is own
  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    const isOwnLast = lastMsg?.sender_id === currentUserId;
    if (isAtBottomRef.current || isOwnLast) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, currentUserId]);

  // Track whether the user is near the bottom of the message list
  function handleListScroll() {
    const el = listRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isAtBottomRef.current = distFromBottom < 120;
  }

  // Debounced mark-read — called when a new incoming Realtime message arrives
  function scheduleMarkRead() {
    if (markReadTimeoutRef.current) clearTimeout(markReadTimeoutRef.current);
    markReadTimeoutRef.current = setTimeout(() => {
      markConversationRead(conversationId).catch(() => {});
    }, 600);
  }

  // Supabase Realtime — postgres_changes + presence (online status) + broadcast (typing)
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`chat:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) => {
            // Deduplicate — the sender already sees the message optimistically
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev, incoming];
          });
          if (incoming.sender_id !== currentUserId) {
            scheduleMarkRead();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const updated = payload.new as Message;
          setMessages((prev) =>
            prev.map((m) => (m.id === updated.id ? updated : m))
          );
        }
      )
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresenceUser>();
        const hasOther = Object.values(state)
          .flat()
          .some((p) => p.user_id !== currentUserId);
        setOtherOnline(hasOther);
      })
      .on('broadcast', { event: 'typing' }, (msg: TypingBroadcast) => {
        const { user_id, isTyping } = msg.payload;
        if (user_id === currentUserId) return;
        setOtherTyping(isTyping);
        if (isTyping) {
          if (otherTypingTimeoutRef.current) clearTimeout(otherTypingTimeoutRef.current);
          otherTypingTimeoutRef.current = setTimeout(() => setOtherTyping(false), 2000);
        } else {
          if (otherTypingTimeoutRef.current) clearTimeout(otherTypingTimeoutRef.current);
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ user_id: currentUserId });
        }
      });

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
      if (markReadTimeoutRef.current) clearTimeout(markReadTimeoutRef.current);
      if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
      if (stopTypingTimeoutRef.current) clearTimeout(stopTypingTimeoutRef.current);
      if (otherTypingTimeoutRef.current) clearTimeout(otherTypingTimeoutRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, currentUserId]);

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    setBody(e.target.value);
    if (!channelRef.current) return;

    // Debounce: send isTyping=true after 300ms of typing
    if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
    typingDebounceRef.current = setTimeout(() => {
      channelRef.current
        ?.send({ type: 'broadcast', event: 'typing', payload: { user_id: currentUserId, isTyping: true } })
        .catch(() => {});
    }, 300);

    // Send isTyping=false after 1500ms of no typing
    if (stopTypingTimeoutRef.current) clearTimeout(stopTypingTimeoutRef.current);
    stopTypingTimeoutRef.current = setTimeout(() => {
      channelRef.current
        ?.send({ type: 'broadcast', event: 'typing', payload: { user_id: currentUserId, isTyping: false } })
        .catch(() => {});
    }, 1500);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || isPending) return;

    setSendError(null);

    // Clear typing indicator on send
    if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
    if (stopTypingTimeoutRef.current) clearTimeout(stopTypingTimeoutRef.current);
    channelRef.current
      ?.send({ type: 'broadcast', event: 'typing', payload: { user_id: currentUserId, isTyping: false } })
      .catch(() => {});

    // Optimistic update — add message locally before server confirms
    const optimistic: Message = {
      id: `optimistic-${Date.now()}`,
      conversation_id: conversationId,
      sender_id: currentUserId,
      body: trimmed,
      created_at: new Date().toISOString(),
      read_at: null,
    };
    setMessages((prev) => [...prev, optimistic]);
    setBody('');

    startTransition(async () => {
      try {
        await sendMessage(conversationId, trimmed);
        // Realtime will deliver the real record; router.refresh keeps server
        // state in sync for future page loads.
        router.refresh();
      } catch (err) {
        // Roll back optimistic message on failure
        setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
        setBody(trimmed);
        setSendError(err instanceof Error ? err.message : 'Greška pri slanju poruke');
      }
    });
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/messages"
            className="flex items-center gap-1 text-indigo-600 hover:text-indigo-700 text-sm font-medium transition-colors flex-shrink-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Nazad
          </Link>
          <h1 className="text-lg font-bold text-gray-900 truncate">{carTitle}</h1>
        </div>
        {/* Online / last-seen status indicator */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className={`w-2 h-2 rounded-full ${otherOnline ? 'bg-green-500' : 'bg-gray-300'}`} />
          <span className="text-xs text-gray-500">
            {otherOnline
              ? 'Online'
              : otherLastSeen
              ? `Viđen ${formatRelativeTime(otherLastSeen)}`
              : 'Offline'}
          </span>
        </div>
      </div>

      {/* Typing indicator */}
      {otherTyping && (
        <p className="text-xs text-gray-400 italic mb-2 px-1">Piše…</p>
      )}

      {/* Message list */}
      {(() => {
        // Last own non-optimistic message ID — used for "Pročitano"/"Poslano" indicator
        const lastOwnMsgId =
          [...messages]
            .reverse()
            .find(
              (m) =>
                m.sender_id === currentUserId && !m.id.startsWith('optimistic-')
            )?.id ?? null;

        return (
          <div
            ref={listRef}
            onScroll={handleListScroll}
            className="flex-1 bg-white rounded-xl border border-gray-200 p-4 overflow-y-auto space-y-3 min-h-[400px] max-h-[60vh]"
          >
            {messages.length === 0 ? (
              <p className="text-center text-gray-400 py-10 text-sm">
                Nema poruka. Pošaljite prvu poruku!
              </p>
            ) : (
              messages.map((msg) => {
                const isOwn = msg.sender_id === currentUserId;
                const isOptimistic = msg.id.startsWith('optimistic-');
                const isLastOwn = isOwn && msg.id === lastOwnMsgId;
                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${isOwn ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isOwn && (
                      <Avatar
                        avatarUrl={otherUserAvatarUrl}
                        fullName={otherUserName}
                        userId={otherUserId}
                        size="sm"
                        className="mb-1"
                      />
                    )}

                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm ${
                        isOwn
                          ? 'bg-indigo-600 text-white rounded-br-sm'
                          : 'bg-gray-100 text-gray-900 rounded-bl-sm'
                      } ${isOptimistic ? 'opacity-70' : ''}`}
                    >
                      <p className="whitespace-pre-wrap break-words leading-relaxed">
                        {msg.body}
                      </p>
                      <p
                        className={`text-xs mt-1 ${
                          isOwn ? 'text-indigo-200' : 'text-gray-400'
                        }`}
                      >
                        {formatRelativeTime(msg.created_at)}
                      </p>
                      {isLastOwn && (
                        <p className="text-xs mt-0.5 text-indigo-200">
                          {msg.read_at ? '• Pročitano' : '• Poslano'}
                        </p>
                      )}
                    </div>

                    {isOwn && (
                      <Avatar
                        avatarUrl={currentUserAvatarUrl}
                        fullName={currentUserName}
                        userId={currentUserId}
                        size="sm"
                        className="mb-1"
                      />
                    )}
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>
        );
      })()}

      {/* Compose form */}
      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          type="text"
          value={body}
          onChange={handleInputChange}
          placeholder="Napišite poruku..."
          maxLength={2000}
          disabled={isPending}
          className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isPending || !body.trim()}
          className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-sm transition-colors"
        >
          Pošalji
        </button>
      </form>

      {sendError && (
        <p className="text-red-500 text-xs mt-2">{sendError}</p>
      )}
    </div>
  );
}
