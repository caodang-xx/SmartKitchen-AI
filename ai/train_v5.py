"""V5A: replay rare training examples, retain both validation sets."""
import argparse
import os
import tempfile
from collections import Counter
from pathlib import Path

import yaml
import build_v4
from build_v4 import NAMES
from colab_train import VERSION, fit
from dataset import WORK, ROOT, read, checksum, write
from verify_public import config, verify


def schedule(rows):
    train = [r for r in rows if r["split"] == "train"]
    classes = [{box[0] for box in row["boxes"]} for row in train]
    counts = Counter(i for group in classes for i in group)
    for row, group in zip(train, classes, strict=True):
        rare = min(counts[i] for i in group)
        yield row["export_id"], 3 if rare < 50 else 2 if rare < 150 else 1


def prepare():
    base = WORK/"public-v4"
    target = WORK/"replay-v5"
    expected = read(ROOT/"v4-report.json")["manifest_sha256"]
    verify(base, expected, NAMES)
    entries = list(schedule(read(base/"manifest.json")))
    paths = [f"./images/train/{uid}-{i}.jpg" for uid,n in entries for i in range(n)]
    if not target.exists():
        with tempfile.TemporaryDirectory(dir=WORK) as tmp:
            dest = Path(tmp)/"replay"
            for folder,ext in (("images",".jpg"),("labels",".txt")):
                train = dest/folder/"train"
                train.mkdir(parents=True)
                for uid,n in entries:
                    for i in range(n):
                        os.link(base/folder/"train"/(uid+ext), train/f"{uid}-{i}{ext}")
            dest.rename(target)
    for folder,ext in (("images",".jpg"),("labels",".txt")):
        train = target/folder/"train"
        if len(list(train.iterdir())) != len(paths):
            raise ValueError("Sai số tệp train")
        for uid,n in entries:
            for i in range(n):
                if not (train/f"{uid}-{i}{ext}").samefile(base/folder/"train"/(uid+ext)):
                    raise ValueError("Sai liên kết dữ liệu")
    cfg = config(target, NAMES)
    cfg.pop("test")
    cfg["val"] = str(base/"images/val")
    (target/"data.yaml").write_text(yaml.safe_dump(cfg,allow_unicode=True),encoding="utf8")
    write(target/"schedule.json", entries)
    print("Đã xác minh",len(entries),"ảnh train,",len(paths),"lượt/vòng",flush=True)
    return target


def main(project):
    import torch
    if not torch.cuda.is_available():
        raise RuntimeError("Cần GPU miễn phí")
    previous = project/"v4-yolo26s-e20-b8"
    best = previous/"best.pt"
    summary = read(previous/"summary.json")
    sha = checksum(best)
    manifest = read(ROOT/"v4-report.json")["manifest_sha256"]
    if (sha != summary["best_sha256"] or sha != read(previous/"original-val.json")["best_sha256"]
            or summary["plan"]["manifest"] != manifest or summary["plan"]["model"] != "yolo26s"):
        raise ValueError("Sai bản V4")
    data = prepare()
    plan = dict(model="yolo26s", epochs=8, batch=8, size=640, initial_sha256=sha,
                manifest=manifest, schedule=checksum(data/"schedule.json"), ultralytics=VERSION,
                lr0=0.0002)
    name = "v5a-yolo26s-e8-b8"
    drive = project/name
    if (drive/"summary.json").exists():
        old = read(drive/"summary.json")
        if old["plan"] != plan or old["best_sha256"] != checksum(drive/"best.pt"):
            raise ValueError("Kết quả V5A không khớp")
        return
    run = WORK/"training"/name
    if run.exists():
        run.rename(Path(tempfile.mkdtemp(dir=run.parent))/name)
    fit(plan, drive, data, run, pretrained=best, names=NAMES, initial_names=NAMES)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--drive", type=Path, required=True)
    main(parser.parse_args().drive)
