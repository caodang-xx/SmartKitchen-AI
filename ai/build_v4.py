"""Extend v3 using only source train frames. Split whole videos before filtering."""
import hashlib
import io
import os
import tempfile
import zipfile
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path

import yaml
from PIL import Image
import build_v3
from build_public import fetch, fingerprint, summarize
from dataset import ROOT, WORK, read, yolo
from ingredients import EXPANDED
from verify_public import config, verify

SOURCE = {"v4.zip": (
    "https://api.kaggle.com/v1/datasets/download/bmshahriaalam/vegetable-object-detection-dataset-from-bangladesh",
    "7e215ccc6b80d1b3b6456bf094c94e59c7dfa32ba9300ed4c88a363d7325669f")}
NEW = {"Spring Onion": "Hành lá", "Coriander leaves": "Rau mùi", "Pumpkin": "Bí đỏ",
       "Bottle gourd": "Bầu", "Bitter Gourd": "Mướp đắng", "Green Papaya": "Đu đủ xanh",
       "Green Banana": "Chuối xanh", "Radish": "Củ cải", "Beetroot": "Củ dền"}
NAMES = EXPANDED + list(NEW.values())
IDS = {"Tomato": 1, "Carrots": 2, "Potato": 3, "Cucumber": 6, "Cabbage": 7,
       "Lemon": 9, "Eggplant": 15, "Capsicum": 16, "Green Chilli": 17,
       "Green Beans": 18, "Cauliflower": 21, **{k: NAMES.index(v) for k,v in NEW.items()}}
HOLDOUT = {"VID_20250228_124538", "VID_20250228_135006"}


def boxes(doc, size):
    w,h = size
    if tuple(int(doc.findtext("size/"+key)) for key in ("width","height")) != size:
        raise ValueError("Kích thước XML không trùng ảnh")
    for obj in doc.findall("object"):
        name = obj.findtext("name")
        if name in ("Turnip", "Snake gourd"):
            continue
        a,b,c,d = (float(obj.findtext("bndbox/"+k)) for k in ("xmin","ymin","xmax","ymax"))
        box = [IDS[name], max(0,a/w), max(0,b/h), min(1,c/w), min(1,d/h)]
        yolo(box, NAMES)
        yield box


def frames(z):
    seen = set()
    for file in sorted(z.namelist()):
        if "/train/" not in file or not file.endswith(".xml"):
            continue
        stem = Path(file).name.split(".rf.")[0]
        video, frame = stem.split("_mp4-")
        video = "VID_" + video.split("VID_")[-1]
        if (video,frame) in seen:
            continue
        seen.add((video,frame))
        yield file, "market/"+video, "val" if video in HOLDOUT else "train"


def prepare(out):
    base = WORK / "public-v3"
    rows = read(base / "manifest.json")
    hashes = []
    stats = Counter()
    for row in rows:
        for folder,ext in (("images",".jpg"),("labels",".txt")):
            rel = Path(folder)/row["split"]/(row["export_id"]+ext)
            (out/rel).parent.mkdir(exist_ok=True, parents=True)
            os.link(base/rel, out/rel)
            if folder == "images":
                with Image.open(base/rel) as im:
                    hashes.append(fingerprint(im))
    with zipfile.ZipFile(WORK/"downloads/v4.zip") as z:
        for file,group,split in frames(z):
            photo = file[:-4]+".jpg"
            raw = z.read(photo)
            with Image.open(io.BytesIO(raw)) as im:
                try:
                    labels = {yolo(b,NAMES): b for b in boxes(ET.fromstring(z.read(file)), im.size)}
                except ValueError:
                    stats["invalid"] += 1
                    continue
                if not labels:
                    stats["empty"] += 1
                    continue
                h = fingerprint(im)
                flip = fingerprint(im.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
            if any(min((h^p).bit_count(), (flip^p).bit_count()) <= 5 for p in hashes):
                stats["similar"] += 1
                continue
            hashes.append(h)
            uid = hashlib.sha256(raw).hexdigest()
            (out/"images"/split/(uid+".jpg")).write_bytes(raw)
            (out/"labels"/split/(uid+".txt")).write_bytes(("\n".join(labels)+"\n").encode())
            rows.append(dict(file=photo, group=group, split=split, boxes=list(labels.values()), export_id=uid))
    return summarize(rows, stats, out, NAMES, EXPANDED)


def main():
    target = WORK/"public-v4"
    if not target.exists():
        build_v3.main()
        fetch(WORK/"downloads", SOURCE)
        with tempfile.TemporaryDirectory(dir=WORK) as tmp:
            out = Path(tmp)/"public-v4"
            report = prepare(out)
            if report != read(ROOT/"v4-report.json"):
                raise ValueError("Bản dựng khác danh mục v4")
            (out/"data.yaml").write_text(yaml.safe_dump(config(target,NAMES), allow_unicode=True), encoding="utf8")
            out.rename(target)
    verify(target, read(ROOT/"v4-report.json")["manifest_sha256"], NAMES)


if __name__ == "__main__":
    main()
