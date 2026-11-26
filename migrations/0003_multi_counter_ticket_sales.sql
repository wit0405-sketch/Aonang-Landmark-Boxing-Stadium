-- Multi-counter ticket sales. Additive only; existing booking and seat-lock data remain intact.
CREATE TABLE IF NOT EXISTS counter_users (
  id TEXT PRIMARY KEY NOT NULL,
  company_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS counter_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  counter_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(counter_id) REFERENCES counter_users(id)
);
CREATE INDEX IF NOT EXISTS idx_counter_sessions_expiry ON counter_sessions(expires_at);
CREATE TABLE IF NOT EXISTS ticket_sales (
  id TEXT PRIMARY KEY NOT NULL,
  counter_id TEXT NOT NULL,
  counter_name TEXT NOT NULL,
  event_date TEXT NOT NULL,
  seat_id TEXT NOT NULL,
  tier TEXT NOT NULL,
  unit_price INTEGER NOT NULL,
  sale_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(event_date, seat_id),
  FOREIGN KEY(counter_id) REFERENCES counter_users(id)
);
CREATE INDEX IF NOT EXISTS idx_ticket_sales_created ON ticket_sales(created_at);
CREATE INDEX IF NOT EXISTS idx_ticket_sales_counter ON ticket_sales(counter_id, created_at);
CREATE TABLE IF NOT EXISTS counter_sales (
  id TEXT PRIMARY KEY NOT NULL,
  counter_id TEXT NOT NULL,
  counter_name TEXT NOT NULL,
  event_date TEXT NOT NULL,
  ticket_count INTEGER NOT NULL,
  total_amount INTEGER NOT NULL,
  payment_method TEXT NOT NULL,
  customer_name TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY(counter_id) REFERENCES counter_users(id)
);
CREATE INDEX IF NOT EXISTS idx_counter_sales_created ON counter_sales(created_at);
CREATE INDEX IF NOT EXISTS idx_counter_sales_counter ON counter_sales(counter_id, created_at);
