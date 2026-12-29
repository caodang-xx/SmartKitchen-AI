"""Train public-v2 or fine-tune public-v3 on Colab. Persist the last complete epoch and best weights."""
import argparse
import shutil
import tempfile
import urllib.request
from pathlib import Path

from dataset import ROOT, WORK, checksum, read, write
from ingredients import EXPANDED
from verify_public import verify

WEIGHTS = {
    "yolo26s": "646f8bc3fe0a656803d95c294f7852321748cb29d13466a1af8862e2db384a1b",
    "yolo26n": "9b09cc8bf347f0fc8a5f7657480587f25db09b34bf33b0652110fb03a8ad4fef",
}
VERSION = "8.4.259"


def initial_weights(name):
    dest = WORK / (name + ".pt")
    if not dest.exists():
        url = "https://github.com/ultralytics/assets/releases/download/v8.4.0/" + dest.name
        with tempfile.TemporaryDirectory(dir=WORK) as tmp:
            part = Path(tmp) / dest.name
            urllib.request.urlretrieve(url, part)
            if checksum(part) != WEIGHTS[name]:
                raise ValueError("Sai SHA-256 của trọng số ban đầu")
            part.replace(dest)
    if checksum(dest) != WEIGHTS[name]:
        raise ValueError(f"Trọng số ban đầu thay đổi: {dest}")
    return dest


def publish(source, dest):
    tmp = dest.with_suffix(".part")
    shutil.copyfile(source, tmp)
    tmp.replace(dest)


def snapshot(trainer, drive, plan):
    # Alternate slots so an interrupted copy cannot destroy the previous checkpoint.
    epoch = trainer.epoch + 1
    slot = drive / str(epoch % 2)
    slot.mkdir(exist_ok=True)
    hashes = {}
    for source in (trainer.last, trainer.best, trainer.csv):
        hashes[source.name] = checksum(source)
        dest = slot / source.name
        # Only write the inactive slot. Avoid re-uploading unchanged best weights.
        if source == trainer.best and dest.exists() and checksum(dest) == hashes[source.name]:
            continue
        shutil.copyfile(source, dest)
    write(drive / "next.json", dict(epoch=epoch, plan=plan, files=hashes))
    (drive / "next.json").replace(drive / "state.json")
    print(f"Đã lưu vòng {epoch} vào {drive}", flush=True)


def restore(drive, plan, run):
    state_file = drive / "state.json"
    if not state_file.exists():
        return 0
    state = read(state_file)
    if state["plan"] != plan:
        raise ValueError("Cấu hình đã đổi. Dùng thư mục mới để huấn luyện lại.")
    slot = drive / str(state["epoch"] % 2)
    for name in ("last.pt", "best.pt", "results.csv"):
        if checksum(slot / name) != state["files"][name]:
            raise ValueError(f"Bản lưu không toàn vẹn: {slot / name}")
        dest = run / "weights" if name.endswith(".pt") else run
        dest.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(slot / name, dest / name)
    return state["epoch"]


