"""Private pilot only. Source and attribution in V3.md (extra2)."""
import argparse
import os
import tempfile
from pathlib import Path
import yaml
from build_v4 import NAMES
from dataset import ROOT, WORK, checksum, read
from screen_v6 import screen
from verify_public import verify
from colab_train import VERSION, fit

CLASSES = NAMES + ["Thịt gà", "Dứa"]
SHA = "4adcc0e659d0936e5d16c4b1a5cd4a87bb2e927184aca12ce27134646cb73de4"


def prepare():
    base = WORK/"public-v4"
    folder = WORK/"v6-review"
    verify(base, read(ROOT/"v4-report.json")["manifest_sha256"], NAMES)
    rows = screen(folder, read(ROOT/"v6-screen.json"), read(ROOT/"v6-review-report.json"))
    allowed = {r["sha256"] for r in rows if r["origin"] == "manifest" and r["source"] == "2.zip"}
    selection = read(ROOT/"v6-pilot.json")
    old = {r["export_id"] for r in read(base/"manifest.json")}
    if not set(selection) <= allowed or old.intersection(selection):
        raise ValueError("Invalid selection")
    dest = Path(tempfile.mkdtemp(prefix="pilot6-", dir=WORK))
    for split in ("train", "val"):
        for kind, ext in (("images", ".jpg"), ("labels", ".txt")):
            (dest/kind/split).mkdir(parents=True)
            for src in (base/kind/split).glob("*"+ext):
                os.link(src, dest/kind/split/src.name)
    for uid, (split, cls, count, digest) in selection.items():
        pic = folder/"images"/(uid+".jpg")
        if checksum(folder/"labels"/(uid+".txt")) != digest or checksum(pic) != uid or split not in ("train", "val"):
            raise ValueError(uid)
        lines = []
        for line in (folder/"labels"/(uid+".txt")).read_text().splitlines():
            k, coords = line.split(maxsplit=1)
            if int(k) != cls:
                raise ValueError(uid)
            lines.append(f"{ {41:39,44:40}[int(k)] } {coords}")
        if len(lines) != count:
            raise ValueError(uid)
        os.link(pic, dest/"images"/split/pic.name)
        (dest/"labels"/split/(uid+".txt")).write_text("\n".join(lines)+"\n")
    cfg = dict(path=str(dest), train="images/train", val="images/val", names=CLASSES)
    (dest/"data.yaml").write_text(yaml.safe_dump(cfg, allow_unicode=True))
    print(dest, {s:len(list((dest/"images"/s).glob("*.jpg"))) for s in ("train","val")})
    return dest


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--drive", type=Path)
    project = parser.parse_args().drive
    if project is None:
        prepare()
    else:
        import torch
        best = project/"v5a-yolo26s-e8-b8/best.pt"
        name = "v6-pilot-41-e8"
        drive = project/name
        if not torch.cuda.is_available() or checksum(best) != SHA or drive.exists():
            raise RuntimeError("Cần GPU, đúng V5A và thư mục kết quả mới")
        data = prepare()
        drive.mkdir()
        plan = dict(model="yolo26s", epochs=8, batch=8, size=640, initial_sha256=SHA,
                    manifest=checksum(ROOT/"v6-pilot.json"), ultralytics=VERSION, lr0=0.001)
        fit(plan, drive, data, WORK/"training"/name, pretrained=best, names=CLASSES, initial_names=NAMES)
