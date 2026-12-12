-- Demo CMS only: not an accounts, payments, or financial-ledger schema.
CREATE TABLE IF NOT EXISTS site_content (
  id integer PRIMARY KEY CHECK (id = 1),
  revision integer NOT NULL CHECK (revision > 0),
  content jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  id_hash text PRIMARY KEY,
  csrf text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_sessions_expiry_idx ON admin_sessions(expires_at);
CREATE TABLE IF NOT EXISTS admin_login_throttle (
  id text PRIMARY KEY,
  attempts integer NOT NULL,
  until_at timestamptz NOT NULL
);

-- Staging-only user authentication: not an identity-verification or wallet system.
CREATE TABLE IF NOT EXISTS app_users (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  username text NOT NULL UNIQUE,
  email text NOT NULL UNIQUE,
  phone text NOT NULL UNIQUE,
  password_salt text NOT NULL,
  password_hash text NOT NULL,
  status text NOT NULL DEFAULT 'unverified' CHECK(status IN ('unverified','suspended')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS user_sessions (
  id_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  csrf text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS user_sessions_expiry_idx ON user_sessions(expires_at);

-- Synthetic staging-only points: these are NOT currency, payment records, or a financial ledger.
CREATE TABLE IF NOT EXISTS sandbox_requests (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
 request_key uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('deposit','withdraw')),
 units integer NOT NULL CHECK(units BETWEEN 1 AND 1000000),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 created_at timestamptz NOT NULL DEFAULT now(),
 reviewed_at timestamptz,
 UNIQUE(user_id,request_key)
);
CREATE TABLE IF NOT EXISTS sandbox_entries (
 id uuid PRIMARY KEY,
 request_id uuid NOT NULL UNIQUE REFERENCES sandbox_requests(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
 delta integer NOT NULL CHECK(delta<>0),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sandbox_requests_user_idx ON sandbox_requests(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS sandbox_entries_user_idx ON sandbox_entries(user_id);
