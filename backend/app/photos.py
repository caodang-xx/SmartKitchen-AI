"""Optional single-worker CPU detector. Never accepts a model from the request."""
import hashlib
import os
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from threading import Lock

from fastapi import HTTPException, Request
from PIL import Image, ImageOps, UnidentifiedImageError

from .review import MODEL, NAMES, Detection, Review

LIMIT = 6 * 1024 * 1024
busy = Lock()
unavailable = "AI chưa sẵn sàng. Bạn vẫn có thể nhập nguyên liệu bằng tay."


@lru_cache(maxsize=1)
def load_model():
    path = Path(os.environ["KITCHEN_WEIGHTS"])
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != MODEL["best_sha256"]:
            raise ValueError("Sai trọng số")
    from ultralytics import YOLO
    model = YOLO(str(path), task="detect")
    if model.names != dict(enumerate(NAMES)):
        raise ValueError("Sai bảng nhãn")
    return model


async def read_photo(request: Request):
    if request.headers.get("content-type", "").split(";")[0] not in ("image/jpeg", "image/png"):
        raise HTTPException(415, "Chỉ nhận JPEG hoặc PNG.")
    buf = BytesIO()
    async for chunk in request.stream():
        if buf.tell() + len(chunk) > LIMIT:
            raise HTTPException(413, "Ảnh vượt quá 6 MiB.")
        buf.write(chunk)
    buf.seek(0)
    return buf


def detect(buf):
    if not busy.acquire(blocking=False):
        raise HTTPException(503, "Máy đang xử lý một ảnh khác.")
    try:
        try:
            with Image.open(buf, formats=("JPEG", "PNG")) as source:
                if source.width * source.height > 16_000_000:
                    raise HTTPException(413, "Ảnh vượt quá 16 triệu điểm ảnh.")
                image = ImageOps.exif_transpose(source).convert("RGB")
        except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
            raise HTTPException(422, "Không đọc được ảnh.") from exc
        try:
            model = load_model()
            try:
                result = model.predict(image, device="cpu", imgsz=640, max_det=300,
                                       save=False, verbose=False)[0]
                boxes = result.boxes
                return Review(model_sha256=MODEL["best_sha256"], detections=[
                    Detection(class_id=int(i), confidence=float(score))
                    for i, score in zip(boxes.cls.tolist(), boxes.conf.tolist(), strict=True)
                ])
            finally:
                model.predictor = None
        except Exception as exc:
            raise HTTPException(503, unavailable) from exc
        finally:
            image.close()
    finally:
        busy.release()
