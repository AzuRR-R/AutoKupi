import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { listConversations } from '@/app/actions/messages';
import { MarketplaceHeader } from '@/components/marketplace/header';
import { getHeaderProfile } from '@/lib/db/header-profile';
import { formatRelativeTime } from '@/lib/utils/time';

export default async function MessagesPage() {
  const { initialIsAuthenticated, initialUserId, initialAvatarUrl, initialFullName } = await getHeaderProfile();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/sign-in?redirect=/messages');
  }

  const conversations = await listConversations();

  return (
    <div className="min-h-screen bg-gray-50">
      <MarketplaceHeader
        initialIsAuthenticated={initialIsAuthenticated}
        initialUserId={initialUserId}
        initialAvatarUrl={initialAvatarUrl}
        initialFullName={initialFullName}
      />

      <main className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Poruke</h1>

        {conversations.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center shadow-sm">
            <svg
              className="w-12 h-12 mx-auto text-gray-300 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            <p className="text-gray-700 font-semibold">Nemate poruka</p>
            <p className="text-gray-400 text-sm mt-1">
              Kontaktirajte prodavača s oglasa da biste započeli razgovor.
            </p>
            <Link
              href="/"
              className="inline-block mt-5 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors"
            >
              Pregledaj oglase
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {conversations.map((conv) => (
              <Link
                key={conv.id}
                href={`/messages/${conv.id}`}
                className={`flex items-center justify-between gap-4 bg-white rounded-xl border px-5 py-4 hover:border-indigo-300 hover:shadow-sm transition-all ${
                  conv.unread_count > 0
                    ? 'border-indigo-200 bg-indigo-50/40'
                    : 'border-gray-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className={`truncate ${conv.unread_count > 0 ? 'font-bold text-gray-900' : 'font-semibold text-gray-900'}`}>
                    {conv.car_title ?? 'Oglas'}
                  </p>
                  <p className={`text-sm mt-0.5 truncate ${conv.unread_count > 0 ? 'text-gray-700 font-medium' : 'text-gray-500'}`}>
                    {conv.last_message ?? (
                      <span className="italic text-gray-400">Nema poruka</span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {conv.last_message_at && (
                    <time
                      dateTime={conv.last_message_at}
                      className="text-xs text-gray-400"
                    >
                      {formatRelativeTime(conv.last_message_at)}
                    </time>
                  )}

                  {conv.unread_count > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[1.375rem] h-[1.375rem] px-1 bg-red-500 text-white text-xs font-bold rounded-full leading-none">
                      {conv.unread_count > 99 ? '99+' : conv.unread_count}
                    </span>
                  )}

                  <svg
                    className="w-4 h-4 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
