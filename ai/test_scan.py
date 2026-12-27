import unittest
import numpy as np

from compare_scan import COMMON, labels, metrics
from recipe_coverage import coverage, shortlist


class ScanTests(unittest.TestCase):
    def test_threshold_top_class_and_repeated_boxes(self):
        output=np.zeros((1,7,8400),dtype=np.float32)
        output[0,4,0:2]=.25
        output[0,5,2]=.249
        output[0,5,3]=.8
        output[0,6,3]=.9
        self.assertEqual(labels(output,["Trứng","Tôm",None]),{"Trứng"})

    def test_invalid(self):
        out=np.zeros((1,5,8400))
        out[0,4,0]=np.nan
        with self.assertRaises(ValueError):
            labels(out,["Trứng"])
        with self.assertRaises(ValueError):
            labels(np.zeros((1,7,8400)),["Trứng"])

    def test_image_metrics(self):
        self.assertEqual(len(COMMON),9)
        self.assertEqual(metrics(1,1,2)["f1"],.4)
        self.assertEqual(metrics(0,0,0)["f1"],0)

    def test_coverage_prioritizes_full_recipes(self):
        rows=[dict(items=["Cá","Gừng"]),dict(items=["Cá","Dứa"]),dict(items=["Gà"])]
        self.assertEqual(shortlist(rows,set(),1),(1,1,("Gà",)))
        self.assertEqual(coverage(rows,{"Cá"})["complete"],0)

    def test_capture_groups_do_not_tune_on_themselves(self):
        from scan_thresholds import assess
        scores=np.array([[.2],[.2],[.8],[.8]])
        true=np.array([[True],[True],[False],[False]])
        result=assess(scores,true,np.array([0,0,1,1]))
        self.assertEqual(result["folds"][0]["threshold"],.25)
        self.assertEqual(result["folds"][1]["threshold"],.2)
        self.assertEqual(result["held_out"]["tp"],0)
        self.assertEqual(result["held_out"]["fp"],2)
        with self.assertRaises(ValueError):
            assess(scores,true,np.array([0,0,0,0]))
