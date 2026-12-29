"""Select classes from V5A validation, export a separate train/val YOLO dataset."""
import argparse
import shutil
import tempfile
from collections import Counter
from pathlib import Path
import yaml
from dataset import ROOT, WORK, checksum, read, write, yolo

def decide(count, stats):
    reasons = []
    if count < 200:
        reasons.append('train<200')
    if stats is None:
        return reasons + ['unmeasured']
    tp, fp, fn = stats
    if tp+fn < 30:
        reasons.append('val<30')
    if tp+fp < 30:
        reasons.append('predictions<30')
    if tp*100 < 85*(tp+fp):
        reasons.append('precision<85%')
    if tp*100 < 40*(tp+fn):
        reasons.append('recall<40%')
    return reasons

def select():
    source = read(ROOT/'v4-report.json')
    ev = read(ROOT/'evaluation/browser51.json')
    if (ev['split'],ev['threshold'],ev['columns']) != ('public-v2/val',.25,['TP','FP','FN']):
        raise ValueError('Unexpected evaluation')
    selected, audit = [], []
    for old_id,name in enumerate(read(ROOT/'v5-names.json')):
        n = source['train']['per_class'][name]['images']
        stats = ev['models']['v5a'].get(name)
        reasons = decide(n,stats)
        audit.append(dict(name=name,old_id=old_id,new_id=None if reasons else len(selected),
                          train=n,tp_fp_fn=stats,excluded_by=reasons))
        if not reasons:
            selected.append(name)
    return dict(names=selected,audit=audit,source_sha256=source['manifest_sha256'])

def export(source, target, policy):
    if target.exists():
        raise FileExistsError(target)
    manifest = source/'manifest.json'
    if checksum(manifest) != policy['source_sha256']:
        raise ValueError('Source manifest mismatch')
    names = policy['names']
    mapping = {r['old_id']:r['new_id'] for r in policy['audit'] if r['new_id'] is not None}
    rows, counts, groups, seen = [], Counter(), {}, set()
    target.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        out = Path(tmp)/'filtered'
        for split in ['train','val']:
            for kind in ['images','labels']:
                (out/kind/split).mkdir(parents=True)
        for row in read(manifest):
            split = row['split']
            if split=='test':
                continue
            uid,group = row['export_id'],row['group']
            if split not in ('train','val') or groups.setdefault(group,split)!=split or uid in seen:
                raise ValueError('Duplicate or overlapping split')
            seen.add(uid)
            boxes = [[mapping[i],*coords] for i,*coords in row['boxes'] if i in mapping]
            if not boxes and split=='train':
                continue
            rel = Path('images')/split/(uid+'.jpg')
            if checksum(source/rel)!=uid:
                raise ValueError(uid)
            shutil.copyfile(source/rel,out/rel)
            labels = ''.join(yolo(box,names)+'\n' for box in boxes)
            (out/'labels'/split/(uid+'.txt')).write_text(labels,encoding='utf8')
            rows.append(dict(export_id=uid,group=group,split=split,boxes=boxes))
            counts.update((split,b) for b in {box[0] for box in boxes})
        for r in policy['audit']:
            if r['new_id'] is not None and counts['train',r['new_id']]!=r['train']:
                raise ValueError('Unexpected class count')
        write(out/'manifest.json',rows)
        write(out/'policy.json',policy)
        config = dict(path=str(target.resolve()),train='images/train',val='images/val',names=names)
        (out/'data.yaml').write_text(yaml.safe_dump(config,allow_unicode=True),encoding='utf8')
        summary = dict(manifest_sha256=checksum(out/'manifest.json'),
                       images=dict(Counter(r['split'] for r in rows)),
                       val_background=sum(not r['boxes'] for r in rows),
                       per_class={n:{s:counts[s,i] for s in ('train','val')} for i,n in enumerate(names)})
        write(out/'summary.json',summary)
        out.rename(target)
        return summary

if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--export',action='store_true')
    args = parser.parse_args()
    policy = select()
    write(ROOT/'precision-core.json',policy)
    print(policy['names'])
    if args.export:
        print(export(WORK/'public-v4',WORK/'precision-core',policy))
