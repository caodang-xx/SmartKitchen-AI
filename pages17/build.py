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
    if name=='index.html':
        data=b'<!doctype html>\n<html lang="vi">\n<head>\n  <meta charset="UTF-8"/>\n  <meta name="viewport" content="width=device-width,initial-scale=1"/>\n  <title>SmartKitchen \xc2\xb7 B\xe1\xba\xbfp nh\xc3\xa0</title>\n  <link rel="license" href="/ai/SOURCES.txt"/>\n  <script type="module" crossorigin src="/assets/index-final17.js"></script>\n  <link rel="stylesheet" crossorigin href="/assets/index-B_fjlEML.css">\n<link rel="stylesheet" href="/scan-plan.css"><link rel="stylesheet" href="/expiry14.css"><link rel="stylesheet" href="/kitchen15.css"><link rel="stylesheet" href="/table17.css"></head>\n<body><div id="root"></div></body>\n</html>'
    elif source:
        data=(source/name).read_bytes()
    else:
        with urlopen(URL+name,timeout=120) as response:
            data=response.read(32*1024*1024)
    if hashlib.sha256(data).hexdigest()!=expected:
        raise ValueError(f'Content changed: {name}, {len(data)} bytes, {response.headers.get("Content-Type") if not source else "local"}')
    if name.endswith('.css'):
        data=data.replace(b'url(/assets/',b'url(./assets/')
    if name=='index.html':
        data=data.replace(b'="/',b'="./')
    if name=='assets/index-final17.js':
        text=data.decode().replace('u.jsx("a",{href:"/SmartKitchen-offline.html",download:!0,children:"Tải bản ngoại tuyến · nhập tay"}),','')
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
    files=[entry for entry in files if not entry.endswith("SmartKitchen-offline.html")]
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(build,files))
    (out/'.nojekyll').touch()
    print(len(files),'files verified and packaged')
