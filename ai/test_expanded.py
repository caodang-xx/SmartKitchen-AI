import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

from build_public import video_boxes, zip_boxes
from colab_train import restore, snapshot
from dataset import CLASSES, ROOT, SPLITS, read, yolo
from ingredients import EXPANDED, zip_ids


class ExpandedTests(unittest.TestCase):
    def test_stable_ids(self):
        self.assertEqual(len(set(EXPANDED)), 30)
        self.assertEqual(EXPANDED[:10], CLASSES)
        self.assertEqual(set(zip_ids(True).values()), set(range(30)))
        self.assertEqual(zip_ids(True)["brinjal"], zip_ids(True)["eggplant"])
        row = "0 .5 .5 .25 .25"
        self.assertFalse(zip_boxes(row, ["yogurt"]))
        box, = zip_boxes(row, ["yogurt"], expanded=True)
        self.assertTrue(yolo(box, EXPANDED).startswith("29 "))
        with self.assertRaises(ValueError):
            yolo(box)

    def test_video_categories(self):
        objects = {"categories": [4, 6, 9, 12, 17], "bbox": [[1, 2, 4, 5]] * 5}
        self.assertFalse(list(video_boxes(objects, 10, 10)))
        labels = [EXPANDED[b[0]] for b in video_boxes(objects, 10, 10, True)]
        self.assertEqual(labels, ["Ớt chuông", "Súp lơ trắng", "Cà tím", "Ớt"])

    def test_coverage(self):
        report = read(ROOT / "expanded-report.json")
        for split in SPLITS:
            counts = report[split]["per_class"]
            self.assertEqual(list(counts), EXPANDED)
            self.assertTrue(all(r["images"] > 0 for r in counts.values()))
            self.assertEqual(sum(r["boxes"] for r in counts.values()), report[split]["boxes"])
        for key in ["images", "boxes"]:
            self.assertEqual(sum(report[s][key] for s in SPLITS), report[key])

    def test_resume_integrity(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            run = root / "local"
            plan = {"model": "yolo26s"}
            trainer = SimpleNamespace(epoch=0, last=root/"last.pt", best=root/"best.pt",
                                      csv=root/"results.csv")
            self.assertEqual(restore(root, plan, run), 0)
            for p in [trainer.last, trainer.best, trainer.csv]:
                p.write_bytes(b"first")
            snapshot(trainer, root, plan)
            trainer.epoch = 1
            trainer.last.write_bytes(b"second")
            snapshot(trainer, root, plan)
            (root/"1/last.pt").write_bytes(b"incomplete")
            self.assertEqual(restore(root, plan, run), 2)
            self.assertEqual((run/"weights/last.pt").read_bytes(), b"second")
            with self.assertRaises(ValueError):
                restore(root, {"model": "yolo26n"}, run)
            (root/"0/last.pt").write_bytes(b"changed")
            with self.assertRaises(ValueError):
                restore(root, plan, run)
