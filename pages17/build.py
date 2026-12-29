"""Prepare a portable, verified static SmartKitchen release for GitHub Pages."""
from pathlib import Path
import hashlib, re, sys
from urllib.request import urlopen
import concurrent.futures

URL='https://smartkitchen-ai-kaodang.kao-dang-7986.chatgpt.site/'
out=Path('pages-dist')
source=Path(sys.argv[1]) if len(sys.argv)>1 else None

def build(entry):
    expected,name=entry.split()
    if source:
        data=(source/name).read_bytes()
    else:
        with urlopen(URL+name,timeout=120) as response:
            data=response.read(32*1024*1024)
    if hashlib.sha256(data).hexdigest()!=expected:
        raise ValueError(f'Content changed: {name}')
    if name.endswith('.css'):
        data=data.replace(b'url(/assets/',b'url(./assets/')
    if name=='index.html':
        data=data.replace(b'="/',b'="./')
    if name=='assets/index-final17.js':
        text=data.decode()
        text=re.sub(r"""(["'])/((?:kitchen16|sounds17|expiry14|combined-v2|scan-policy)\.mjs)""",r"\1../\2",text)
        text=text.replace('"/scan-multi.js"','"../scan-multi.js"')
        text=text.replace('href:"/"','href:"./"')
        for part in ['worker-multi.js','food/','?demo=1','SmartKitchen-offline.html']:
            text=text.replace('"/'+part,'"./'+part)
        data=text.encode()
    if name in ['scan-multi.js','core13.js']:
        data=data.replace(b"'/ai/",b"'./ai/")
    target=out/name
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_bytes(data)

if __name__=='__main__':
    out.mkdir(exist_ok=False)
    files=Path(__file__).with_name('assets.sha256').read_text().splitlines()
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(build,files))
    (out/'.nojekyll').touch()
    print(len(files),'files verified and packaged')
