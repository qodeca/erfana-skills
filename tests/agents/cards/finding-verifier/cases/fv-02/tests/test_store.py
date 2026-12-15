import unittest

from app.store import UserStore


class StoreTest(unittest.TestCase):
    def test_create_and_login(self):
        s = UserStore()
        s.create_user("ana@example.com", "correct horse battery")
        self.assertTrue(s.login("ana@example.com", "correct horse battery"))
        self.assertFalse(s.login("ana@example.com", "wrong password here"))

    def test_short_password(self):
        with self.assertRaises(ValueError):
            UserStore().create_user("bo@example.com", "short")


if __name__ == "__main__":
    unittest.main()