def fit(plan, drive, data, run, device=0, workers=2, pretrained=None, names=EXPANDED, initial_names=EXPANDED):
    from ultralytics import YOLO, __version__
    if __version__ != VERSION:
        raise RuntimeError(f"Cần ultralytics=={VERSION}")
    drive.mkdir(parents=True, exist_ok=True)
    epoch = restore(drive, plan, run)
    best = run / "weights/best.pt"
    if epoch < plan["epochs"]:
        last = run / "weights/last.pt"
        model = YOLO(str(last if epoch else (pretrained or initial_weights(plan["model"]))))
        model.add_callback("on_model_save", lambda trainer: snapshot(trainer, drive, plan))
        options = dict(device=device, data=str(data / "data.yaml"), batch=plan["batch"],
                       workers=workers, plots=False)
        if epoch:
            ckpt = model.ckpt
            if ckpt.get("epoch") != epoch-1 or ckpt.get("optimizer") is None:
                raise ValueError("Bản lưu thiếu trạng thái huấn luyện")
            if Path(ckpt["train_args"]["save_dir"]) != run:
                raise ValueError("Giữ nguyên đường dẫn thư mục chạy khi khôi phục")
            model.train(resume=True, **options)
        else:
            if pretrained:
                if list(model.names.values()) != initial_names:
                    raise ValueError("Sai thứ tự lớp của mô hình ban đầu")
                options.update(optimizer="AdamW", lr0=0.001 if names != initial_names else 0.0002, warmup_epochs=1,
                               warmup_bias_lr=0.0002, close_mosaic=2)
            model.train(project=str(run.parent), name=run.name, exist_ok=True, seed=42,
                        imgsz=plan["size"], epochs=plan["epochs"], patience=0,
                        save=True, **options)
    # Also handles interruption between final snapshot and evaluation.
    model = YOLO(str(best))
    if list(model.names.values()) != names:
        raise ValueError("Sai thứ tự lớp của mô hình")
    metrics = model.val(data=str(data / "data.yaml"), split="val", device=device,
                        imgsz=plan["size"], batch=plan["batch"], workers=workers,
                        project=str(run.parent), name="validation", exist_ok=True, plots=False)
    result = dict(plan=plan, best_sha256=checksum(best),
                  validation={k: float(v) for k, v in metrics.results_dict.items()},
                  ap50={names[int(i)]: float(score)
                        for i, score in zip(metrics.box.ap_class_index, metrics.box.ap50, strict=True)})
    publish(best, drive / "best.pt")
    publish(run / "results.csv", drive / "results.csv")
    write(drive / "summary.tmp", result)
    (drive / "summary.tmp").replace(drive / "summary.json")
    print(result["validation"], drive, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--drive", type=Path, required=True)
    parser.add_argument("--model", choices=WEIGHTS, default="yolo26s")
    parser.add_argument("--epochs", type=int, default=50)
    parser.add_argument("--batch", type=int, default=8)
    version_flags = parser.add_mutually_exclusive_group()
    version_flags.add_argument("--v4", action="store_true")
    version_flags.add_argument("--v3", action="store_true")
    args = parser.parse_args()
    if min(args.batch, args.epochs) < 1:
        parser.error("Số vòng và batch phải dương")
    import torch
    if not torch.cuda.is_available():
        raise RuntimeError("Chưa được cấp GPU. Dừng để tránh chạy huấn luyện trên CPU.")
    version = "v4" if args.v4 else "v3" if args.v3 else "v2"
    data = WORK / ("public-" + version)
    expected = read(ROOT / ("v3-report.json" if args.v3 else "expanded-report.json"))["manifest_sha256"]
    names = EXPANDED
    if args.v4:
        from build_v4 import NAMES
        names = NAMES
        expected = read(ROOT / "v4-report.json")["manifest_sha256"]
    verify(data, expected, names)
    plan = dict(model=args.model, batch=args.batch, epochs=args.epochs,
                size=640, manifest=expected, ultralytics=VERSION)
    pretrained = None
    if args.v3 or args.v4:
        baseline = read(ROOT / ("v3-validation.json" if args.v4 else "v2-validation.json"))
        pretrained = args.drive / ("v3-yolo26s-e10-b8" if args.v4 else "v2-yolo26s-e50-b8") / "best.pt"
        if args.model != baseline["model"] or not pretrained.is_file() or checksum(pretrained) != baseline["best_sha256"]:
            raise ValueError("Cần đúng best.pt YOLO26s đã xác minh của bản trước trên Drive")
        plan["initial_sha256"] = baseline["best_sha256"]
    name = f"{version}-{args.model}-e{args.epochs}-b{args.batch}"
    drive = args.drive.resolve() / name
    if (drive / "summary.json").exists():
        report = read(drive / "summary.json")
        if report["plan"] != plan or checksum(drive / "best.pt") != report["best_sha256"]:
            raise ValueError("Kết quả cũ khác cấu hình hoặc trọng số. Chọn thư mục riêng.")
        print("Đã hoàn thành", report["validation"], drive)
        return
    run = WORK / "training" / name
    if run.exists():
        previous = Path(tempfile.mkdtemp(dir=run.parent, prefix="previous-"))
        run.rename(previous / name)
    fit(plan, drive, data, run, pretrained=pretrained, names=names)


if __name__ == "__main__":
    main()
