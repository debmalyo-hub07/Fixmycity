"""Read the pinned road archives privately. Never execute or extract archive paths."""
import csv
from collections import Counter
import hashlib
from io import BytesIO
import json
from pathlib import Path, PurePosixPath
import tempfile
from zipfile import ZipFile

from .data import COLUMNS, SimilarityIndex, digest, fingerprint, picture

RECORDS = {
    "7795975": (84497413, "3d840127a7b0947ab49bee5db10d69fe",
                "Tapamo, Hermann; Bosman, Anna; Maina, James; Horak, Emile"),
}


def verify(path, code):
    size, checksum, _ = RECORDS[code]
    if path.stat().st_size != size:
        raise ValueError("Unexpected publisher file size")
    # Compare with the publisher's published transfer checksum. Pin local content separately.
    with path.open("rb") as handle:
        if hashlib.file_digest(handle,"md5").hexdigest()!=checksum:
            raise ValueError("Publisher checksum mismatch")
    return digest(path)


def candidates(archive):
    """Read only bounded, decodable still images. Ignore all executable content."""
    files = archive.infolist()
    if len(files)>50000 or sum(f.file_size for f in files)>2_000_000_000:
        raise ValueError("Archive exceeds review limits")
    for entry in files:
        path = PurePosixPath(entry.filename.replace("\\","/"))
        if path.is_absolute() or ".." in path.parts or ":" in str(path):
            raise ValueError("Unsafe archive member")
        if entry.is_dir() or "__MACOSX" in path.parts or path.name.startswith("."):
            continue
        if path.suffix.lower() not in (".jpg",".jpeg",".webp",".png"):
            continue
        if entry.file_size>10*1024*1024:
            raise ValueError("Image exceeds review limit")
        raw = archive.read(entry)
        im = picture(BytesIO(raw))
        yield path, raw, im


def audit(root, code):
    archive = root/(code+".zip")
    sha = verify(archive,code)
    destination = root/(code+"-review")
    if destination.exists():
        raise FileExistsError("Keep previous reviews intact. Use a fresh workspace.")
    counts, partitions, hashes, pixels = Counter(), Counter(), {}, {}
    classes, dimensions, index, seen = Counter(), Counter(), SimilarityIndex(), []
    with tempfile.TemporaryDirectory(dir=root) as t:
        folder = Path(t)/"result"
        (folder/"images").mkdir(parents=True)
        with ZipFile(archive) as z, (folder/"review.csv").open("w",newline="",encoding="utf8") as f:
            sheet = csv.DictWriter(f,fieldnames=COLUMNS+["publisher_partition","source_class","member_id","dhash","width","height","review_against_rows"])
            sheet.writeheader()
            for path,raw,im in candidates(z):
                counts["images"]+=1
                key = hashlib.sha256(raw).hexdigest()
                pix = hashlib.sha256(str(im.size).encode()+im.tobytes()).hexdigest()
                split = next((p.lower() for p in path.parts if p.lower() in
                              ("train","val","valid","validation","test","training","testing")),"unspecified")
                partitions[split]+=1
                label = next((p.lower() for p in path.parts if p.lower() in ("positive","negative")),"unknown")
                classes[split+"/"+label]+=1
                dimensions[str(im.size)]+=1
                h = fingerprint(im)
                matches = index.insert(h)
                for j in matches:
                    previous, previous_label = seen[j]
                    counts["similar_pairs"]+=1
                    if previous != split:
                        counts["cross_partition_pairs"]+=1
                    if previous_label != label:
                        counts["different_class_pairs"]+=1
                seen.append((split,label))
                if key in hashes:
                    counts["repeated_bytes"]+=1
                if pix in pixels:
                    counts["repeated_pixels"]+=1
                    if split!=pixels[pix]:
                        counts["cross_partition_pixels"]+=1
                hashes[key] = split
                pixels.setdefault(pix,split)
                name = "images/"+key+path.suffix.lower()
                if not (folder/name).exists():
                    (folder/name).write_bytes(raw)
                sheet.writerow(dict(file=name,sha256=key,source="https://zenodo.org/records/"+code,
                    creator=RECORDS[code][2],license="CC BY 4.0",capture="unknown",kind="public",
                    review="pending",rights="pending",privacy="pending",publisher_partition=split,source_class=label,
                    member_id=hashlib.sha256(str(path).encode()).hexdigest(),dhash=f"{h:016x}",
                    review_against_rows=" ".join(str(j+2) for j in matches),
                    width=im.width,height=im.height))
        if not counts["images"]:
            raise ValueError("No images found")
        summary = dict(record=code,archive_sha256=sha,counts=dict(counts),partitions=dict(partitions),
                       classes=dict(classes),dimensions=dict(dimensions),
                       distinct_bytes=len(hashes),distinct_pixels=len(pixels),approved=0)
        (folder/"summary.json").write_text(json.dumps(summary,indent=2))
        folder.rename(destination)
    return summary


def working_copy(folder):
    """Leave the inspection CSV intact. Remove repeats from the working sheet only."""
    with (folder/"review.csv").open(encoding="utf8", newline="") as f:
        rows = list(csv.DictReader(f))
    priority = {"test":3,"testing":3,"valid":2,"validation":2,"val":2}
    selected = {}
    for line,r in enumerate(rows,2):
        if r["review"]!="pending":
            raise ValueError("Start only from the original pending sheet")
        key = r["sha256"]
        rank = priority.get(r["publisher_partition"],1)
        if key in selected:
            old_rank, old = selected[key]
            if old["source_class"]!=r["source_class"]:
                raise ValueError("Resolve conflicting source classes before making a copy")
            if old_rank>=rank:
                continue
        r["original_row"] = line
        selected[key] = rank,r
    with (folder/"working.csv").open("x",encoding="utf8",newline="") as f:
        writer = csv.DictWriter(f,fieldnames=[*rows[0].keys()])
        writer.writeheader()
        writer.writerows(sorted((v[1] for v in selected.values()),key=lambda r:r["original_row"]))
    return len(selected)


if __name__=="__main__":
    import argparse
    args = argparse.ArgumentParser()
    args.add_argument("record",choices=RECORDS)
    root = Path("private/phase5/quarantine")
    code = args.parse_args().record
    print(audit(root,code))
    print(working_copy(root/(code+"-review")), "unique pending entries")
