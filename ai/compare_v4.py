"""Evaluate v4 on the original 684 validation images with the expanded label table."""
import sys
from pathlib import Path

import yaml

from build_v4 import NAMES
from dataset import WORK, ROOT, read, checksum, write
from ingredients import EXPANDED
from verify_public import config, verify


def compare(folder):
    import torch
    from ultralytics import YOLO
    data = WORK / "public-v3"
    baseline = read(ROOT / "v3-validation.json")
    verify(data, baseline["manifest"], EXPANDED)
    best = folder / "best.pt"
    result = read(folder / "summary.json")
    if not torch.cuda.is_available() or checksum(best) != result["best_sha256"]:
        raise RuntimeError("Kiểm tra GPU và trọng số v4")
    model = YOLO(str(best))
    if list(model.names.values()) != NAMES:
        raise ValueError("Sai bảng lớp v4")
    path = WORK / "original-val.yaml"
    path.write_text(yaml.safe_dump(config(data,NAMES), allow_unicode=True), encoding="utf8")
    metrics = model.val(data=str(path), split="val", device=0, imgsz=640,
                        batch=result["plan"]["batch"], plots=False, project=str(WORK), name="old-val")
    ap = {EXPANDED[int(i)]: float(v)*100
          for i,v in zip(metrics.box.ap_class_index, metrics.box.ap50, strict=True)}
    if set(ap) != set(EXPANDED):
        raise ValueError("Thiếu lớp trong tập val cũ")
    write(folder/"original-val.json", dict(best_sha256=result["best_sha256"],
          map50=100*float(metrics.box.map50), map50_95=100*float(metrics.box.map), ap50={name: ap[name] for name in EXPANDED}))


if __name__ == "__main__":
    compare(Path(sys.argv[1]))
