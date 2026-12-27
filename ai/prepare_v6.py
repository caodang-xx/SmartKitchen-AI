"""Stage review-only YOLO candidates. Do not change v4 or consume validation/test labels."""
import io
import re
import hashlib
from collections import Counter
from pathlib import Path
from zipfile import ZipFile

import yaml
from PIL import Image
from build_public import SOURCES, fingerprint, zip_boxes, fridge_group, FRIDGE
from build_v3 import EXTRA, LABELS
from build_v4 import NAMES
from dataset import WORK, ROOT, checksum, read, write, yolo
from ingredients import zip_ids

NEW = ["Thịt lợn", "Đậu phụ", "Thịt gà", "Rau muống", "Giá đỗ", "Dứa"]
ALL = NAMES + NEW
TARGET = {"pork":"Thịt lợn","pork belly":"Thịt lợn","bean curd/tofu":"Đậu phụ",
          "tofu":"Đậu phụ","chicken":"Thịt gà","chicken breast":"Thịt gà",
          "chicken wing":"Thịt gà","daging ayam":"Thịt gà","water spinach":"Rau muống",
          "bean sprout":"Giá đỗ","bean sprouts":"Giá đỗ","nanas":"Dứa","pineapple":"Dứa",
          "green onion/spring onion/scallion":"Hành lá","pumpkin":"Bí đỏ","radish/daikon":"Củ cải"}


def convert(text, labels, source):
    result=[]
    ids=zip_ids(True)
    for line in text.splitlines():
        if not line.strip():
            continue
        key,coords=line.split(maxsplit=1)
        idx=int(key)
        if idx<0:
            raise ValueError("Negative class")
        label=labels[idx].lower().replace("_"," ").strip()
        if source in LABELS:
            label=LABELS[source].get(idx,label)
        name=TARGET.get(label)
        if not name and label in ids:
            name=NAMES[ids[label]]
        if not name:
            continue
        box=zip_boxes("0 "+coords,["egg"])[0]
        box[0]=ALL.index(name)
        result.append(box)
    return result


def main():
    base=WORK/"public-v4"
    manifest=base/"manifest.json"
    if checksum(manifest)!=read(ROOT/"v4-report.json")["manifest_sha256"]:
        raise ValueError("Wrong v4 manifest")
    out=WORK/"v6-review"
    out.mkdir(exist_ok=False)
    for sub in ("images","labels"):
        (out/sub).mkdir()
    seen,digests,stems=set(),[],set()
    training={}
    for r in read(manifest):
        uid=r["export_id"]
        seen.add(uid)
        if r["split"]=="train":
            training[uid]=r["boxes"]
        with Image.open(base/"images"/r["split"]/(uid+".jpg")) as im:
            digests.append(fingerprint(im))
    rows=[]
    patches=[]
    patch_ids=set()
    (out/"patches").mkdir()
    excluded=Counter()
    for source in ("food.zip","fridge.zip","4.zip","2.zip"):
        path=WORK/"downloads"/source
        if checksum(path)!={**SOURCES,**EXTRA}[source][1]:
            raise ValueError(source)
        with ZipFile(path) as z:
            labels=yaml.safe_load(z.read(next(p for p in z.namelist() if p.endswith("data.yaml"))))["names"]
            paths=sorted(p for p in z.namelist() if p.lower().endswith((".jpg",".jpeg",".png")) and "/images/" in "/"+p)
            reserved={Path(p).name.split(".rf.")[0] for p in paths if "train" not in Path(p).parts}
            for file in paths:
                if "train" not in Path(file).parts or set(Path(file).parts)&{"test","valid","val"}:
                    continue
                stem=Path(file).name.split(".rf.")[0]
                if source=="fridge.zip" and FRIDGE[fridge_group(stem)]!="train":
                    continue
                ann=file.replace("images/","labels/").rsplit(".",1)[0]+".txt"
                try:
                    boxes=convert(z.read(ann).decode(),labels,path.stem)
                except (ValueError,KeyError,IndexError):
                    excluded["invalid"]+=1
                    continue
                targets=sorted({ALL[b[0]] for b in boxes if b[0]>=len(NAMES)})
                if not targets:
                    continue
                group=(source,stem)
                raw=z.read(file)
                uid=hashlib.sha256(raw).hexdigest()
                # Restore dropped labels only for an exact train hash. Never add a second image.
                if uid in training and uid not in patch_ids and stem not in reserved:
                    existing={yolo(b,ALL) for b in training[uid]}
                    extra={yolo(b,ALL) for b in boxes if b[0]>=len(NAMES)}
                    (out/"patches"/(uid+".txt")).write_text("\n".join(sorted(existing|extra))+"\n")
                    patches.append(dict(source=source,file=file,sha256=uid,targets=targets,
                                        old_boxes=len(existing),extra_boxes=len(extra),status="review"))
                    patch_ids.add(uid)
                if group in stems or stem in reserved or re.search("istock|getty|shutterstock|alamy",stem,re.I):
                    excluded["stem"]+=1
                    continue
                stems.add(group)
                if uid in seen:
                    excluded["existing"]+=1
                    continue
                with Image.open(io.BytesIO(raw)) as image:
                    a=fingerprint(image)
                    b=fingerprint(image.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
                if any(min((a^x).bit_count(),(b^x).bit_count())<=5 for x in digests):
                    excluded["similar"]+=1
                    continue
                seen.add(uid)
                digests.append(a)
                (out/"images"/(uid+Path(file).suffix)).write_bytes(raw)
                lines=sorted({yolo(box,ALL) for box in boxes})
                (out/"labels"/(uid+".txt")).write_text("\n".join(lines)+"\n")
                rows.append(dict(source=source,file=file,sha256=uid,targets=targets,boxes=len(lines),status="review"))
    write(out/"classes.json",ALL)
    write(out/"manifest.json",rows)
    write(out/"patches.json",patches)
    patch_counts=Counter(n for r in patches for n in r["targets"])
    counts=Counter(n for r in rows for n in r["targets"])
    report=dict(images=len(rows),boxes=sum(r["boxes"] for r in rows),approved=0,
                existing_train_images=len(patches),additional_boxes=sum(r["extra_boxes"] for r in patches),
                patch_labels={n:patch_counts[n] for n in NEW},patch_sha256=checksum(out/"patches.json"),
                sources=dict(Counter(r["source"] for r in rows)),by_label={n:counts[n] for n in NEW},
                excluded=dict(excluded),manifest_sha256=checksum(out/"manifest.json"))
    write(out/"report.json",report)
    print(report)


if __name__=="__main__":
    main()
