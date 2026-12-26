import unittest
from build_v3 import LABELS, voc
from dataset import ROOT, read
from ingredients import EXPANDED, zip_ids


class DataTests(unittest.TestCase):
    def test_voc(self):
        xml = """<annotation><size><width>200</width><height>100</height></size>
        <object><name>eggs</name><bndbox><xmin>20</xmin><ymin>10</ymin>
        <xmax>100</xmax><ymax>50</ymax></bndbox></object></annotation>"""
        self.assertEqual(list(voc(xml)), [[0, .1, .1, .5, .5]])

    def test_mapping(self):
        for mapping in LABELS.values():
            self.assertTrue(set(mapping.values()) <= zip_ids(True).keys())
        self.assertEqual(EXPANDED[zip_ids(True)[LABELS["4"][29]]], "Gừng")

    def test_frozen_eval(self):
        v2 = read(ROOT / "expanded-report.json")
        v3 = read(ROOT / "v3-report.json")
        for split in ("val", "test"):
            self.assertEqual(v2[split], v3[split])
        self.assertEqual(v3["images"]-v2["images"], v3["train"]["images"]-v2["train"]["images"])
        self.assertEqual(read(ROOT / "v2-validation.json")["manifest"], v2["manifest_sha256"])
        for name in ("Gừng", "Đậu cô ve", "Tỏi", "Hành tây", "Bông cải xanh"):
            self.assertGreater(v3["train"]["per_class"][name]["images"],
                               v2["train"]["per_class"][name]["images"])
