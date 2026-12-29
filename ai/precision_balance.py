"""Create a reproducible, optional balanced training view, never change validation."""
from collections import Counter
from dataset import WORK, read, write, checksum
import yaml

def choose(rows, names):
    train = [row for row in rows if row['split']=='train']
    ids = {r['export_id']:set(b[0] for b in r['boxes']) for r in train}
    total = Counter(i for classes in ids.values() for i in classes)
    goal = min(total[i] for i in range(len(names)))
    if not goal:
        raise ValueError('Missing class')
    used, groups, chosen = Counter(),Counter(),set()
    for i in sorted(total,key=total.get):
        pool=[r for r in train if i in ids[r['export_id']]]
        while used[i]<goal:
            valid=[r for r in pool if r['export_id'] not in chosen and
                   all(used[j]<goal for j in ids[r['export_id']])]
            if not valid:
                raise ValueError('No exact subset found')
            r=min(valid,key=lambda x:(groups[x['group']], x['export_id']))
            key=r['export_id']
            chosen.add(key)
            used.update(ids[key])
            groups[r['group']]+=1
    return sorted(chosen),{name:used[i] for i,name in enumerate(names)}

def build(folder):
    config=yaml.safe_load((folder/'data.yaml').read_text(encoding='utf8'))
    rows=read(folder/'manifest.json')
    chosen,counts=choose(rows,config['names'])
    path=folder/'balanced.txt'
    path.write_text(''.join(f'./images/train/{key}.jpg\n' for key in chosen),encoding='utf8',newline='\n')
    config['train']='balanced.txt'
    (folder/'balanced.yaml').write_text(yaml.safe_dump(config,allow_unicode=True),encoding='utf8')
    summary=read(folder/'summary.json')
    summary['balanced']=dict(images=len(chosen),per_class=counts,sha256=checksum(path))
    write(folder/'summary.json',summary)
    print(summary)

if __name__=='__main__':
    build(WORK/'precision-core')
