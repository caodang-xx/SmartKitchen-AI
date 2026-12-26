"""Index candidate boxes only. No training, test scoring or changes to v4."""
import argparse
import hashlib
import io
import re
import zipfile
from collections import Counter
from pathlib import Path

import yaml
from PIL import Image

from build_public import SOURCES, fingerprint, zip_boxes
from build_v3 import EXTRA
from build_v4 import NAMES
from dataset import ROOT, WORK, checksum, read, write

TARGETS = {
    "chicken": "Thịt gà", "chicken breast": "Thịt gà", "chicken wing": "Thịt gà",
    "daging ayam": "Thịt gà", "pork": "Thịt lợn", "pork belly": "Thịt lợn",
    "pork rib": "Sườn lợn", "sweet potato": "Khoai lang", "bean sprout": "Giá đỗ",
    "bok choy": "Cải thìa", "bokchoy": "Cải thìa", "pineapple": "Dứa", "nanas": "Dứa",
    "water spinach": "Rau muống", "vine spinach": "Mồng tơi", "fish mint": "Diếp cá",
    "chayote": "Su su", "okra": "Đậu bắp", "lettuce": "Xà lách", "tofu": "Đậu phụ",
    "crab": "Cua", "mango": "Xoài", "guava": "Ổi", "watermelon": "Dưa hấu", "starfruit": "Khế",
}
assert not set(TARGETS.values()).intersection(NAMES)


def candidates(text, names):
    result = []
    for line in text.splitlines():
        if not line.strip():
            continue
        idx = int(line.split()[0])
        if idx < 0:
            raise ValueError("negative ID")
        label = names[idx].lower().replace("_", " ").strip()
        if label in TARGETS:
            # Reuse the v3 geometry validator with a single temporary class.
            box = zip_boxes("0 " + line.split(maxsplit=1)[1], ["egg"])[0]
            result.append([TARGETS[label], *box[1:]])
    return result


def scan(path, hashes, known):
    stats, counts, rows = Counter(), Counter(), []
    with zipfile.ZipFile(path) as z:
        names = yaml.safe_load(z.read("data.yaml"))["names"]
        seen = {Path(p).name.split(".rf.")[0] for p in z.namelist()
                if p.startswith(("valid/images/", "val/images/", "test/images/"))}
        for file in sorted(z.namelist()):
            if not file.startswith("train/images/") or not file.lower().endswith((".jpg",".jpeg",".png")):
                continue
            try:
                boxes = candidates(z.read(file.replace("/images/", "/labels/").rsplit(".",1)[0]+".txt").decode(), names)
            except (ValueError, KeyError, IndexError):
                stats["bad_label"] += 1
                continue
            if not boxes:
                continue
            stem = Path(file).name.split(".rf.")[0]
            if stem in seen or re.search("istock|getty|shutterstock|alamy", stem, re.I):
                stats["excluded_stem"] += 1
                continue
            seen.add(stem)
            raw = z.read(file)
            uid = hashlib.sha256(raw).hexdigest()
            if uid in known:
                stats["already_v4"] += 1
                continue
            with Image.open(io.BytesIO(raw)) as im:
                h = fingerprint(im)
                flip = fingerprint(im.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
            if any(min((h^p).bit_count(), (flip^p).bit_count()) <= 5 for p in hashes):
                stats["similar"] += 1
                continue
            hashes.append(h)
            counts.update(set(b[0] for b in boxes))
            rows.append(dict(source=path.name, file=file, sha256=uid, candidates=boxes))
    return dict(images=len(rows), per_class=dict(sorted(counts.items())), excluded=dict(stats)), rows


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--extra", type=Path, nargs="*", default=[])
    args = parser.parse_args()
    base = WORK/"public-v4"
    manifest = base/"manifest.json"
    if checksum(manifest) != read(ROOT/"v4-report.json")["manifest_sha256"]:
        raise ValueError("Sai manifest v4")
    known, hashes = set(), []
    for row in read(manifest):
        uid = row["export_id"]
        known.add(uid)
        with Image.open(base/"images"/row["split"]/(uid+".jpg")) as im:
            hashes.append(fingerprint(im))
    paths = [WORK/"downloads"/f for f in ("food.zip","fridge.zip","2.zip")]
    summaries, all_rows = {}, []
    for path in paths + args.extra:
        digest = checksum(path)
        if path in paths and digest != {**SOURCES, **EXTRA}[path.name][1]:
            raise ValueError(path)
        if path.name in summaries:
            raise ValueError("Tên ZIP trùng")
        summary, rows = scan(path, hashes, known)
        summaries[path.name] = dict(sha256=digest, **summary)
        all_rows.extend(rows)
    write(WORK/"v5-candidates.json", all_rows)
    write(WORK/"v5-audit.json", dict(images=len(all_rows), sources=summaries))


if __name__ == "__main__":
    main()
