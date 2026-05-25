-- ───────────────────────────────────────────────────────────────
-- AI CONVERSATIONS & MESSAGES
-- ───────────────────────────────────────────────────────────────

CREATE TABLE ai_conversations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  institution_id  uuid NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  title           text NOT NULL DEFAULT 'Nouvelle conversation',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_conversations_user ON ai_conversations(user_id);
CREATE INDEX idx_ai_conversations_institution ON ai_conversations(institution_id);

CREATE TABLE ai_messages (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  role            text NOT NULL CHECK (role IN ('user', 'ai')),
  content         text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_messages_conversation ON ai_messages(conversation_id);

-- ───────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY (RLS)
-- ───────────────────────────────────────────────────────────────
ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_messages      ENABLE ROW LEVEL SECURITY;

-- Users can only see and manage their own conversations
CREATE POLICY "conversations_isolation" ON ai_conversations
  FOR ALL USING (
    is_super_admin() OR user_id = auth.uid()
  );

-- Users can only see and manage messages of their own conversations
CREATE POLICY "messages_isolation" ON ai_messages
  FOR ALL USING (
    is_super_admin() OR EXISTS (
      SELECT 1 FROM ai_conversations c 
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );
