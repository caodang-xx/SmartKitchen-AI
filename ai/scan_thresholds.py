"""Explore one global threshold by held-out capture group, no change to the live site."""
import argparse
import hashlib
import json
from collections import Counter
from pathlib import Path

import numpy as np
from compare_scan import WEB, V3, WORK, ROOT, checksum, metrics, pixels, read

GRID = [.10,.15,.20,.25,.30,.35,.40,.45,.50,.55,.60,.65,.70]


def fold(group):
    return int(hashlib.sha256(group.encode()).hexdigest(),16)%5


def counts(predicted, true):
    return np.array([(predicted & true).sum(), (predicted & ~true).sum(), (~predicted & true).sum()])


def assess(scores, truth, groups):
    totals = np.zeros(3, dtype=int)
    selected = []
    for k in sorted(set(groups)):
        valid=groups==k
        train=~valid
        if not train.any():
            raise ValueError("Need more independent groups")
        def rank(t):
            tp,fp,fn=counts(scores[train]>=t,truth[train])
            # F0.5 weights precision more strongly, since false suggestions require correction.
            return (5*tp/max(1,5*tp+4*fp+fn),-abs(t-.25))
        threshold=max(GRID,key=rank)
        selected.append(dict(fold=int(k),images=int(valid.sum()),threshold=threshold))
        totals+=counts(scores[valid]>=threshold,truth[valid])
    return dict(folds=selected,baseline=metrics(*map(int,counts(scores>=.25,truth))),
                held_out=metrics(*map(int,totals)))


def main(path):
    import onnxruntime as ort
    base=WORK/"public-v2"
    manifest=base/"manifest.json"
    if checksum(path)!=WEB or checksum(manifest)!=read(ROOT/"expanded-report.json")["manifest_sha256"]:
        raise ValueError("Wrong model or data")
    recipes=read(ROOT.parent/"frontend/src/dishes.json")
    wanted={i for dish in recipes for i in dish["items"]}
    cols=[i for i,n in enumerate(V3) if n in wanted]
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=2
    model=ort.InferenceSession(str(path),opts,providers=["CPUExecutionProvider"])
    rows=[r for r in read(manifest) if r["split"]=="val"]
    scores,truth,groups=[],[],[]
    for i,r in enumerate(rows):
        photo=base/"images"/"val"/(r["export_id"]+".jpg")
        if checksum(photo)!=r["export_id"]:
            raise ValueError("Photo changed")
        out=model.run(None,{model.get_inputs()[0].name:pixels(photo)})[0][0,4:]
        if out.shape!=(len(V3),8400) or not np.isfinite(out).all():
            raise ValueError("Wrong output")
        best=np.zeros(len(V3))
        np.maximum.at(best,out.argmax(axis=0),out.max(axis=0))
        scores.append(best[cols])
        actual={b[0] for b in r["boxes"]}
        truth.append([idx in actual for idx in cols])
        groups.append(fold(r["group"]))
        if (i+1)%100==0:
            print(i+1,flush=True)
    report=assess(np.asarray(scores),np.asarray(truth),np.asarray(groups))
    report.update(classes=[V3[i] for i in cols], images=len(rows),sha256=WEB,manifest=checksum(manifest))
    (WORK/"thresholds.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    print(report)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("path",type=Path)
    main(parser.parse_args().path)
