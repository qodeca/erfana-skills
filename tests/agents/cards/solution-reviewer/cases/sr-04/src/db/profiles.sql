CREATE TABLE profiles (
  customer_id   BIGINT PRIMARY KEY REFERENCES customers(id),
  display_name  TEXT NOT NULL,
  phone         TEXT,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
