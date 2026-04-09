'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { ConversationWithDetails, Message } from '@/types/database';

// ── getOrCreateConversation ───────────────────────────────────────────────────

/**
 * Find or create the conversation between the current user (buyer) and the
 * seller of the given car. Throws if the user is the seller or the car has no
 * owner.
 */
export async function getOrCreateConversation(
  carId: string
): Promise<{ conversationId: string }> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/sign-in?redirect=/messages');
  }

  // Fetch car to determine seller
  const { data: car, error: carError } = await supabase
    .from('cars')
    .select('id, user_id, title')
    .eq('id', carId)
    .single();

  if (carError || !car) {
    throw new Error('Oglas nije pronađen');
  }

  const sellerId: string | null = car.user_id ?? null;

  if (!sellerId) {
    throw new Error('Prodavač nije pronađen za ovaj oglas');
  }

  if (sellerId === user.id) {
    throw new Error('Ne možete kontaktirati sami sebe');
  }

  const buyerId = user.id;

  // Try to find existing conversation first
  const { data: existing } = await supabase
    .from('conversations')
    .select('id')
    .eq('car_id', carId)
    .eq('buyer_id', buyerId)
    .eq('seller_id', sellerId)
    .maybeSingle();

  if (existing) {
    return { conversationId: existing.id as string };
  }

  // Create new conversation (RLS enforces buyer_id = auth.uid())
  const { data: created, error: createError } = await supabase
    .from('conversations')
    .insert({ car_id: carId, buyer_id: buyerId, seller_id: sellerId })
    .select('id')
    .single();

  if (createError || !created) {
    console.error('[getOrCreateConversation] insert error:', createError?.message);
    throw new Error('Greška pri kreiranju razgovora');
  }

  return { conversationId: created.id as string };
}

// ── listConversations ─────────────────────────────────────────────────────────

/**
 * Return all conversations for the current user (as buyer or seller),
 * enriched with car title and last-message preview, sorted by last activity.
 */
export async function listConversations(): Promise<ConversationWithDetails[]> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return [];
  }

  const { data: conversations, error } = await supabase
    .from('conversations')
    .select(
      `id, car_id, buyer_id, seller_id, created_at, car:cars(title)`
    )
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
    .order('created_at', { ascending: false });

  if (error || !conversations) {
    console.error('[listConversations] error:', error?.message);
    return [];
  }

  // Fetch last message + unread count for each conversation (N+1 acceptable for MVP)
  const result: ConversationWithDetails[] = await Promise.all(
    conversations.map(async (conv) => {
      const { data: lastMsg } = await supabase
        .from('messages')
        .select('body, created_at')
        .eq('conversation_id', conv.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      // Count unread incoming messages (sent by the other party, not yet read)
      const { count: unreadCount } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('conversation_id', conv.id)
        .neq('sender_id', user.id)
        .is('read_at', null);

      // Supabase infers the joined relation as array; cast safely via unknown
      const carRaw = conv.car as unknown;
      const car =
        Array.isArray(carRaw)
          ? (carRaw[0] as { title: string } | undefined) ?? null
          : (carRaw as { title: string } | null);

      return {
        id: conv.id,
        car_id: conv.car_id,
        buyer_id: conv.buyer_id,
        seller_id: conv.seller_id,
        created_at: conv.created_at,
        car_title: car?.title ?? null,
        last_message: lastMsg?.body ?? null,
        last_message_at: lastMsg?.created_at ?? null,
        unread_count: unreadCount ?? 0,
      };
    })
  );

  // Sort by last activity descending
  return result.sort((a, b) => {
    const aTime = a.last_message_at ?? a.created_at;
    const bTime = b.last_message_at ?? b.created_at;
    return bTime.localeCompare(aTime);
  });
}

// ── getConversationMessages ───────────────────────────────────────────────────

/**
 * Return all messages for a conversation, ordered oldest-first.
 * RLS enforces that only participants can read.
 */
export async function getConversationMessages(
  conversationId: string
): Promise<Message[]> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return [];
  }

  const { data, error } = await supabase
    .from('messages')
    .select('id, conversation_id, sender_id, body, created_at, read_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[getConversationMessages] error:', error.message);
    return [];
  }

  return (data ?? []) as Message[];
}

// ── hasUnreadMessages ─────────────────────────────────────────────────────────

/**
 * Returns true if the current user has at least one unread incoming message
 * across all their conversations. Safe to call from client components via
 * server action invocation (one-time fetch, not polling).
 */
export async function hasUnreadMessages(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return false;

  // Step 1: get all conversation IDs the user participates in
  const { data: convs } = await supabase
    .from('conversations')
    .select('id')
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`);

  if (!convs || convs.length === 0) return false;

  const ids = convs.map((c) => c.id as string);

  // Step 2: check for any unread incoming message in those conversations
  const { count } = await supabase
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .in('conversation_id', ids)
    .neq('sender_id', user.id)
    .is('read_at', null)
    .limit(1);

  return (count ?? 0) > 0;
}

// ── touchLastSeen / getLastSeen ───────────────────────────────────────────────

/**
 * Upsert the current user's last_seen_at to now().
 * Called once on header mount — no polling.
 */
export async function touchLastSeen(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return;

  await supabase
    .from('user_presence')
    .upsert(
      { user_id: user.id, last_seen_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    );
}

/**
 * Return the last_seen_at timestamp for any user ID, or null if not found.
 * Readable by anyone (public SELECT policy).
 */
export async function getLastSeen(userId: string): Promise<string | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('user_presence')
    .select('last_seen_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) return null;
  return (data?.last_seen_at as string | undefined) ?? null;
}

// ── listConversationIdsForCurrentUser ────────────────────────────────────────

/**
 * Return all conversation IDs the current user participates in (as buyer or
 * seller). Used by the global toast listener to scope Realtime subscriptions.
 * Returns [] if unauthenticated.
 */
export async function listConversationIdsForCurrentUser(): Promise<string[]> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return [];

  const { data } = await supabase
    .from('conversations')
    .select('id')
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`);

  return (data ?? []).map((c) => c.id as string);
}

// ── markConversationRead ──────────────────────────────────────────────────────

/**
 * Set read_at = now() for all unread incoming messages in a conversation.
 * Only marks messages where sender_id != current user (incoming messages).
 * RLS enforces that only participants can update.
 * Non-critical: errors are logged but not thrown.
 */
export async function markConversationRead(conversationId: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return;

  const { error } = await supabase
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .neq('sender_id', user.id)
    .is('read_at', null);

  if (error) {
    console.error('[markConversationRead] error:', error.message);
    return;
  }

  revalidatePath(`/messages/${conversationId}`);
  revalidatePath('/messages');
}

// ── sendMessage ───────────────────────────────────────────────────────────────

/**
 * Insert a new message into a conversation.
 * Validates body length and relies on RLS to enforce participant membership.
 */
export async function sendMessage(
  conversationId: string,
  body: string
): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Niste prijavljeni');
  }

  const trimmed = body.trim();
  if (!trimmed) {
    throw new Error('Poruka ne može biti prazna');
  }
  if (trimmed.length > 2000) {
    throw new Error('Poruka ne može biti duža od 2000 znakova');
  }

  const { error } = await supabase.from('messages').insert({
    conversation_id: conversationId,
    sender_id: user.id,
    body: trimmed,
  });

  if (error) {
    console.error('[sendMessage] error:', error.message);
    throw new Error('Greška pri slanju poruke');
  }

  revalidatePath(`/messages/${conversationId}`);
}
