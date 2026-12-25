import io
import tempfile
import unittest
import zipfile
from collections import Counter
from pathlib import Path
from unittest.mock import patch

from PIL import Image

import build_public as public
from dataset import checksum, write, yolo
from verify_public import config, verify


class PublicDataTests(unittest.TestCase):
    def test_zip_boxes(self):
        boxes = public.zip_boxes("0 .5 .5 .5 .5\n1 .5 .5 1 1\n2 0 .1 .4 .3 .15 1",
                                 ["garlic", "apple", "egg"])
        self.assertEqual(boxes, [[5, .25, .25, .75, .75], [0, 0, .1, .4, 1]])
        for line in ("0 .5 .5 .1 -1", "0 nan .5 .5 .5", "0 1 1 1 0 1"):
            with self.assertRaises(ValueError):
                public.zip_boxes(line, ["egg"])

    def test_coco_is_xywh(self):
        obj = {"categories": [20, 9], "bbox": [[20, 10, 80, 40], [1, 1, 1, 1]]}
        self.assertEqual(list(public.video_boxes(obj, 200, 50)), [[1, .1, .2, .5, 1]])

    def test_groups(self):
        for stem in ("IMG_20230428_090000", "2023-04-28_0934", "IMG202304281259"):
            self.assertEqual(public.fridge_group(stem), "20230428")
        self.assertEqual(public.fridge_group("DSC_4711"), "DSC")

    def test_variants_stay_together(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "food.zip"
            data = io.BytesIO()
            Image.new("RGB", (16, 16)).save(data, "JPEG")
            with zipfile.ZipFile(path, "w") as z:
                z.writestr("data.yaml", "names: [egg]")
                for split in ("train", "valid"):
                    z.writestr(f"{split}/images/a.rf.{split}.jpg", data.getvalue())
                    z.writestr(f"{split}/labels/a.rf.{split}.txt", "0 .5 .5 .5 .5")
            rows = list(public.archive_rows(path, Counter()))
            self.assertEqual([r[2] for r in rows], ["val"])

    def test_corrupt_cache(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(public, "SOURCES", {"a": ("", "wrong")}):
            (Path(tmp) / "a").write_bytes(b"bad")
            with self.assertRaises(ValueError):
                public.fetch(Path(tmp))

    def test_changed_labels_and_split_leak(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            write(folder / "data.yaml", config(folder))
            for sub in ("images", "labels"):
                (folder / sub / "train").mkdir(parents=True)
            sample = folder / "image"
            sample.write_bytes(b"example")
            uid = checksum(sample)
            sample.rename(folder / "images/train" / (uid+".jpg"))
            box = [0, 0, 0, 1, 1]
            label = folder / "labels/train" / (uid+".txt")
            label.write_text(yolo(box))
            row = dict(group="one", split="train", export_id=uid, boxes=[box])
            path = folder / "manifest.json"
            write(path, [row])
            self.assertEqual(verify(folder, checksum(path)), 1)
            label.write_text("")
            with self.assertRaisesRegex(ValueError, "Nhãn"):
                verify(folder, checksum(path))
            label.write_text(yolo(box))
            write(path, [row, dict(row, split="test")])
            with self.assertRaisesRegex(ValueError, "Nhóm"):
                verify(folder, checksum(path))
