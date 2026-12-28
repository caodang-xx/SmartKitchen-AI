"""Summarize fixed dual_scan output, using one-based scene indices."""
import json, statistics, sys
from dual_scan import TARGETS, review
from produce_eval import NAMES

def summarize(rows):
    if [r['label'] for r in rows] != [v for v in NAMES.values() for _ in range(4)]:
        raise ValueError("Incomplete or reordered run")
    if len({r['path'] for r in rows}) != 48:
        raise ValueError('Duplicate scene')
    for r in rows:
        if set(r['review']) != review(set(r['base']),set(r['extra'])):
            raise ValueError('Unexpected review labels')
    for mode in ('base','extra','combined','fallback'):
        correct = off = negative = 0
        for i,r in enumerate(rows,1):
            names = set(r['base']+r['review']) if mode=='combined' else (set(r['base'] or r['review']) if mode=='fallback' else set(r[mode]))
            correct += r['label'] in names
            if i not in {21,23,30,31,32,43,45}:
                off += bool(names - {r['label']})
            if r['label'] not in TARGETS:
                negative += bool(names)
        print(mode, correct, off, negative)
    print('median ms',*[statistics.median(r['ms'][i] for r in rows) for i in range(2)])
    print('additional review',sum(len(r['review']) for r in rows),
          sum(r['label'] in r['review'] for r in rows))

if __name__=='__main__':
    summarize([json.loads(line) for line in sys.stdin])
