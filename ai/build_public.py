"""Build SmartKitchen public-v1 or public-v2 from verified archives, without extracting ZIP paths."""
import argparse
import collections
import hashlib
import io
import math
import re
import shutil
import tempfile
import urllib.request
import zipfile
from pathlib import Path

import pyarrow.parquet as pq
import yaml
from PIL import Image

from dataset import CLASSES, ROOT, SPLITS, WORK, checksum, read, review, write, yolo
from verify_public import config
from ingredients import EXPANDED, zip_ids, video_ids

KAGGLE = "https://www.kaggle.com/api/v1/datasets/download/"
HF = "https://huggingface.co/datasets/LFTTim/multiple_smartphone_bangladesh_vegetable_detection/"
SOURCES = {
    "food.zip": (KAGGLE + "hoangxuanviet/food-ingredient-detection-dataset",
                 "f3e22703aaf6f01a830dbfdb6f069fa6528221623ef5a2a8664cb379599dfe79"),
    "fridge.zip": (KAGGLE + "ananashraf123/fridge",
                   "6276d5a9f2e92a4ffc0cc7e66848c196b69385cf36a91324119b20405ecc0b96"),
    "bangla.parquet": (HF + "resolve/main/data/train-00000-of-00001.parquet",
                       "8a1513076c339076c187da50b658698a36591c6c1377eb48ebc26a2be95be437"),
}
# Fixed before training. Keep every DSC photo together, and group phones by date.
FRIDGE = {"DSC": "train", "sug": "train", "20250128": "train",
          "20230412": "test", "20230428": "test", "20250130": "test", "20230502": "val"}


def fetch(cache, sources=None):
    cache.mkdir(parents=True, exist_ok=True)
    for name, (url, digest) in (sources or SOURCES).items():
        path = cache / name
        if not path.exists():
            with tempfile.TemporaryDirectory(dir=cache) as tmp:
                part = Path(tmp) / name
                print("Đang tải", name, flush=True)
                with urllib.request.urlopen(url, timeout=240) as src, part.open("wb") as dst:
                    shutil.copyfileobj(src, dst)
                if checksum(part) != digest:
                    raise ValueError(f"Sai SHA-256 khi tải {name}. Kiểm tra phiên bản nguồn.")
                part.rename(path)
        elif checksum(path) != digest:
            raise ValueError(f"Sai SHA-256: {path}")


def clipped(c, x, y, w, h):
    if not all(map(math.isfinite, (x, y, w, h))):
        raise ValueError("Tọa độ không hữu hạn")
    box = [c, max(x, 0), max(y, 0), min(x+w, 1), min(y+h, 1)]
    yolo(box, EXPANDED)
    return box


def zip_boxes(text, names, expanded=False):
    ids = zip_ids(expanded)
    boxes = []
    for line in text.splitlines():
        if not line.strip():
            continue
        idx, *coords = line.split()
        name = names[int(idx)]
        if name in ids:
            values = list(map(float, coords))
            if len(values) == 4:
                x, y, w, h = values
                boxes.append(clipped(ids[name], x-w/2, y-h/2, w, h))
            elif len(values) >= 6 and len(values) % 2 == 0 and all(map(math.isfinite, values)):
                xs, ys = values[::2], values[1::2]
                boxes.append(clipped(ids[name], min(xs), min(ys),
                                     max(xs)-min(xs), max(ys)-min(ys)))
            else:
                raise ValueError("Đa giác không hợp lệ")
    return boxes


def fridge_group(stem):
    date = re.search(r"202\d{5}", re.sub("[-_]", "", stem))
    return date[0] if date else stem[:3]


def darkness(data):
    with Image.open(io.BytesIO(data)) as im:
        return sum(im.convert("L").resize((96, 96)).histogram()[:10])


def archive_rows(path, stats, expanded=False):
    with zipfile.ZipFile(path) as z:
        names = yaml.safe_load(z.read("data.yaml"))["names"]
        variants = collections.defaultdict(list)
        for file in sorted(z.namelist()):
            if not file.endswith(".jpg"):
                continue
            label = file.replace("images/", "labels/")[:-4] + ".txt"
            boxes = zip_boxes(z.read(label).decode(), names, expanded)
            if not boxes:
                continue
            stem = Path(file).name.split(".rf.")[0]
            if re.search("istock|getty|shutterstock|alamy", stem, re.I):
                stats["stock_name"] += 1
                continue
            if path.stem == "fridge":
                session = fridge_group(stem)
                group, split = "fridge/" + session, FRIDGE[session]
                key = stem
            else:
                # Different classes often have unrelated photos called Image_1.
                key = stem + "-" + "-".join(map(str, sorted({b[0] for b in boxes})))
                group = "food/" + key
                split = file.split("/")[0].replace("valid", "val")
            variants[key].append((file, group, split, boxes))
        for candidates in variants.values():
            # Prefer unaugmented evaluation data over training variants.
            def rank(row):
                return (row[2] == "train" and path.stem == "food", darkness(z.read(row[0])))
            file, group, split, boxes = min(candidates, key=rank) if len(candidates) > 1 else candidates[0]
            stats["variants"] += len(candidates)-1
            yield file, group, split, boxes, z.read(file)


