"""Build two non-destructive 20-class training views."""
from collections import Counter
import numpy as np
from scipy.optimize import Bounds,LinearConstraint,milp
import yaml
from dataset import read,write,WORK,ROOT,checksum
from precision_core import export

def policy(strict=False):
    stats=read(ROOT/"core20-val.json")["counts"]
    report=read(ROOT/'v4-report.json')
    names,audit=[],[]
    for i,n in enumerate(read(ROOT/'v5-names.json')):
        train,val=[report[k]['per_class'][n]['images'] for k in ('train','val')]
        keep=train>=200 and val>=20
        tp,fp,fn=stats[n]
        if strict:keep=keep and tp+fp>=30 and tp*100>=85*(tp+fp)
        audit.append(dict(name=n,old_id=i,new_id=len(names) if keep else None,train=train,val=val))
        if keep:names.append(n)
    if len(names)!=(13 if strict else 20):raise ValueError('Review new data before exporting')
    return dict(names=names,audit=audit,source_sha256=report['manifest_sha256'])

def balance(rows,n,goal):
    # Solve on distinct combinations, preserving every selected box in a scene.
    pools={}
    for row in rows:
        if row['split']=='train':
            key=tuple(sorted({b[0] for b in row['boxes']}))
            pools.setdefault(key,[]).append(row)
    keys=sorted(pools)
    mat=np.array([[i in key for key in keys] for i in range(n)],dtype=float)
    # Minimize total excess with a stronger penalty on the largest class.
    constraints=[LinearConstraint(np.c_[mat,np.zeros(n)],goal,np.inf),
                 LinearConstraint(np.c_[mat,-np.ones(n)],-np.inf,0)]
    result=milp(np.r_[mat.sum(0),n*2],integrality=1,
                bounds=Bounds(0,[len(pools[k]) for k in keys]+[len(rows)]),
                constraints=constraints,options={'time_limit':60})
    if result.x is None:raise ValueError(result.message)
    used=Counter()
    chosen=[]
    counts=Counter()
    for key,num in sorted(zip(keys,np.rint(result.x[:-1]).astype(int)),key=lambda pair:len(pools[pair[0]])):
        pool=pools[key]
        for _ in range(num):
            r=min(pool,key=lambda a:(used[a['group']],a['export_id']))
            pool.remove(r)
            chosen.append(r['export_id'])
            used[r['group']]+=1
            counts.update(key)
    if min(counts[i] for i in range(n))<goal or len(set(chosen))!=len(chosen):
        raise ValueError('Invalid subset')
    # Retain additional independent groups, limiting the frequency ratio to 2:1.
    seen=set(chosen)
    covered={i:set() for i in range(n)}
    for r in rows:
        if r['export_id'] in seen:
            for b in r['boxes']:covered[b[0]].add(r['group'])
    for r in sorted(rows,key=lambda r:r['export_id']):
        if r['split']!='train' or r['export_id'] in seen:continue
        classes={b[0] for b in r['boxes']}
        if all(counts[i]<2*goal for i in classes) and any(
                len(covered[i])<100 and r['group'] not in covered[i] for i in classes):
            for i in classes:covered[i].add(r['group'])
            counts.update(classes)
            chosen.append(r['export_id'])
    return sorted(chosen)

def build(strict=False):
    tag='core13' if strict else 'core20'
    folder=WORK/tag
    p=policy(strict)
    export(WORK/'public-v4',folder,p)
    rows=read(folder/'manifest.json')
    chosen=balance(rows,len(p['names']),219)
    path=folder/'balanced.txt'
    path.write_text(''.join(f'./images/train/{key}.jpg\n' for key in chosen),encoding='utf8',newline='\n')
    cfg=yaml.safe_load((folder/'data.yaml').read_text())
    cfg['train']='balanced.txt'
    (folder/'balanced.yaml').write_text(yaml.safe_dump(cfg,allow_unicode=True),encoding='utf8')
    summary=read(folder/'summary.json')
    chosen=set(chosen)
    summary['balanced']=dict(images=len(chosen),sha256=checksum(path))
    for i,n in enumerate(p['names']):
        subset=[r for r in rows if r['export_id'] in chosen and any(b[0]==i for b in r['boxes'])]
        summary['per_class'][n].update(balanced=len(subset),groups=len({r['group'] for r in subset}))
    write(ROOT/(tag+'-summary.json'),summary)
    print(summary)

if __name__=='__main__':
    build()
    build(True)
