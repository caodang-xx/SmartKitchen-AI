"""Verify the local export against the committed public-v1 manifest hash."""

import yaml

from dataset import CLASSES, ROOT, SPLITS, WORK, checksum, read, yolo


def config(folder):
    return {"path": folder.as_posix(), "names": CLASSES, **{k: f"images/{k}" for k in SPLITS}}


def verify(folder, expected):
    manifest = folder / "manifest.json"
    if checksum(manifest) != expected:
        raise ValueError("Danh mục khác public-v1. Kiểm tra lại nguồn và phiên bản trình tạo.")
    if yaml.safe_load((folder / "data.yaml").read_text(encoding="utf8")) != config(folder):
        raise ValueError("Cấu hình data.yaml sai đường dẫn, tập hoặc thứ tự lớp")
    groups, seen = {}, set()
    files = set()
    for row in read(manifest):
        group, split, uid = row["group"], row["split"], row["export_id"]
        if split not in SPLITS or groups.setdefault(group, split) != split:
            raise ValueError(f"Nhóm chia sai: {group}")
        image = folder / "images" / split / (uid + ".jpg")
        label = folder / "labels" / split / (uid + ".txt")
        if uid in seen or checksum(image) != uid:
            raise ValueError(f"Ảnh trùng hoặc thay đổi: {image}")
        if label.read_text(encoding="utf8").splitlines() != [yolo(box) for box in row["boxes"]]:
            raise ValueError(f"Nhãn thay đổi: {label}")
        seen.add(uid)
        files.update((image, label))
    actual = {file for name in ("images", "labels") for split in SPLITS
              for file in (folder / name / split).rglob("*") if file.is_file()}
    if files != actual:
        raise ValueError("Tệp ảnh hoặc nhãn ngoài danh mục")
    print(f"Đã xác minh {len(seen)} ảnh và nhãn trong {len(groups)} nhóm.")
    return len(seen)


if __name__ == "__main__":
    verify(WORK / "public-v1", read(ROOT / "public-report.json")["manifest_sha256"])
