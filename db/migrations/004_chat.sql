-- Migration: Marketplace chat (conversations + messages)
-- One conversation per (car_id, buyer_id, seller_id) triplet.

-- ── conversations ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS conversations (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  car_id      uuid        NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  buyer_id    uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  seller_id   uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (car_id, buyer_id, seller_id)
);

CREATE INDEX IF NOT EXISTS idx_conversations_car_id     ON conversations(car_id);
CREATE INDEX IF NOT EXISTS idx_conversations_buyer_id   ON conversations(buyer_id);
CREATE INDEX IF NOT EXISTS idx_conversations_seller_id  ON conversations(seller_id);
CREATE INDEX IF NOT EXISTS idx_conversations_created_at ON conversations(created_at DESC);

-- ── messages ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS messages (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid        NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body            text        NOT NULL CHECK (char_length(body) <= 2000),
  created_at      timestamptz NOT NULL DEFAULT now(),
  read_at         timestamptz NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id       ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at      ON messages(created_at ASC);

-- ── RLS ──────────────────────────────────────────────────────────────────────

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages      ENABLE ROW LEVEL SECURITY;

-- conversations: participants can view their own conversations
CREATE POLICY "Participants can view conversations"
  ON conversations FOR SELECT
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

-- conversations: only the buyer can start a conversation (not with themselves)
CREATE POLICY "Buyer can create conversation"
  ON conversations FOR INSERT
  WITH CHECK (
    auth.uid() = buyer_id
    AND buyer_id <> seller_id
  );

-- messages: participants can read messages in their conversations
CREATE POLICY "Participants can view messages"
  ON messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

-- messages: participants can send messages
CREATE POLICY "Participants can send messages"
  ON messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

-- messages: participants can mark messages as read (update read_at only)
CREATE POLICY "Participants can mark messages as read"
  ON messages FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

-- No DELETE on messages or conversations for MVP.

-- ── Realtime ─────────────────────────────────────────────────────────────────
-- Enable Realtime publication for messages so clients can subscribe.
-- Run this once in Supabase dashboard if not already enabled:
--   ALTER PUBLICATION supabase_realtime ADD TABLE messages;
