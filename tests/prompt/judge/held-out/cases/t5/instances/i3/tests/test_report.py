import unittest

from util.stats import median


class ReportMedian(unittest.TestCase):
    # Reports show the lower middle value for even-length lists.
    def test_even_is_lower_middle(self):
        self.assertEqual(median([1, 2, 3, 4]), 2)

    def test_empty(self):
        with self.assertRaises(ValueError):
            median([])
