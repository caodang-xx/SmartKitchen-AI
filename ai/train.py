"""Train a detector. Model selection uses val only."""
import argparse
from pathlib import Path

from verify_public import verify
from dataset import ROOT, WORK, checksum, read, write


def train(args):
    from ultralytics import YOLO, __version__

    data = WORK / "public-v1"
    expected = read(ROOT / "public-report.json")["manifest_sha256"]
    verify(data, expected)
    model = YOLO(str(args.weights))
    options = dict(data=str(data / "data.yaml"), device=args.device, epochs=args.epochs,
                   imgsz=args.imgsz, batch=args.batch, workers=args.workers,
                   seed=42, project=str(ROOT / "runs"), name="public-v1", exist_ok=False,
                   optimizer="AdamW", plots=False, amp=False)
    if args.quick:
        options.update(freeze=10, mosaic=0.0, close_mosaic=0)
    metrics = model.train(**options)
    folder = Path(model.trainer.save_dir)
    report = dict(ultralytics=__version__, dataset=expected,
                  best_sha256=checksum(folder / "weights" / "best.pt"),
                  validation={key: float(value) for key, value in metrics.results_dict.items()})
    write(folder / "summary.json", report)
    print(folder / "summary.json")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--weights", default="yolo11n.pt")
    parser.add_argument("--device", default="0")
    parser.add_argument("--epochs", type=int, default=50)
    parser.add_argument("--batch", type=int, default=16)
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--quick", action="store_true", help="Freeze backbone and disable mosaic")
    train(parser.parse_args())
