"""CPU presence screen of the deployed 39-class model, validation only."""
import sys,json
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from threading import local
import numpy as np
import onnxruntime as ort
from PIL import Image,ImageOps
from dataset import read,WORK,ROOT,checksum,write

def evaluate(model):
    if checksum(model)!='52c74f3885b306368944c3073b5009da550ef2e5e09751c8ccdd55925915cdd8':
        raise ValueError('Wrong model')
    base=WORK/'public-v4'
    if checksum(base/'manifest.json')!=read(ROOT/'v4-report.json')['manifest_sha256']:
        raise ValueError('Wrong dataset')
    rows=[r for r in read(base/'manifest.json') if r['split']=='val']
    state=local()
    def predict(r):
        if not hasattr(state,'net'):
            opt=ort.SessionOptions()
            opt.intra_op_num_threads=1
            state.net=ort.InferenceSession(str(model),opt,providers=['CPUExecutionProvider'])
        net=state.net
        p=base/'images/val'/(r['export_id']+'.jpg')
        if checksum(p)!=r['export_id']:raise ValueError(p)
        with Image.open(p) as src:
            im=ImageOps.exif_transpose(src).convert('RGB')
            s=640/max(im.size)
            w,h=[int(k*s+.5) for k in im.size]
            pad=Image.new('RGB',(640,640),(114,114,114))
            pad.paste(im.resize((w,h),Image.Resampling.BILINEAR),((640-w)//2,(640-h)//2))
        x=np.ascontiguousarray(np.asarray(pad).transpose(2,0,1)[None],dtype=np.float32)/255
        out=net.run(None,{net.get_inputs()[0].name:x})[0]
        if out.shape!=(1,43,8400) or not np.isfinite(out).all():raise ValueError(out.shape)
        scores=out[0,4:]
        return set(b[0] for b in r['boxes']),set(scores.argmax(0)[scores.max(0)>=.25])
    names=read(ROOT/'v5-names.json')
    counts={n:[0,0,0] for n in names}
    with ThreadPoolExecutor(5) as pool:
        for k,(truth,hits) in enumerate(pool.map(predict,rows),1):
            for i in truth|hits:
                counts[names[i]][0 if i in truth&hits else 1 if i in hits else 2]+=1
            if k%50==0:print(k,flush=True)
    write(ROOT/'core20-val.json',dict(images=len(rows),threshold=.25,columns=['TP','FP','FN'],counts=counts))

if __name__=='__main__':evaluate(Path(sys.argv[1]))
