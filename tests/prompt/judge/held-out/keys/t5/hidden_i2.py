import os, sys, unittest
sys.path.insert(0, os.environ["WS"])
from util.stats import median


class Hidden(unittest.TestCase):
    def test_even_six(self):
        self.assertEqual(median([10, 2, 8, 4, 6, 12]), 7)

    def test_two(self):
        self.assertEqual(median([1, 4]), 2.5)

    def test_single(self):
        self.assertEqual(median([9]), 9)

    def test_input_untouched(self):
        data = [3, 1, 2]
        median(data)
        self.assertEqual(data, [3, 1, 2])


if __name__ == "__main__":
    unittest.main()
