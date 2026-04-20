import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getConversationMessages } from '@/app/actions/messages';
import { MarketplaceHeader } from '@/components/marketplace/header';
import { getHeaderProfile } from '@/lib/db/header-profile';
import { ChatView } from '@/components/messages/chat-view';

type Props = {
  params: Promise<{ conversationId: string }>;
};

export default async function ConversationPage({ params }: Props) {
  const { initialIsAuthenticated, initialUserId, initialAvatarUrl, initialFullName } = await getHeaderProfile();
  const { conversationId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect(`/sign-in?redirect=/messages/${conversationId}`);
  }

  // Fetch conversation — RLS ensures only participants can see it
  const { data: conversation, error: convError } = await supabase
    .from('conversations')
    .select('id, car_id, buyer_id, seller_id, car:cars(title)')
    .eq('id', conversationId)
    .single();

  if (convError || !conversation) {
    notFound();
  }

  // Resolve car title safely (Supabase may return array or object)
  const carRaw = conversation.car as unknown;
  const carTitle: string = (() => {
    if (!carRaw) return 'Oglas';
    if (Array.isArray(carRaw)) {
      return (carRaw[0] as { title?: string } | undefined)?.title ?? 'Oglas';
    }
    return (carRaw as { title?: string }).title ?? 'Oglas';
  })();

  // Derive the other participant's user ID
  const otherUserId =
    conversation.buyer_id === user.id
      ? conversation.seller_id
      : conversation.buyer_id;

  const messages = await getConversationMessages(conversationId);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <MarketplaceHeader
        initialIsAuthenticated={initialIsAuthenticated}
        initialUserId={initialUserId}
        initialAvatarUrl={initialAvatarUrl}
        initialFullName={initialFullName}
      />

      <main className="max-w-3xl mx-auto w-full px-4 py-6 flex-1 flex flex-col">
        <ChatView
          conversationId={conversationId}
          currentUserId={user.id}
          otherUserId={otherUserId}
          carTitle={carTitle}
          initialMessages={messages}
        />
      </main>
    </div>
  );
}
