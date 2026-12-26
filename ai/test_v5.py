import unittest
from audit_v5 import candidates


class CandidateTests(unittest.TestCase):
    def test_geometry(self):
        self.assertEqual(candidates("1 .5 .5 .5 .5", ["egg","Water_Spinach"]),
                         [["Rau muống",.25,.25,.75,.75]])
        self.assertEqual(candidates("0 0 0 1 1 0 1", {0:"Daging Ayam"}),
                         [["Thịt gà",0,0,1,1]])

    def test_ambiguous(self):
        self.assertEqual(candidates("0 .5 .5 .2 .2", ["meat"]), [])
        with self.assertRaises(ValueError):
            candidates("-1 .5 .5 .2 .2", ["pork"])
        with self.assertRaises(ValueError):
            candidates("0 .5 .5 0 .2", ["tofu"])


class ReplayTests(unittest.TestCase):
    def test_train_only_and_cap(self):
        from train_v5 import schedule
        rows = [dict(split="train", export_id=str(i), boxes=[[0]]) for i in range(150)]
        rows += [dict(split="train", export_id="rare", boxes=[[0],[1],[1]])]
        rows += [dict(split=s, export_id=s, boxes=[[1]]) for s in ("val","test")]
        plan = dict(schedule(rows))
        self.assertEqual(len(plan),151)
        self.assertEqual(plan["rare"],3)
        self.assertEqual(plan["0"],1)
        self.assertNotIn("val",plan)
        self.assertNotIn("test",plan)
