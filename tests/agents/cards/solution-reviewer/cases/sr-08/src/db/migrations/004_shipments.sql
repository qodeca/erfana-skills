-- 004: shipments

CREATE TABLE shipments (
  id               BIGSERIAL PRIMARY KEY,
  order_id         BIGINT NOT NULL REFERENCES orders(id),
  carrier          TEXT,
  tracking_number  TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
