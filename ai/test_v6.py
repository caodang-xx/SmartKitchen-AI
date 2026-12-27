import unittest
from prepare_v6 import convert, ALL, NAMES


class ReviewTests(unittest.TestCase):
    def test_old_ids_and_polygons(self):
        self.assertEqual(ALL[:39], NAMES)
        boxes=convert("0 .5 .5 .3 .4\n1 0 0 1 0 1 1",["egg","pork"],"food")
        self.assertEqual([ALL[b[0]] for b in boxes],["Trứng","Thịt lợn"])

    def test_no_guess(self):
        self.assertEqual(convert("0 .5 .5 .3 .4",["meat"],"fridge"),[])
        self.assertEqual(convert("0 .5 .5 .3 .4",["pork rib"],"food"),[])
        with self.assertRaises(ValueError):
            convert("-1 .5 .5 .3 .4",["chicken"],"fridge")

    def test_source_labels(self):
        for label,expected,key,source in [("bean curd/tofu","Đậu phụ",7,"4"),
                                         ("Daging Ayam","Thịt gà",2,"2"),
                                         ("bean sprout","Giá đỗ",3,"food")]:
            b=convert(f"{key} .5 .5 .4 .5",{key:label},source)
            self.assertEqual(ALL[b[0][0]],expected)
