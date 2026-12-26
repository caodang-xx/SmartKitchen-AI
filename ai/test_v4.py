import unittest
import xml.etree.ElementTree as ET
from unittest.mock import Mock
from build_v4 import EXPANDED, NAMES, boxes, frames


class MarketTest(unittest.TestCase):
    def test_mapping(self):
        self.assertEqual(NAMES[:30], EXPANDED)
        self.assertEqual(len(set(NAMES)), 39)
        xml = ET.fromstring("""<annotation><size><width>640</width><height>360</height></size>
        <object><name>Spring Onion</name><bndbox><xmin>320</xmin><ymin>0</ymin>
        <xmax>641</xmax><ymax>180</ymax></bndbox></object></annotation>""")
        self.assertEqual(list(boxes(xml, (640,360))), [[30,0.5,0,1,0.5]])
        with self.assertRaises(ValueError):
            list(boxes(xml, (360,640)))

    def test_split_by_video(self):
        z = Mock()
        z.namelist.return_value = [
            "x/train/VID_20250228_124538_mp4-1.rf.a.xml",
            "x/train/VID_20250228_124538_mp4-1.rf.b.xml",
            "x/train/VID_20250228_124538_mp4-2.rf.c.xml",
            "x/test/VID_20250228_125904_mp4-1.rf.a.xml",
            "x/valid/VID_20250228_125904_mp4-2.rf.a.xml",
            "x/train/VID_20250228_125904_mp4-3.rf.a.xml"]
        self.assertEqual([s for _,_,s in frames(z)], ["val","val","train"])
