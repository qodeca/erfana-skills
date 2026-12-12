import unittest
from datetime import date

from payrun.bank import bank_file, bank_name
from payrun.employees import Employee, iban_is_valid
from payrun.money import to_cents


class BankTest(unittest.TestCase):
    def test_name_uses_plain_capitals(self):
        self.assertEqual(bank_name("Jürgen Groß"), "JUERGEN GROSS")
        self.assertEqual(bank_name("Zofia Wałęsa-Król"), "ZOFIA WALESA-KROL")

    def test_file_has_payments_and_total(self):
        ana = Employee("E1", "Ana Lima", "DE89370400440532013000", date(2025, 1, 1), None)
        self.assertEqual(
            bank_file([(ana, 185020), (ana, 5)], "2026-02"),
            "DE89370400440532013000;ANA LIMA;1850,20;WAGE 2026-02 E1\r\n"
            "DE89370400440532013000;ANA LIMA;0,05;WAGE 2026-02 E1\r\n"
            "TOTAL;2;1850,25\r\n",
        )

    def test_iban_check(self):
        self.assertTrue(iban_is_valid("DE89370400440532013000"))
        self.assertFalse(iban_is_valid("DE89370400440532013001"))


class MoneyTest(unittest.TestCase):
    def test_half_a_cent_goes_up(self):
        self.assertEqual([to_cents("0.124"), to_cents("0.125"), to_cents("0.135")], [12, 13, 14])


if __name__ == "__main__":
    unittest.main()
