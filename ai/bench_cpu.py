"""Measure one prepared frame, excluding decoding, loading and postprocessing."""
import argparse
import statistics
import time
from pathlib import Path
import numpy as np
import onnxruntime as ort
from dataset import checksum

def run(path):
    expected = {'6e0cde9514cacdf417b9f5e65016ea4c861c78ce9f092d3b2fa57f80bb916a75':30,
                '52c74f3885b306368944c3073b5009da550ef2e5e09751c8ccdd55925915cdd8':39}
    n = expected[checksum(path)]
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 1
    model = ort.InferenceSession(str(path),opts,providers=['CPUExecutionProvider'])
    data = {model.get_inputs()[0].name: np.full((1,3,640,640),114/255,dtype=np.float32)}
    times = []
    for i in range(23):
        start = time.perf_counter()
        output = model.run(None,data)[0]
        elapsed = 1000*(time.perf_counter()-start)
        if output.shape != (1,n+4,8400) or not np.isfinite(output).all():
            raise ValueError('Unexpected output')
        if i>=3:
            times.append(elapsed)
    print(path.name,ort.__version__,round(statistics.median(times),1),round(sorted(times)[18],1))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('models',nargs='+',type=Path)
    for path in parser.parse_args().models:
        run(path)
