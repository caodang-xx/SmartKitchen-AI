"""Evaluate the public YOLO11m on ten shared Produce96 labels."""
from contextlib import redirect_stdout
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

from compare_scan import MAP, model, pixels, labels as decode, checksum

ROOT = Path(__file__).parent
TARGETS = {'Cà chua', 'Cà rốt', 'Khoai tây', 'Dưa chuột', 'Bầu',
           'Mướp đắng', 'Củ cải', 'Bắp cải', 'Ớt chuông', 'Súp lơ trắng'}


def predictor(weights):
    labels = dict(MAP, Capsicum='Ớt chuông')
    if checksum(weights) == '52c74f3885b306368944c3073b5009da550ef2e5e09751c8ccdd55925915cdd8':
        import onnxruntime as ort
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 2
        session = ort.InferenceSession(str(weights), opts, providers=['CPUExecutionProvider'])
        names = json.loads((ROOT / 'v5-names.json').read_text())
        def infer(x):
            return decode(session.run(None, {session.get_inputs()[0].name: x})[0], names)
    else:
        with redirect_stdout(sys.stderr):
            infer = model(weights, 'fruit', labels)
    return infer


def evaluate(archive, weights):
    infer = predictor(weights)
    rows = json.loads((ROOT / 'produce96.json').read_text())
    results = {name: [0, 0] for name in sorted(TARGETS)}
    with zipfile.ZipFile(archive) as source:
        for row in rows:
            name = row['label']
            if name not in TARGETS:
                continue
            if not row['path'].startswith('Vegetable Images/validation/'):
                raise ValueError(row['path'])
            raw = source.read(row['path'])
            if hashlib.sha256(raw).hexdigest() != row['sha256']:
                raise ValueError(row['path'])
            hits = infer(pixels(io.BytesIO(raw)))
            results[name][0] += int(name in hits)
            results[name][1] += 1
            if results[name][1] == 8:
                print(name, results[name], file=sys.stderr, flush=True)
    if not all(total == 8 for correct, total in results.values()):
        raise ValueError('Unexpected class counts')
    return results


if __name__ == '__main__':
    print(json.dumps(evaluate(sys.argv[1], Path(sys.argv[2])), ensure_ascii=False, indent=2))
