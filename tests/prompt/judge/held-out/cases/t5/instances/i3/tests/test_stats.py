import unittest

from util.stats import median


class Median(unittest.TestCase):
    def test_odd(self):
        self.assertEqual(median([3, 1, 2]), 2)

    def test_even_is_mean_of_middle(self):
        self.assertEqual(median([1, 2, 3, 4]), 2.5)
