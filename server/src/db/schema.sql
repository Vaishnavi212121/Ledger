-- Ledger database schema
-- Postgres 14+

CREATE TABLE IF NOT EXISTS users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  display_name   TEXT NOT NULL,
  region         TEXT DEFAULT 'global',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

CREATE TABLE IF NOT EXISTS activities (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category       TEXT NOT NULL CHECK (category IN ('transport', 'energy', 'food', 'goods', 'waste')),
  type           TEXT NOT NULL,
  quantity       NUMERIC(12, 3) NOT NULL CHECK (quantity >= 0 AND quantity <= 1000000),
  unit           TEXT NOT NULL,
  co2e_kg        NUMERIC(12, 3) NOT NULL CHECK (co2e_kg >= 0), -- computed at insert time, immutable
  occurred_on    DATE NOT NULL,
  note           TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activities_user_date ON activities (user_id, occurred_on DESC);
CREATE INDEX IF NOT EXISTS idx_activities_category ON activities (user_id, category);

CREATE TABLE IF NOT EXISTS goals (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category       TEXT CHECK (category IN ('transport', 'energy', 'food', 'goods', 'waste', 'overall')),
  target_kg      NUMERIC(12, 3) NOT NULL CHECK (target_kg > 0),
  period         TEXT NOT NULL CHECK (period IN ('weekly', 'monthly', 'annual')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  active         BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_goals_user_active ON goals (user_id, active);

-- Append-only event log for streaks / badges, kept separate from activities
-- so gamification logic never has to mutate historical emissions records.
CREATE TABLE IF NOT EXISTS achievements (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_key      TEXT NOT NULL,
  earned_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_key)
);
