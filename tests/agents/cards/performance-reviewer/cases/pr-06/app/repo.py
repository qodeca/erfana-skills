class CatalogRepo:
    def __init__(self, conn):
        self.conn = conn

    def category_id(self, slug):
        row = self.conn.execute("SELECT id FROM categories WHERE slug = ?", (slug,)).fetchone()
        return row["id"] if row else None

    def products_in(self, category_id):
        return self.conn.execute(
            "SELECT sku, name, price_cents FROM products WHERE category_id = ? ORDER BY name",
            (category_id,),
        ).fetchall()

    def stock_for(self, sku):
        row = self.conn.execute(
            "SELECT COALESCE(SUM(qty), 0) AS qty FROM stock WHERE sku = ?", (sku,)
        ).fetchone()
        return row["qty"]

    def all_categories(self):
        return self.conn.execute("SELECT id, slug FROM categories").fetchall()

    def count_in(self, category_id):
        row = self.conn.execute(
            "SELECT COUNT(*) AS n FROM products WHERE category_id = ?", (category_id,)
        ).fetchone()
        return row["n"]

    def set_count(self, category_id, n):
        self.conn.execute("UPDATE categories SET product_count = ? WHERE id = ?", (n, category_id))
