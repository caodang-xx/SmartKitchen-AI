"""Export trusted v3 via KITCHEN_WEIGHTS or pass the verified v5A checkpoint as argument two."""
import sys
from pathlib import Path

import numpy as np
import onnx
from onnx import numpy_helper, helper, TensorProto

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))



def export(destination, v5=None):
    if v5:
        from build_v4 import NAMES
        from dataset import checksum
        if checksum(Path(v5)) != "4adcc0e659d0936e5d16c4b1a5cd4a87bb2e927184aca12ce27134646cb73de4":
            raise ValueError("Sai trọng số V5A")
        from ultralytics import YOLO
        detector = YOLO(str(v5), task="detect")
        if detector.names != dict(enumerate(NAMES)):
            raise ValueError("Sai bảng lớp V5A")
    else:
        from app.photos import load_model
        detector = load_model()
    raw = detector.export(format="onnx", imgsz=640, simplify=False,
                              end2end=False, opset=17, device="cpu", batch=1)
    model = onnx.load(raw)
    # Store large kernels in half precision. WASM computes with float32.
    casts = []
    for tensor in model.graph.initializer:
        if tensor.data_type != TensorProto.FLOAT or len(tensor.dims) < 2:
            continue
        data = numpy_helper.to_array(tensor)
        if data.size < 256 or np.max(np.abs(data)) > 65504:
            continue
        name = tensor.name
        tensor.CopyFrom(numpy_helper.from_array(data.astype(np.float16), name + "_half"))
        casts.append(helper.make_node("Cast", [tensor.name], [name], to=TensorProto.FLOAT))
    for cast in reversed(casts):
        model.graph.node.insert(0, cast)
    del model.metadata_props[:]
    onnx.checker.check_model(model)
    onnx.save(model, destination)


if __name__ == "__main__":
    export(*sys.argv[1:])
