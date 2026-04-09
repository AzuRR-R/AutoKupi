'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { listConversationIdsForCurrentUser } from '@/app/actions/messages';

// ── Types ─────────────────────────────────────────────────────────────────────

type Toast = {
  id: string;
  conversationId: string;
  preview: string;
};

/** Shape of the raw row coming from Supabase Realtime INSERT */
type RawMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
};

type Props = {
  currentUserId: string;
};

// ── Component ─────────────────────────────────────────────────────────────────

export function GlobalMessageToasts({ currentUserId }: Props) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const supabase = createClient();
    let cleanup: (() => void) | null = null;

    listConversationIdsForCurrentUser().then((ids) => {
      if (ids.length === 0) return;

      // Supabase Realtime filter for `in` operator
      const filter = `conversation_id=in.(${ids.join(',')})`;

      const channel = supabase
        .channel('global-new-messages')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter,
          },
          (payload) => {
            const msg = payload.new as RawMessage;

            // Ignore own messages
            if (msg.sender_id === currentUserId) return;

            const toast: Toast = {
              id: msg.id,
              conversationId: msg.conversation_id,
              preview:
                msg.body.length > 80 ? `${msg.body.slice(0, 80)}…` : msg.body,
            };

            // Add toast; cap stack at 3
            setToasts((prev) => [toast, ...prev].slice(0, 3));

            // Auto-dismiss after 6 s
            setTimeout(() => {
              setToasts((prev) => prev.filter((t) => t.id !== toast.id));
            }, 6000);
          }
        )
        .subscribe();

      cleanup = () => {
        supabase.removeChannel(channel);
      };
    });

    return () => {
      cleanup?.();
    };
  }, [currentUserId]);

  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Obavještenja o novim porukama"
      className="fixed bottom-4 right-4 z-40 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-3 bg-white border border-gray-200 rounded-xl shadow-lg px-4 py-3 w-72 animate-in slide-in-from-bottom-2 fade-in duration-200"
        >
          {/* Icon */}
          <div className="flex-shrink-0 mt-0.5">
            <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
              <svg
                className="w-4 h-4 text-indigo-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900">Nova poruka</p>
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2 break-words">
              {toast.preview}
            </p>
          </div>

          {/* Action */}
          <Link
            href={`/messages/${toast.conversationId}`}
            onClick={() =>
              setToasts((prev) => prev.filter((t) => t.id !== toast.id))
            }
            className="flex-shrink-0 self-center text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
          >
            Otvori
          </Link>
        </div>
      ))}
    </div>
  );
}
