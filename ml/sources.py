"""Public file inventories only. Never fetch media, execute archives or auto-approve labels."""
import csv
import json
import urllib.request
from pathlib import Path
from .data import SOURCES


def get(path):
    req = urllib.request.Request("https://data.mendeley.com/public-api/datasets/"+path,
                                 headers={"Accept":"application/vnd.mendeley-data.1+json"})
    with urllib.request.urlopen(req,timeout=30) as resp:
        return json.load(resp)


def catalog(root, code):
    version = SOURCES[code][0]
    folders = get(f"{code}/folders/{version}")
    names = {f["id"]:f["name"] for f in folders}
    files = []
    for folder in ["root",*names]:
        start = 0
        while True:
            batch = get(f"{code}/files?folder_id={folder}&version={version}&$start={start}&$limit=1000")
            for f in batch:
                info = f["content_details"]
                files.append([code,version,names.get(folder,"root"),folder,f["id"],f["filename"],
                              info["size"],info["sha256_hash"]])
            if len(batch)<1000:
                break
            start += len(batch)
            if start>10000:
                raise ValueError("Unexpected pagination")
    if not files or len({r[4] for r in files})!=len(files):
        raise ValueError("Incomplete or repeated file list")
    root = Path(root)
    root.mkdir(exist_ok=True,parents=True)
    with (root/f"{code}-v{version}.csv").open("w",encoding="utf8",newline="") as f:
        w = csv.writer(f)
        w.writerow(["source","version","folder","folder_id","file_id","filename","bytes","sha256"])
        for row in files:
            w.writerow(["'"+v if isinstance(v,str) and v.startswith(("=","+","-","@")) else v for v in row])
    return summarize(root/f"{code}-v{version}.csv")


def summarize(path):
    hashes = {}
    count = size = 0
    with Path(path).open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            key = row["sha256"]
            if len(key)!=64:
                raise ValueError("Incomplete publisher checksum")
            hashes.setdefault(key,set()).add(row.get("folder_id") or row["folder"])
            count += 1
            size += int(row["bytes"])
    return {"files":count,"unique":len(hashes),"repeated_entries":count-len(hashes),
            "cross_folder":sum(len(folders)>1 for folders in hashes.values()),"bytes":size}
