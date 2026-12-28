"""Inspect top class per anchor on RGB images. Only validation inputs."""
import ast,hashlib,sys,json
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image,ImageOps

def run(paths):
    model=Path('f.onnx')
    if hashlib.sha256(model.read_bytes()).hexdigest()!='d81ba2e44c45cead8c20581f2185928fa1a33fbf0e8643fbce4bdf476df201c5':
        raise ValueError('Unexpected ONNX digest')
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=3
    net=ort.InferenceSession(str(model),opts,providers=['CPUExecutionProvider'])
    labels=ast.literal_eval(net.get_modelmeta().custom_metadata_map['names'])
    if len(labels)!=104: raise ValueError('Label mismatch')
    for path in paths:
        with Image.open(path) as image:
            im=ImageOps.pad(ImageOps.exif_transpose(image).convert('RGB'),(768,768),method=Image.Resampling.BILINEAR,color=(114,114,114))
        x=np.asarray(im,dtype=np.float32).transpose(2,0,1)[None]/255
        out=net.run(None,{net.get_inputs()[0].name:x})[0]
        if out.shape!=(1,140,12096): raise ValueError(out.shape)
        scores=out[0,4:108]
        ids=scores.argmax(axis=0)
        hits={labels[i]:round(float(scores[i,ids==i].max()),4) for i in sorted(set(ids[scores.max(axis=0)>=.25])) if i}
        print(json.dumps([path.name,hashlib.sha256(path.read_bytes()).hexdigest(),hits]),flush=True)

if __name__=='__main__':
    run(map(Path,sys.argv[1:]))
