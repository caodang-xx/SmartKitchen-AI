"""CPU-only FoodSeg103 screen. Run from the directory containing food.pt and input photos."""
import hashlib, json, sys
from pathlib import Path
import torch
from ultralytics.nn import modules
from ultralytics.nn.tasks import SegmentationModel
from ultralytics.utils import IterableSimpleNamespace, loss
from ultralytics.utils.tal import TaskAlignedAssigner
from compare_scan import pixels

def load():
    with open('food.pt','rb') as stream:
        if hashlib.file_digest(stream,'sha256').hexdigest()!='935e62e997102ca0551455025a1a8c6784fecd7573813ee95cf47c6aba7d0229':
            raise ValueError('Unexpected model')
    allowed=[SegmentationModel,IterableSimpleNamespace,TaskAlignedAssigner]
    for mod,keys in [(modules,'Bottleneck SPPF C2PSA Concat DWConv PSABlock Proto C3k2 Conv DFL Segment C3k Attention'),(torch.nn,'Upsample BatchNorm2d MaxPool2d SiLU Identity Sequential ConvTranspose2d Conv2d BCEWithLogitsLoss ModuleList'),(loss,'BboxLoss BCEDiceLoss v8SegmentationLoss DFLoss MultiChannelDiceLoss')]:
        allowed.extend(getattr(mod,k,None) or getattr(modules.block,k) for k in keys.split())
    with torch.serialization.safe_globals(allowed):
        ck=torch.load('food.pt',weights_only=True,map_location='cpu')
    net=ck.get('ema') or ck['model']
    print(net.names,net.model[-1].nc,{k:ck.get('train_args',{}).get(k) for k in ['single_cls','data','imgsz']},file=sys.stderr)
    return net.float().eval().fuse(verbose=False)

@torch.inference_mode()
def run():
    torch.set_num_threads(3)
    net=load()
    for file in sys.argv[1:]:
        out=net(torch.from_numpy(pixels(file)))[0]
        if isinstance(out,tuple):out=out[0]
        scores,ids=out[0,4:4+len(net.names)].max(0)
        hits=sorted({net.names[int(i)] for i in ids[scores>=.25]})
        print(json.dumps([Path(file).name,hashlib.sha256(Path(file).read_bytes()).hexdigest(),hits]),flush=True)

if __name__=='__main__':
    run()
