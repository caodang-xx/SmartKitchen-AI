"""CPU label-presence check using the frontend postprocessor. Requires Node 24."""
import hashlib, io, json, subprocess, sys, zipfile
from collections import Counter
from pathlib import Path
import onnxruntime as ort
from compare_scan import pixels, V3, WEB

ROOT=Path(__file__).resolve().parent
records=json.loads((ROOT/'produce96.json').read_text())
assert len({x['sha256'] for x in records})==96 and set(Counter(x['label'] for x in records).values())=={8}
js="""import {boxes} from './public/boxes51.js'
import {splitScan} from './src/scanReview.ts'
import {readFileSync} from 'node:fs'
const n=Number(process.argv[1]),size=(4+n)*8400*4
const buf=readFileSync(0)
if(buf.length%size)throw Error('truncated')
for(let offset=0;offset<buf.length;offset+=size){
 const raw=new Float32Array(buf.buffer,buf.byteOffset+offset,size/4)
 const hits=boxes(raw,[1,n+4,8400],n,640,640,.15)
 const result=splitScan(hits.map(h=>({name:h.id,top_confidence:h.score})))
 console.log(JSON.stringify([result.primary,result.review].map(xs=>xs.map(x=>x.name))))
}"""
def evaluate(z,model,names,sha):
    assert hashlib.sha256(model.read_bytes()).hexdigest()==sha
    opt=ort.SessionOptions()
    opt.intra_op_num_threads=2
    net=ort.InferenceSession(str(model),opt,providers=['CPUExecutionProvider'])
    counts={}
    for i in range(0,96,8):
        block=records[i:i+8]
        label=block[0]['label']
        assert all(x['label']==label for x in block)
        if label not in names:continue
        raw=[]
        for row in block:
            assert row['path'].startswith('Vegetable Images/validation/')
            data=z.read(row['path'])
            assert hashlib.sha256(data).hexdigest()==row['sha256']
            pic=io.BytesIO(data)
            from PIL import Image
            assert Image.open(pic).size[0]==Image.open(pic).size[1]
            pic.seek(0)
            out=net.run(None,{net.get_inputs()[0].name:pixels(pic)})[0]
            assert out.shape==(1,len(names)+4,8400)
            raw.append(out.tobytes())
        lines=subprocess.check_output(['node','--input-type=module','-e',js,str(len(names))],input=b''.join(raw),cwd=ROOT.parent/'frontend').splitlines()
        assert len(lines)==8
        pairs=list(map(json.loads,lines))
        k=names.index(label)
        counts[label]=[sum(k in a for a,b in pairs),sum(k in b for a,b in pairs),sum(len(b) for a,b in pairs)]
        print(label,counts[label],file=sys.stderr,flush=True)
    return counts

if __name__=='__main__':
    with zipfile.ZipFile(sys.argv[1]) as archive:
        outputs={}
        for key,names,sha in [('v5a',json.loads((ROOT/'v5-names.json').read_text()),'52c74f3885b306368944c3073b5009da550ef2e5e09751c8ccdd55925915cdd8'),('v3',V3,WEB)]:
            outputs[key]=evaluate(archive,Path(sys.argv[2])/f'ingredient-{key}.onnx',names,sha)
        print(json.dumps(outputs,ensure_ascii=False,indent=2))
