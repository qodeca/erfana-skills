import unittest
from decimal import Decimal

from billing import compute_invoice


class ComputeInvoiceTest(unittest.TestCase):
    def test_single_item(self):
        inv = compute_invoice({"country": "PL"}, [{"sku": "A", "qty": 1, "price": 100}])
        self.assertEqual(inv["subtotal"], Decimal("100.00"))
        self.assertEqual(inv["tax"], Decimal("23.00"))
        self.assertEqual(inv["total"], Decimal("123.00"))

    def test_annual_subscription_discount(self):
        inv = compute_invoice({"country": "DE", "annual": True}, [{"sku": "S", "qty": 2, "price": 10, "kind": "subscription"}])
        self.assertEqual(inv["subtotal"], Decimal("18.00"))

    def test_bulk_goods_discount(self):
        inv = compute_invoice({"country": "US"}, [{"sku": "G", "qty": 50, "price": 2}])
        self.assertEqual(inv["total"], Decimal("97.00"))

    def test_tax_exempt(self):
        inv = compute_invoice({"country": "FR", "tax_exempt": True}, [{"sku": "A", "qty": 1, "price": 10}])
        self.assertEqual(inv["tax"], Decimal("0"))

    def test_fixed_coupon_floors_at_zero(self):
        inv = compute_invoice({"country": "US"}, [{"sku": "A", "qty": 1, "price": 5}], {"type": "fixed", "value": 20})
        self.assertEqual(inv["total"], Decimal("0.00"))

    def test_rejects_unknown_country(self):
        with self.assertRaises(ValueError):
            compute_invoice({"country": "XX"}, [{"sku": "A", "qty": 1, "price": 1}])


if __name__ == "__main__":
    unittest.main()
