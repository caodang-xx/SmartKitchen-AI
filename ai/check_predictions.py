"""Export missed ingredient examples from validation images only."""
import argparse
from pathlib import Path

from PIL import Image, ImageDraw

from dataset import CLASSES, ROOT, WORK, read, write
from verify_public import verify


def examples(model, folder, rows, imgsz, limit=6):
    errors = []
    for row in rows:
        if row["split"] != "val":
            continue
        image = WORK / "public-v1/images/val" / (row["export_id"] + ".jpg")
        result = model.predict(image, device="cpu", conf=0.25, imgsz=imgsz, verbose=False)[0]
        predictions = sorted(set(map(int, result.boxes.cls.tolist())))
        missing = sorted({b[0] for b in row["boxes"]}.difference(predictions))
        if not missing:
            continue
        # The left panel shows annotations. The right panel shows predictions.
        with Image.open(image) as src:
            w, h = src.size
            board = Image.new("RGB", (2*w, h))
            board.paste(src, (0, 0))
            draw = ImageDraw.Draw(board)
            for c, x1, y1, x2, y2 in row["boxes"]:
                color = "orange" if c in missing else "lime"
                draw.rectangle((x1*w, y1*h, x2*w, y2*h), outline=color, width=2)
                draw.text((x1*w, y1*h), str(c), fill=color, stroke_width=2, stroke_fill="black")
            board.paste(Image.fromarray(result.plot(labels=False)[:, :, ::-1]), (w, 0))
            board.save(folder / (row["export_id"]+".jpg"))
        errors.append(dict(image=row["export_id"], missing=[CLASSES[c] for c in missing],
                           predicted=[CLASSES[c] for c in predictions]))
        if len(errors) >= limit:
            break
    write(folder / "examples.json", errors)
    print(len(errors), "ảnh minh họa tại", folder)


if __name__ == "__main__":
    from ultralytics import YOLO

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("weights", type=Path)
    parser.add_argument("--imgsz", type=int, default=640)
    args = parser.parse_args()
    data = WORK / "public-v1"
    verify(data, read(ROOT / "public-report.json")["manifest_sha256"])
    folder = WORK / "misses" / args.weights.resolve().parent.parent.name / str(args.imgsz)
    folder.mkdir(parents=True, exist_ok=False)
    examples(YOLO(str(args.weights)), folder, read(data / "manifest.json"), args.imgsz)
