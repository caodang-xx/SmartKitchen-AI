"""Build a validation-only presence benchmark from the pinned Kaggle archive."""
import hashlib,io,json,sys,zipfile
from pathlib import Path
from PIL import Image,ImageOps
import numpy as np

NAMES=dict(Radish='Củ cải',Bottle_Gourd='Bầu',Bitter_Gourd='Mướp đắng',Broccoli='Bông cải xanh',Carrot='Cà rốt',Cucumber='Dưa chuột',Cabbage='Bắp cải',Cauliflower='Súp lơ trắng',Potato='Khoai tây',Tomato='Cà chua',Capsicum='Ớt chuông',Pumpkin='Bí đỏ')
SHA='908af6cf7c649ad892c14dc6f46250f62be3c5854bec7112816d63156218c796'
def signature(im):
    a=np.asarray(im.convert('L').resize((9,8)))
    return int.from_bytes(np.packbits(a[:,1:]>a[:,:-1]).tobytes(),'big')

def build(path):
    with open(path,'rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest()!=SHA: raise ValueError('Archive changed')
    chosen=[]
    with zipfile.ZipFile(path) as z:
        seen=set()
        for folder,name in NAMES.items():
            keys=sorted(z.namelist())
            train=[k for k in keys if k.startswith('Vegetable Images/train/'+folder+'/')]
            sigs=[]
            for k in train:
                data=z.read(k)
                seen.add(hashlib.sha256(data).hexdigest())
                sigs.append(signature(Image.open(io.BytesIO(data))))
            pool=[]
            for k in keys:
                if not k.startswith('Vegetable Images/validation/'+folder+'/'): continue
                data=z.read(k)
                digest=hashlib.sha256(data).hexdigest()
                if digest in seen:continue
                im=Image.open(io.BytesIO(data))
                s=signature(im)
                gap=min((s^t).bit_count() for t in sigs)
                if gap>=7:pool.append((gap,k,s,digest))
            for i in range(12):
                gap,k,s,digest=max(pool)
                if gap<7:raise ValueError(folder)
                chosen.append(dict(path=k,label=name,sha256=digest))
                seen.add(digest)
                pool=[(min(d,(s^t).bit_count()),p,t,h) for d,p,t,h in pool if h!=digest]
    return chosen

if __name__=='__main__':
    out=build(sys.argv[1])
    print(json.dumps(out,ensure_ascii=False,indent=2))
