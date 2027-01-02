"""Offline publisher inventory checks. No extraction, network calls or training approvals."""
from collections import Counter, defaultdict
import csv
import hashlib
import json
from pathlib import Path
import re
import zipfile

ROOT = Path("private/phase5/large")
FILES = {
    "RDD2022-list.txt": (3250534, "08993a6e2bca4a841c2f37b526e52d96"),
    "24990106-annotations.zip": (1243174, "ccbf72db1cab52ee20637ecc2b710e7b"),
    "24990106-metadata.csv": (849456, "c48caa1505301180a54031e1244ed997"),
    "8288500-annotations.zip": (8764662, "2484e076b1e9d66036b0a15e9928692f"),
}


def verified(name):
    path = ROOT/name
    size, published = FILES[name]
    if path.stat().st_size != size:
        raise ValueError("Incomplete publisher file")
    with path.open("rb") as f:
        if hashlib.file_digest(f, "md5").hexdigest() != published:
            raise ValueError("Publisher transfer checksum mismatch")
    return path


def road_inventory(lines):
    split = None
    photos, labels = set(), set()
    for line in lines:
        line = line.rstrip()
        if line.endswith(("---train", "---test")):
            split = line.split("---")[-1]
        elif line.lower().endswith((".jpg", ".xml")):
            match = re.search(r"([A-Za-z_]+)_(\d+)\.(jpg|xml)$", line)
            if not split or not match:
                raise ValueError("Unrecognized file listing")
            country, number, ext = match.groups()
            target = photos if ext == "jpg" else labels
            key = (country, number, split)
            if key in target:
                raise ValueError("Repeated entry")
            target.add(key)
    if not photos or labels != {key for key in photos if key[2] == "train"}:
        raise ValueError("Training photo and XML inventories disagree")
    return Counter(f"{country}/{split}" for country, _, split in sorted(photos))


def coco(archive, member):
    item = archive.getinfo(member)
    if item.file_size > 160_000_000 or archive.namelist().count(member) != 1:
        raise ValueError("Unexpected annotation member")
    data = json.loads(archive.read(item))
    categories = {c["id"]: c["name"] for c in data["categories"]}
    images = {im["id"]: im["file_name"] for im in data["images"]}
    if (not images or len(images) != len(data["images"]) or len(set(images.values())) != len(images) or
            len(categories) != len(data["categories"]) or len(set(categories.values())) != len(categories)):
        raise ValueError("Empty or ambiguous inventory")
    counts = {key: Counter() for key in images}
    seen = set()
    for a in data["annotations"]:
        if a["id"] in seen or a["image_id"] not in images or a["category_id"] not in categories:
            raise ValueError("Repeated or unlinked annotation")
        seen.add(a["id"])
        counts[a["image_id"]][categories[a["category_id"]]] += 1
    return images, counts


def brazil(archive, metadata):
    recordings, frames, totals = {}, set(), defaultdict(Counter)
    for split in ("train", "val", "test"):
        names, counts = coco(archive, f"annotations/{split}_coco.json")
        for key, name in names.items():
            if name != f"images/{split}/{key:06d}.jpg" or key in frames:
                raise ValueError("Repeated or mismatched frame")
            frames.add(key)
            row = metadata[key]
            recording = row["recording"]
            if (not recording or row["split"] != split or
                    recordings.setdefault(recording, split) != split):
                raise ValueError("Recording crosses partitions or has missing metadata")
            for category, column in (("pothole","potholes"), ("patch","patches"), ("crack","crack_polygons")):
                if counts[key][category] != int(row[column]):
                    raise ValueError("Annotation count disagrees with frame metadata")
            totals[split].update(frames=1, boxes=counts[key]["pothole"],
                                 positive_frames=int(counts[key]["pothole"] > 0))
    if frames != set(metadata):
        raise ValueError("Unmatched metadata")
    return dict(totals)


def litter(archive):
    """One taxonomy only. Compare filenames because numeric IDs can be split-local."""
    combined, totals, prefixes = {}, {}, {}
    for split in ("train", "val", "test", "all"):
        names, counts = coco(archive, f"annotations/10_class_splits/annotations_{split}.json")
        mapping = {name: counts[key] for key, name in names.items()}
        if split == "all":
            if combined != mapping:
                raise ValueError("Combined litter counts disagree with split files")
            break
        if combined.keys() & mapping.keys():
            raise ValueError("Litter image shared across partitions")
        combined.update(mapping)
        prefixes[split] = {match[1] for name in mapping
                           if (match := re.fullmatch(r"(.+)_\d+\.jpg", name))}
        totals[split] = dict(frames=len(mapping),
                             boxes=sum(row["pile"] for row in mapping.values()),
                             positive_frames=sum(row["pile"] > 0 for row in mapping.values()))
    # A common stem is a review signal only. It does not prove scene identity.
    overlap = prefixes["train"] & (prefixes["val"] | prefixes["test"])
    return totals, len(overlap)


def main():
    with verified("RDD2022-list.txt").open() as f:
        print("Road image entries", dict(road_inventory(f)))
    with verified("24990106-metadata.csv").open(newline="") as f:
        rows = list(csv.DictReader(f))
        metadata = {int(row["image_id"]): row for row in rows}
        if len(metadata) != len(rows):
            raise ValueError("Repeated frame metadata")
    with zipfile.ZipFile(verified("24990106-annotations.zip")) as archive:
        print("Brazil", brazil(archive, metadata))
    with zipfile.ZipFile(verified("8288500-annotations.zip")) as archive:
        totals, overlap = litter(archive)
        print("pLitterStreet", totals, "shared training prefixes", overlap)


if __name__ == "__main__":
    main()
