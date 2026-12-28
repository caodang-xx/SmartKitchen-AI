"""Compare image-level ingredient suggestions on original validation images only."""
import argparse
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps
from dataset import ROOT, WORK, checksum, read

FRUIT = "499ccee2169731363de26146d9989942c27f3849f64509e0b5190cbd1c679c19"
WEB = "6e0cde9514cacdf417b9f5e65016ea4c861c78ce9f092d3b2fa57f80bb916a75"
MAP = dict(Tomato="Cà chua", Carrot="Cà rốt", Potato="Khoai tây", Onion="Hành tây",
           Cucumber="Dưa chuột", Cabbage="Bắp cải", EggPlant="Cà tím", Ginger="Gừng",
           Cauliflower="Súp lơ trắng", Radish="Củ cải", Bitter_Gourd="Mướp đắng",
           Bottle_Gourd="Bầu", Pineapple="Dứa")
V3 = read(ROOT/"v3-validation.json")["names_by_id"]
COMMON = sorted(set(V3) & set(MAP.values()))


def pixels(path):
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        scale = 640 / max(im.size)
        w, h = [int(x * scale + .5) for x in im.size]
        canvas = Image.new("RGB", (640, 640), (114, 114, 114))
        canvas.paste(im.resize((w, h), Image.Resampling.BILINEAR), ((640-w)//2, (640-h)//2))
        return np.ascontiguousarray(np.asarray(canvas).transpose(2, 0, 1)[None], dtype=np.float32)/255


def labels(out, names):
    if out.shape != (1, 4+len(names), 8400) or not np.isfinite(out).all():
        raise ValueError("Unexpected predictions")
    scores = out[0, 4:]
    top = scores.argmax(axis=0)
    return {names[i] for i in top[scores.max(axis=0) >= .25] if names[i]}


def model(path, kind, mapping=MAP, export_path=None):
    if checksum(path) != (WEB if kind == "web" else FRUIT):
        raise ValueError("Unexpected model digest")
    if kind == "web":
        import onnxruntime as ort
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 3
        session = ort.InferenceSession(str(path), opts, providers=["CPUExecutionProvider"])
        return lambda x: labels(session.run(None, {session.get_inputs()[0].name:x})[0], V3)
    import torch
    from ultralytics.nn.tasks import DetectionModel
    from ultralytics.nn import modules
    torch.set_num_threads(3)
    allowed = [getattr(modules, name, None) or getattr(modules.block, name) for name in
               "Detect Concat DFL C3k Attention Conv PSABlock C3k2 Bottleneck SPPF C2PSA DWConv".split()]
    allowed += [getattr(torch.nn, name) for name in
                "MaxPool2d Identity Sequential Upsample Conv2d BatchNorm2d ModuleList SiLU".split()]
    with torch.serialization.safe_globals([DetectionModel, *allowed]):
        imported = torch.load(path, weights_only=True, map_location="cpu")["model"]
    names = [mapping.get(imported.names[i]) for i in range(35)]
    if set(names)-{None} != set(mapping.values()):
        raise ValueError("Unexpected labels")
    net = DetectionModel("yolo11m.yaml", nc=35, verbose=False)
    net.load_state_dict(imported.state_dict(), strict=True)
    net.eval().fuse(verbose=False)
    if export_path is not None:
        torch.onnx.export(net, torch.zeros(1,3,640,640), str(export_path), opset_version=17, dynamo=False, input_names=["images"])
        return imported.names

    @torch.inference_mode()
    def infer(x):
        return labels(net(torch.from_numpy(x))[0].numpy(), names)
    return infer


def metrics(tp, fp, fn):
    return dict(tp=tp, fp=fp, fn=fn, precision=round(tp/max(1,tp+fp),4),
                recall=round(tp/max(1,tp+fn),4), f1=round(2*tp/max(1,2*tp+fp+fn),4))


def evaluate(kind, path):
    base = WORK/"public-v2"
    manifest = base/"manifest.json"
    if checksum(manifest) != read(ROOT/"expanded-report.json")["manifest_sha256"]:
        raise ValueError("Validation manifest mismatch")
    rows = [r for r in read(manifest) if r["split"] == "val"]
    if len(rows)!=684:
        raise ValueError("Wrong validation size")
    predict = model(path, kind)
    counts = {n:[0,0,0] for n in COMMON}
    for i,row in enumerate(rows,1):
        file = base/"images"/"val"/(row["export_id"]+".jpg")
        if checksum(file) != row["export_id"]:
            raise ValueError("Image changed")
        truth = {V3[b[0]] for b in row["boxes"]}
        found = predict(pixels(file))
        for n, stats in counts.items():
            if n in found:
                stats[int(n not in truth)] += 1
            elif n in truth:
                stats[2] += 1
        if i%100==0:
            print(i,flush=True)
    return dict(model=kind, sha256=checksum(path), manifest=checksum(manifest), images=len(rows),
                threshold=.25, micro=metrics(*map(sum,zip(*counts.values()))),
                classes={n:metrics(*x) for n,x in counts.items()})


if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("kind", choices=["web","fruit"])
    p.add_argument("path",type=Path)
    a=p.parse_args()
    report=evaluate(a.kind,a.path)
    print(report["micro"])
    (WORK/f"scan-{a.kind}.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
