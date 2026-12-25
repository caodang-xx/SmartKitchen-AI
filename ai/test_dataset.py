import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image
import dataset as ds


class DatasetTests(unittest.TestCase):
    def test_box(self):
        self.assertEqual(ds.yolo([2,.1,.2,.9,.8]), "2 0.50000000 0.50000000 0.80000000 0.60000000")
        for box in [[-1,0,0,1,1],[10,0,0,1,1],[2,.1,.1,.1,.4],[0,0,-1,1,1],[3,0,0,1,float("nan")]]:
            with self.assertRaises(ValueError):
                ds.yolo(box)

    def test_groups(self):
        rows=[{"group":str(i//2)} for i in range(20)]
        ds.assign(rows,42)
        self.assertEqual([sum(r["split"]==s for r in rows) for s in ds.SPLITS],[14,4,2])
        self.assertEqual(len({(r["group"],r["split"]) for r in rows}),10)
        reverse=list(reversed([{"group":r["group"]} for r in rows]))
        ds.assign(reverse,42)
        self.assertEqual(reverse,rows[::-1])
        with self.assertRaises(ValueError):
            ds.assign(rows[:4],42)

    def test_local(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(ds,"WORK",Path(tmp)):
            for i in range(3):
                folder=ds.WORK/"photos"/str(i)
                folder.mkdir(parents=True)
                path=folder/"ảnh.jpg"
                Image.new("RGB",(40,60),(i*80,40,200)).save(path)
                ds.write(folder/"labels.json",dict(group=str(i),source="fixture",license="test",
                         images={path.name:dict(sha256=ds.checksum(path),boxes=[[0,0,0,1,1]])}))
            rows=ds.local_rows()
            ds.assign(rows,42)
            dest=ds.WORK/"export"
            report=ds.export(rows,dest)
            self.assertEqual(len(list(dest.glob("labels/*/*.txt"))),3)
            self.assertEqual(ds.read(dest/"data.yaml")["names"],ds.CLASSES)
            self.assertEqual(len(report["missing"]["test"]),9)
            with self.assertRaises(ValueError):
                ds.export(rows,dest)
            with self.assertRaisesRegex(ValueError,"Trùng ảnh"):
                ds.export(rows+[rows[0]],ds.WORK/"dupe")
            self.assertFalse((ds.WORK/"dupe").exists())
            rows[0]["license"]=""
            with self.assertRaisesRegex(ValueError,"Thiếu nguồn"):
                ds.export(rows,ds.WORK/"missing")
            rows[0]["license"]="test"
            rows[0]["sha256"]="wrong"
            with self.assertRaisesRegex(ValueError,"Ảnh đã đổi"):
                ds.export(rows,ds.WORK/"stale")

    def test_sample(self):
        rows=ds.read(ds.ROOT/"sample.json")
        groups={}
        for r in rows:
            self.assertEqual(groups.setdefault(r["group"],r["split"]),r["split"])
            for box in r["boxes"]:
                ds.yolo(box)
        self.assertEqual(len({r["sha256"] for r in rows}),len(rows))
        self.assertEqual({b[0] for r in rows if r["split"]=="train" for b in r["boxes"]},set(range(10)))


if __name__=="__main__":
    unittest.main()
