"""Review-only additions on fresh validation images. Run from ai/."""
import io, json, sys, zipfile, hashlib, time
from pathlib import Path
from produce_pretrained import predictor, pixels, TARGETS, ROOT
from produce_eval import NAMES, SHA

SPECIAL = {'Bầu','Củ cải','Mướp đắng','Khoai tây'}

def review(base, second):
    return (second & SPECIAL) - base

def run(path, primary, extra):
    with open(path,'rb') as stream:
        digest = hashlib.file_digest(stream,'sha256').hexdigest()
    if digest != SHA:
        raise ValueError('Archive changed')
    excluded = {r['sha256'] for r in json.loads((ROOT/'produce96.json').read_text())}
    models = [predictor(primary), predictor(extra)]
    with zipfile.ZipFile(path) as z:
        for folder,label in NAMES.items():
            count = 0
            for key in sorted(z.namelist(),key=lambda x:hashlib.sha256(x.encode()).digest()):
                if not key.startswith(f'Vegetable Images/validation/{folder}/'):
                    continue
                raw = z.read(key)
                digest = hashlib.sha256(raw).hexdigest()
                if digest in excluded:
                    continue
                excluded.add(digest)
                x = pixels(io.BytesIO(raw))
                hits,ms = [],[]
                for infer in models:
                    start = time.perf_counter()
                    hits.append(infer(x) & TARGETS)
                    ms.append(round((time.perf_counter()-start)*1000))
                a,b = hits
                print(json.dumps(dict(path=key,label=label,base=sorted(a),extra=sorted(b),
                    review=sorted(review(a,b)),ms=ms),ensure_ascii=False),flush=True)
                count += 1
                if count == 4:
                    break
            if count != 4:
                raise ValueError(folder)

if __name__=='__main__':
    run(*map(Path,sys.argv[1:]))
