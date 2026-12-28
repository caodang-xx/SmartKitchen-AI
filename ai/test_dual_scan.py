import unittest
from dual_scan import review

class DualScan(unittest.TestCase):
    def test_no_duplicates(self):
        self.assertEqual(review({'Bầu'}, {'Bầu','Củ cải'}), {'Củ cải'})

    def test_no_unrelated(self):
        self.assertFalse(review(set(), {'Cà rốt','Cà chua'}))

    def test_no_mutation(self):
        base = {'Dưa chuột'}
        self.assertEqual(review(base, {'Mướp đắng'}), {'Mướp đắng'})
        self.assertEqual(base, {'Dưa chuột'})
