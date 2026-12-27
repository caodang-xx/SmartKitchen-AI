"""Compare both checkpoints on the unchanged V4 validation set. No test split."""
import argparse
from pathlib import Path
import yaml
from train_v6 import CLASSES, NAMES, SHA, ROOT, WORK, read, checksum, verify
from dataset import write
from colab_train import VERSION


def delta(old, new):
    if set(old['ap50']) != set(new['ap50']) or not old['ap50']:
        raise ValueError("Các lớp xác thực không khớp")
    return {key: round((new[key]-old[key])*100, 3) for key in ('map50','map50_95')} | {
        'ap50': {k: round((new['ap50'][k]-v)*100, 3) for k,v in old['ap50'].items()}}


def compare(project):
    import torch
    import ultralytics
    if not torch.cuda.is_available() or ultralytics.__version__ != VERSION:
        raise RuntimeError("Kiểm tra GPU và phiên bản Ultralytics")
    folder = project/'v6-pilot-41-e8'
    info = read(folder/'summary.json')
    if info['plan']['manifest'] != checksum(ROOT/'v6-pilot.json') or info['plan']['initial_sha256'] != SHA:
        raise ValueError("Sai cấu hình V6")
    base = WORK/'public-v4'
    verify(base, read(ROOT/'v4-report.json')['manifest_sha256'], NAMES)
    report = {}
    for key, path, classes, sha in [
        ('v5a',project/'v5a-yolo26s-e8-b8/best.pt',NAMES,SHA),
        ('v6',folder/'best.pt',CLASSES,info['best_sha256'])]:
        if checksum(path) != sha:
            raise ValueError(key)
        model = ultralytics.YOLO(str(path))
        if list(model.names.values()) != classes:
            raise ValueError("Sai bảng lớp")
        cfg = WORK/f'common-{key}.yaml'
        cfg.write_text(yaml.safe_dump(dict(path=str(base), train='images/train',
                                           val='images/val', names=classes), allow_unicode=True))
        result = model.val(data=str(cfg), split='val', device=0, imgsz=640, batch=8,
                           plots=False, project=str(WORK), name='compare-'+key)
        ap = {NAMES[int(i)]:float(v) for i,v in zip(result.box.ap_class_index,result.box.ap50,strict=True)}
        report[key] = dict(sha256=sha, map50=float(result.box.map50),
                           map50_95=float(result.box.map), ap50=ap)
    report['delta_points'] = delta(report['v5a'],report['v6'])
    write(folder/'common-val.json', report)
    print(report['delta_points'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('project',type=Path)
    compare(parser.parse_args().project)
