"""Prepare local SmartKitchen object detection data. Only 'sample' downloads files."""
import argparse
import hashlib
import html
import json
import math
import random
import tempfile
import urllib.request
import webbrowser
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent
WORK = ROOT / "work"
CLASSES = ["Trứng", "Cà chua", "Cà rốt", "Khoai tây", "Hành tây", "Tỏi",
           "Dưa chuột", "Bắp cải", "Ngô", "Chanh"]
SPLITS = ("train", "val", "test")


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def write(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf8", newline="\n")


def checksum(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def download():
    folder = WORK / "sample"
    folder.mkdir(parents=True, exist_ok=True)
    for row in read(ROOT / "sample.json"):
        dest = folder / row["file"]
        if dest.parent != folder or dest.name != row["file"]:
            raise ValueError("Tên tệp không hợp lệ")
        if dest.exists():
            if checksum(dest) != row["sha256"]:
                raise ValueError(f"Ảnh khác bản mẫu, cần kiểm tra {dest}")
            continue
        print("Tải", dest.name, flush=True)
        request = urllib.request.Request(row["url"], headers={
            "User-Agent":"SmartKitchenDataset/1.0 (https://github.com/caodang-xx/SmartKitchen-AI)"
        })
        with urllib.request.urlopen(request, timeout=60) as response:
            data = response.read(25_000_001)
        if hashlib.sha256(data).hexdigest() != row["sha256"]:
            raise ValueError(f"Nguồn thay đổi: {row['source']}")
        dest.write_bytes(data)


def yolo(box, classes=CLASSES):
    if not isinstance(box, list) or len(box) != 5:
        raise ValueError(f"Khung sai định dạng: {box}")
    c, x1, y1, x2, y2 = box
    if type(c) is not int or not 0 <= c < len(classes):
        raise ValueError(f"Mã lớp sai: {c}")
    if not all(type(n) in (float, int) and math.isfinite(n) for n in box[1:]):
        raise ValueError("Tọa độ không hợp lệ")
    if not (0 <= x1 < x2 <= 1 and 0 <= y1 < y2 <= 1 and min(x2-x1, y2-y1) >= 1e-5):
        raise ValueError(f"Khung ngoài ảnh hoặc rỗng: {box}")
    return f"{c} {(x1+x2)/2:.8f} {(y1+y2)/2:.8f} {x2-x1:.8f} {y2-y1:.8f}"


def assign(records, seed):
    groups = sorted({row["group"] for row in records})
    if len(groups) < 3:
        raise ValueError("Cần ít nhất 3 buổi chụp độc lập")
    random.Random(seed).shuffle(groups)
    n = len(groups)
    test, val = max(1, round(n*.1)), max(1, round(n*.2))
    mapping = dict(zip(groups, ["test"]*test + ["val"]*val + ["train"]*(n-test-val)))
    for row in records:
        row["split"] = mapping[row["group"]]


def photos(folder):
    return sorted(p for p in folder.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp") and p.is_file())


def session_dir(name):
    folder = WORK / "photos" / name
    if not name or folder.resolve().parent != (WORK / "photos").resolve():
        raise ValueError("Dùng tên buổi chụp, không dùng đường dẫn")
    return folder


def label(name):
    folder = session_dir(name)
    folder.mkdir(parents=True, exist_ok=True)
    files = photos(folder)
    if not files:
        raise ValueError(f"Chép ảnh vào {folder} rồi chạy lại")
    data = dict(classes=CLASSES, group=name, files={p.name: checksum(p) for p in files})
    saved = folder / "labels.json"
    if saved.exists():
        data["saved"] = read(saved)
    template = (ROOT / "label.html").read_text(encoding="utf8")
    page = folder / "label.html"
    page.write_text(template.replace("/*DATA*/null", json.dumps(data).replace("<", "\\u003c")), encoding="utf8")
    print(page)
    webbrowser.open(page.as_uri())


def local_rows():
    rows = []
    for folder in sorted((WORK / "photos").iterdir()):
        if not folder.is_dir() or not photos(folder):
            continue
        session_dir(folder.name)
        data = read(folder / "labels.json")
        if data["group"] != folder.name:
            raise ValueError(f"Sai buổi chụp {folder}")
        for p in photos(folder):
            entry = data["images"].get(p.name)
            if not entry:
                raise ValueError(f"Thiếu nhãn: {p}")
            rows.append(dict(file=p.name, group=folder.name, source=data["source"],
                             license=data["license"], **{k:entry[k] for k in ("sha256","boxes")}))
    return rows


def review(rows, out, classes=CLASSES):
    cards = []
    for row in rows:
        split = row["split"]
        overlays = []
        for c, left, top, right, bottom in row["boxes"]:
            overlays.append(f'<span title="{classes[c]}" style="left:{left*100}%;top:{top*100}%;'
                            f'width:{(right-left)*100}%;height:{(bottom-top)*100}%"></span>')
        labels = ", ".join(classes[c] for c in sorted({b[0] for b in row["boxes"]}))
        path = f'images/{split}/{row["export_id"]}.jpg'
        cards.append(f'<article><b>{split} · {labels}</b><p>{html.escape(row["file"])}</p>'
                     f'<div><img loading="lazy" alt="{labels}" src="{path}">{"".join(overlays)}</div></article>')
    page = """<!doctype html><html lang="vi"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>SmartKitchen · Rà soát khung</title>
    <style>body{font:16px system-ui;background:#faf8ee;color:#153f32;margin:4%}
    main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,370px),1fr));gap:20px}
    article{padding:14px;border-radius:16px;background:white;overflow-wrap:anywhere}
    p{font-size:13px;color:#516859}div{position:relative}img{display:block;width:100%}
    span{position:absolute;border:2px solid #63ffac;box-sizing:border-box;box-shadow:0 0 0 1px #182422}
    span:hover{background:#71ffbc55}input:checked ~ main span{display:none}</style>
    <h1>SmartKitchen · Rà soát khung</h1>
    <input id="toggle" type="checkbox"><label for="toggle">Ẩn khung</label><hr><main>"""
    (out / "review.html").write_text(page+"".join(cards)+"</main></html>",encoding="utf8")


def export(rows, dest, sample=False):
    if dest.exists():
        raise ValueError(f"{dest} đã tồn tại. Hãy chọn tên mới bằng --out.")
    counts = {s: [0]*len(CLASSES) for s in SPLITS}
    images = dict.fromkeys(SPLITS, 0)
    sessions, seen = {}, {}
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        out = Path(tmp) / "export"
        for s in SPLITS:
            for part in ("images", "labels"):
                (out / part / s).mkdir(parents=True)
        for row in rows:
            group, split, name = row["group"], row["split"], row["file"]
            if not all(isinstance(row.get(k),str) and row[k].strip() for k in ("source","license","group")):
                raise ValueError(f"Thiếu nguồn hoặc quyền sử dụng: {name}")
            if split not in SPLITS or sessions.setdefault(group,split) != split:
                raise ValueError(f"Buổi chụp bị chia sai: {group}")
            if Path(name).name != name or not row["boxes"]:
                raise ValueError(f"Kiểm tra tên ảnh và nhãn: {name}")
            src = (WORK / "sample" if sample else session_dir(group)) / name
            if checksum(src) != row["sha256"]:
                raise ValueError(f"Ảnh đã đổi sau khi gán nhãn: {name}")
            with Image.open(src) as original:
                im = ImageOps.exif_transpose(original).convert("RGB")
            im.thumbnail((1280,1280),Image.Resampling.LANCZOS)
            key = hashlib.sha256(str(im.size).encode()+im.tobytes()).hexdigest()
            if key in seen:
                raise ValueError(f"Trùng ảnh: {group}/{name} và {seen[key]}")
            seen[key] = f"{group}/{name}"
            lines = [yolo(box) for box in row["boxes"]]
            if len(set(lines)) != len(lines):
                raise ValueError(f"Trùng khung: {name}")
            for c,*_ in row["boxes"]:
                counts[split][c] += 1
            images[split] += 1
            im.save(out / "images" / split / (key+".jpg"),quality=95)
            (out / "labels" / split / (key+".txt")).write_text("\n".join(lines)+"\n",encoding="ascii")
            row["export_id"] = key
        if not all(images.values()):
            raise ValueError("Có tập rỗng")
        # JSON is a YAML subset. Keep non-ASCII class names intact on Windows.
        config = {"path":dest.resolve().as_posix(), **{s:f"images/{s}" for s in SPLITS},"names":CLASSES}
        write(out / "data.yaml",config)
        write(out / "manifest.json",rows)
        missing = {s:[CLASSES[i] for i,n in enumerate(counts[s]) if not n] for s in SPLITS}
        report = {"sample_only":sample,"images":images,"groups":len(sessions),
                  "boxes":{s:dict(zip(CLASSES,counts[s])) for s in SPLITS},"missing":missing}
        write(out / "report.json",report)
        review(rows,out)
        out.rename(dest)
    print(dest, images)
    if any(missing.values()):
        print("Thiếu lớp, chưa đủ để đánh giá đầy đủ. Xem report.json.")
    return report


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command",choices=["sample","label","build"])
    parser.add_argument("session",nargs="?")
    parser.add_argument("--out")
    parser.add_argument("--seed",type=int,default=42)
    args = parser.parse_args()
    if args.command == "label":
        if not args.session:
            parser.error("Cần tên buổi chụp")
        return label(args.session)
    demo = args.command == "sample"
    dest = WORK / (args.out or ("demo" if demo else "dataset"))
    if dest.resolve().parent != WORK.resolve():
        parser.error("--out chỉ nhận tên thư mục con của work")
    if demo:
        download()
        rows = read(ROOT / "sample.json")
    else:
        rows = local_rows()
        assign(rows,args.seed)
    export(rows,dest,demo)


if __name__=="__main__":
    try:
        main()
    except (OSError,ValueError,KeyError,TypeError) as error:
        raise SystemExit(f"Không thể xử lý dữ liệu: {error}")