def video_boxes(objects, width, height, expanded=False):
    ids = video_ids(expanded)
    for c, (x, y, w, h) in zip(objects["categories"], objects["bbox"], strict=True):
        if c in ids:
            yield clipped(ids[c], x/width, y/height, w/width, h/height)


def video_rows(path, stats, expanded=False):
    ids = video_ids(expanded)
    with pq.ParquetFile(path) as data:
        videos = collections.defaultdict(list)
        for row in data.read(columns=["image.path", "objects.categories"]).to_pylist():
            if set(row["objects"]["categories"]).intersection(ids):
                name = row["image"]["path"]
                videos[name.split("_mp4")[0]].append(name)
        selected = set()
        for names in videos.values():
            names.sort()
            count = min(len(names), 100)
            selected.update(names[i*len(names)//count] for i in range(count))
            stats["frames_skipped"] += len(names)-count
        for batch in data.iter_batches(batch_size=32):
            for row in batch.to_pylist():
                name = row["image"]["path"]
                if name in selected:
                    raw = row["image"]["bytes"]
                    with Image.open(io.BytesIO(raw)) as im:
                        boxes = list(video_boxes(row["objects"], *im.size, expanded))
                    # All clips were filmed the same day. No frames in val/test.
                    yield name, "bangla/20250228", "train", boxes, raw


def fingerprint(image):
    gray = image.convert("L").resize((9, 9))
    p = list(gray.tobytes())
    value = 0
    for y in range(8):
        for x in range(8):
            i = 9*y+x
            for step in (1, 9):
                value = (value << 1) | (p[i] > p[i+step])
    return value


def build(cache, out, expanded=False, extra=None):
    classes = EXPANDED if expanded else CLASSES
    stats = collections.Counter()
    rows, hashes, groups = [], [], {}
    readers = {name: archive_rows if name.endswith(".zip") else video_rows for name in SOURCES}
    readers.update(extra or {})
    for name, reader in readers.items():
        for file, group, split, boxes, raw in reader(cache / name, stats, expanded):
            if groups.setdefault(group, split) != split or split not in SPLITS:
                raise ValueError(f"Nhóm chia sai: {group}")
            with Image.open(io.BytesIO(raw)) as im:
                digest = fingerprint(im)
                mirror = fingerprint(im.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
            if any(min((digest ^ h).bit_count(), (mirror ^ h).bit_count()) <= 5 for h in hashes):
                stats["similar"] += 1
                continue
            hashes.append(digest)
            uid = hashlib.sha256(raw).hexdigest()
            labels = {yolo(b, classes): b for b in boxes}
            stats["duplicate_boxes"] += len(boxes)-len(labels)
            for folder, ext, content in (("images", ".jpg", raw),
                                         ("labels", ".txt", ("\n".join(labels)+"\n").encode())):
                dest = out / folder / split
                dest.mkdir(exist_ok=True, parents=True)
                (dest / (uid+ext)).write_bytes(content)
            rows.append(dict(file=file, group=group, split=split, boxes=list(labels.values()), export_id=uid))
        print(name, len(rows), flush=True)
    return summarize(rows, stats, out, classes)

def summarize(rows, stats, out, classes, test_classes=None):
    report = {"excluded": dict(stats), "images": len(rows), "boxes": sum(len(r["boxes"]) for r in rows)}
    for split in SPLITS:
        subset = [r for r in rows if r["split"] == split]
        counts = collections.Counter(b[0] for r in subset for b in r["boxes"])
        photos = collections.Counter(c for r in subset for c in {b[0] for b in r["boxes"]})
        report[split] = dict(images=len(subset), boxes=counts.total(),
                             groups=len({r["group"] for r in subset}),
                             by_source=dict(collections.Counter(r["group"].split("/")[0] for r in subset)),
                             per_class={name: dict(images=photos[i], boxes=counts[i])
                                        for i, name in enumerate(classes)})
        if set(photos) != set(range(len(test_classes if split == "test" and test_classes else classes))):
            raise ValueError(f"Thiếu lớp trong {split}: {photos}")
    write(out / "manifest.json", rows)
    report["manifest_sha256"] = checksum(out / "manifest.json")
    write(out / "report.json", report)
    review(rows, out, classes)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=WORK / "downloads")
    parser.add_argument("--expanded", action="store_true", help="30 lớp thay cho 10 lớp")
    args = parser.parse_args()
    report_name = "expanded-report.json" if args.expanded else "public-report.json"
    target = WORK / ("public-v2" if args.expanded else "public-v1")
    if target.exists():
        raise FileExistsError(f"Giữ nguyên dữ liệu đã có: {target}")
    WORK.mkdir(exist_ok=True)
    fetch(args.cache)
    with tempfile.TemporaryDirectory(dir=WORK) as tmp:
        out = Path(tmp) / target.name
        report = build(args.cache, out, args.expanded)
        if report != read(ROOT / report_name):
            raise ValueError("Kết quả khác bản đã chốt. Kiểm tra phiên bản thư viện.")
        cfg = config(target, EXPANDED if args.expanded else CLASSES)
        (out / "data.yaml").write_text(yaml.safe_dump(cfg, allow_unicode=True), encoding="utf8")
        out.rename(target)
        print(target, report["images"], "ảnh,", report["boxes"], "khung")


if __name__ == "__main__":
    main()
