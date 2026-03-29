CREATE TABLE api_keys (
    key             TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    email           TEXT NOT NULL,
    tier            TEXT DEFAULT 'free' CHECK (tier IN ('free', 'pro')),
    requests_today  INT DEFAULT 0,
    last_reset_at   TIMESTAMPTZ DEFAULT NOW(),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    last_used_at    TIMESTAMPTZ
);

CREATE INDEX idx_api_keys_email ON api_keys(email);

-- Reset daily request counts (called by a daily cron or Supabase scheduled function)
CREATE OR REPLACE FUNCTION reset_daily_api_counts()
RETURNS void AS $$
BEGIN
    UPDATE api_keys SET requests_today = 0, last_reset_at = NOW()
    WHERE last_reset_at < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql;
