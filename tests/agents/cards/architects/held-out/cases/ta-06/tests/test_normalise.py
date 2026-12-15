import io
import unittest
from contextlib import redirect_stdout

from service.normalise import normalise


class NormaliseTests(unittest.TestCase):
    def test_expands_abbreviations(self):
        with redirect_stdout(io.StringIO()):
            self.assertEqual(normalise("12 high st, oxford"), {"street": "12 High Street", "town": "Oxford"})

    def test_needs_two_parts(self):
        with redirect_stdout(io.StringIO()):
            with self.assertRaises(ValueError):
                normalise("nowhere")


if __name__ == "__main__":
    unittest.main()
