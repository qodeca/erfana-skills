class OrderRepo:
    def __init__(self, conn):
        self.conn = conn

    def orders_for(self, customer_id):
        return self.conn.execute(
            "SELECT id, placed_at, currency FROM orders"
            " WHERE customer_id = ? ORDER BY placed_at DESC, id DESC",
            (customer_id,),
        ).fetchall()

    def order(self, order_id):
        return self.conn.execute(
            "SELECT id, customer_id, placed_at, currency FROM orders WHERE id = ?",
            (order_id,),
        ).fetchone()

    def items_for(self, order_id):
        return self.conn.execute(
            "SELECT sku, qty, unit_price_cents FROM order_items WHERE order_id = ?",
            (order_id,),
        ).fetchall()

    def items_for_customer(self, customer_id):
        return self.conn.execute(
            "SELECT oi.order_id, oi.qty, oi.unit_price_cents FROM order_items oi"
            " JOIN orders o ON o.id = oi.order_id WHERE o.customer_id = ?",
            (customer_id,),
        ).fetchall()

    def rate(self, currency):
        row = self.conn.execute(
            "SELECT rate_to_eur FROM fx_rates WHERE currency = ?", (currency,)
        ).fetchone()
        return row["rate_to_eur"]
