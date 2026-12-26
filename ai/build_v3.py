"""Append labelled training examples without changing the public-v2 evaluation sets."""
import re
from pathlib import Path
import tempfile
import xml.etree.ElementTree as ET
import zipfile

import yaml

from build_public import KAGGLE, build, clipped, fetch, zip_boxes
from dataset import ROOT, WORK, read
from ingredients import EXPANDED, zip_ids
from verify_public import config, verify

EXTRA = {
    "0.zip": (KAGGLE+"denuwanwijesinghe/vegetable-object-detection",
              "d172f704f04588e4e82c5e25f3a792bf6a534b2b3e7248e51ab55cc39f924098"),
    "1.zip": (KAGGLE+"slirq123/common-vegetable-dataset-for-object-detection",
              "ca4ddd8511dfbb7bd8f5e4ee72853946f8fd584f863a0ab5f25072a80a129f4a"),
    "2.zip": (KAGGLE+"hermawansentyaki/10-food-ingredients",
              "12f4c870fa6ef3c8f0c605fc162883c448cc614429c46bcbf3086bc4398a353a"),
    "4.zip": (KAGGLE+"henningheyen/lvis-fruits-and-vegetables-dataset",
              "119995c26c7361748362d084e64ad1b31cbddf4e8728db8768425640cc61eb4d"),
}
LABELS = {
    "0": dict(enumerate(["carrot", "onion", "potato", "tomato"])),
    "2": {0:"broccoli", 1:"chilli", 3:"beef", 4:"corn", 5:"lemon", 7:"egg", 8:"cucumber", 9:"carrot"},
    "4": {1:"apple", 8:"bell pepper", 11:"broccoli", 14:"carrot", 15:"cauliflower",
          16:"chilli", 20:"chilli", 23:"corn", 24:"cucumber", 26:"eggplant", 28:"garlic",
          29:"ginger", 30:"strawberry", 33:"green beans", 35:"tomato", 37:"lemon",
          42:"mushroom", 43:"onion", 52:"potato", 57:"strawberry", 59:"tomato"},
}


def voc(text):
    doc = ET.fromstring(text)
    w, h = (int(doc.findtext("size/"+key)) for key in ("width","height"))
    ids = zip_ids(True)
    for obj in doc.findall("object"):
        name = obj.findtext("name")
        if name == "eggs":
            name = "egg"
        if name in ids:
            x,y,x2,y2 = (int(obj.findtext("bndbox/"+k)) for k in ("xmin","ymin","xmax","ymax"))
            yield clipped(ids[name], x/w, y/h, (x2-x)/w, (y2-y)/h)


def additions(path, stats, expanded):
    subset = path.stem
    groups = set()
    names = [LABELS.get(subset, {}).get(i, "") for i in range(63)]
    with zipfile.ZipFile(path) as z:
        for file in sorted(z.namelist()):
            is_train = "train" in file.lower().split("/")[:-1] or file.startswith("Train+xml/")
            if not is_train or not file.lower().endswith(".jpg"):
                continue
            if re.search("istock|getty|shutterstock|alamy", file, re.I):
                stats["stock_name"] += 1
                continue
            label = file[:-4].replace("images/", "labels/")
            try:
                if subset == "1":
                    boxes = list(voc(z.read(label+".xml")))
                else:
                    boxes = zip_boxes(z.read(label+".txt").decode(), names, True)
            except ValueError:
                stats["invalid_annotation"] += 1
                continue
            if not boxes:
                continue
            group = "extra"+subset+"/"+file.split(".rf.")[0]
            if group in groups:
                stats["variants"] += 1
                continue
            groups.add(group)
            yield file, group, "train", boxes, z.read(file)


def prepare(out):
    cache = WORK / "downloads"
    fetch(cache)
    fetch(cache, EXTRA)
    report = build(cache, out, True, dict.fromkeys(EXTRA, additions))
    old = read(ROOT / "expanded-report.json")
    rows = read(out / "manifest.json")
    from dataset import checksum, write
    previous = out / "previous.json"
    write(previous, rows[:old["images"]])
    if checksum(previous) != old["manifest_sha256"] or any(
            row["split"] != "train" for row in rows[old["images"]:]):
        raise ValueError("Dữ liệu gốc v2 đã thay đổi")
    previous.unlink()
    for split in ("val","test"):
        if report[split] != old[split]:
            raise ValueError("Tập đánh giá đã thay đổi")
    return report


def main():
    target = WORK / "public-v3"
    expected = read(ROOT / "v3-report.json")
    WORK.mkdir(exist_ok=True)
    if not target.exists():
        with tempfile.TemporaryDirectory(dir=WORK) as tmp:
            out = Path(tmp) / "public-v3"
            if prepare(out) != expected:
                raise ValueError("Bản dựng khác danh mục v3")
            (out/"data.yaml").write_text(yaml.safe_dump(config(target, EXPANDED), allow_unicode=True), encoding="utf8")
            out.rename(target)
    verify(target, expected["manifest_sha256"], EXPANDED)


if __name__ == "__main__":
    main()
