import unittest
from compare_v6 import delta


class Comparison(unittest.TestCase):
    def test_points(self):
        old = dict(map50=.45,map50_95=.32,ap50={'Trứng':.8})
        new = dict(map50=.47,map50_95=.31,ap50={'Trứng':.81})
        self.assertEqual(delta(old,new), dict(map50=2,map50_95=-1,ap50={'Trứng':1}))

    def test_different_classes(self):
        with self.assertRaises(ValueError):
            delta({'ap50':{'Trứng':.7}}, {'ap50':{'Dứa':.9}})
