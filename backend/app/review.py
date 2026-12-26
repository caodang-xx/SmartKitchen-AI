"""Turn detector output into editable suggestions without writing inventory."""
import json
from collections import defaultdict
from pathlib import Path

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field

AI = Path(__file__).resolve().parents[2] / "ai"
MODEL = json.loads((AI / "v3-validation.json").read_text(encoding="utf8"))
NAMES = MODEL["names_by_id"]
SUPPORT = json.loads((AI / "v3-report.json").read_text(encoding="utf8"))["val"]["per_class"]


class Detection(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    class_id: int = Field(ge=0, lt=len(NAMES))
    confidence: float = Field(ge=0, le=1, allow_inf_nan=False)


class Review(BaseModel):
    model_config = ConfigDict(extra="forbid")
    model_sha256: str = Field(pattern="^[0-9a-f]{64}$")
    detections: list[Detection] = Field(max_length=300)


def suggestions(data, recipes):
    if data.model_sha256 != MODEL["best_sha256"]:
        raise HTTPException(409, "Chưa có bảng nhãn cho phiên bản mô hình này.")
    scores = defaultdict(list)
    for detection in data.detections:
        scores[detection.class_id].append(detection.confidence)
    known = {n for dish in recipes for n in dish["items"]}
    rows = []
    for index in sorted(scores):
        name = NAMES[index]
        rows.append(dict(name=name, class_id=index, boxes=len(scores[index]),
                         top_confidence=max(scores[index]), amount=None,
                         unit_hint=("quả" if name == "Trứng" else "g") if name in known else None,
                         validation_images=SUPPORT[name]["images"],
                         validation_ap50_percent=MODEL["ap50_percent_by_id"][index]))
    return dict(needs_confirmation=True, suggestions=rows)
