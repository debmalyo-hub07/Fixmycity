"""Create private, pending contact sheets from training members only."""
from collections import Counter
import csv
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from xml.etree import ElementTree
import zipfile
import zlib

from PIL import Image
from ml.data import COLUMNS, SimilarityIndex, digest, fingerprint, picture
from ml.review_index import make
from ml.source_audit import coco, verified

LIMIT = 10 * 1024**2
INDIA = 21431547
BRAZIL = 24990106
LITTER = 8288500
INDIA_SHA = "28eab0aa85638855e1907e63b175be2305a0accd018c54603037d3fb8cab963a"
EXTRA = ["publisher_partition", "source_class", "source_id", "object_count",
         "recording_hint", "heldout_prefix", "gps_tag_present", "width", "height",
         "exact_copy_of", "review_against_rows"]


def potholes(xml, filename):
    # Only the small UTF-8 VOC subset used by this deposit. No DTDs or entities.
    if len(xml) > 65536 or b"<!" in xml or b"\x00" in xml:
        raise ValueError("Unsupported annotation")
    root = ElementTree.fromstring(xml.decode("utf-8-sig"))
    if root.tag != "annotation" or root.findtext("filename") != filename:
        raise ValueError("Incorrect image reference")
    size = tuple(int(root.findtext("size/"+key)) for key in ("width", "height"))
    objects = root.findall("object")
    count = 0
    for obj in objects:
        if obj.findtext("name") == "D40":
            left, top, right, bottom = (float(obj.findtext("bndbox/"+key))
                                        for key in ("xmin", "ymin", "xmax", "ymax"))
            if not (0 <= left < right <= size[0] and 0 <= top < bottom <= size[1]):
                raise ValueError("Invalid pothole box")
            count += 1
    return count, len(objects), size


def india_candidates(archive):
    """Never open a test member. Order controls by hash to avoid taking consecutive frames."""
    frames, labels = {}, {}
    for member in archive.infolist():
        if member.is_dir() or not member.filename.startswith("India/train/"):
            continue
        match = re.fullmatch(r"India/train/(images|annotations/xmls)/(India_\d{6})\.(jpg|xml)", member.filename)
        if not match or (match[1] == "images") != (match[3] == "jpg"):
            raise ValueError("Unknown training member")
        target = frames if match[3] == "jpg" else labels
        if match[2] in target or member.file_size > (LIMIT if target is frames else 65536):
            raise ValueError("Repeated or oversized member")
        target[match[2]] = member
    if not frames or frames.keys() != labels.keys():
        raise ValueError("Missing training pair")
    controls = 0
    for name in sorted(frames, key=lambda s: sha256(s.encode()).digest()):
        count, objects, size = potholes(archive.read(labels[name]), name+".jpg")
        if not count:
            if objects or controls >= 48:
                continue
            controls += 1
        yield (archive.read(frames[name]), INDIA, name, "D40 pothole" if count else "no objects",
               count, size, "", "unknown")


def prefix(name):
    match = re.fullmatch(r"(.+)_\d+\.jpg", name)
    return match[1] if match else ""


def hint(record, counts):
    if record == BRAZIL:
        if counts["pothole"]:
            return "pothole"
        if counts["patch"]:
            return "patch"
        return "road-background" if not counts else None
    if counts["pile"]:
        return "pile"
    if counts["trash bin"]:
        return "bin"
    return "scattered" if counts else "no-box"


def zenodo_candidates(base):
    """Cross-check the local transfer manifest against pinned publisher training labels."""
    with verified("24990106-metadata.csv").open(newline="") as f:
        recordings = {int(row["image_id"]): row["recording"] for row in csv.DictReader(f)
                      if row["split"] == "train"}
    seen = set()
    plan = json.loads((base/"plan.json").read_text())
    extra = base/"extra.json"
    if extra.exists():
        plan.extend(json.loads(extra.read_text()))
    if any(row["record"] not in (BRAZIL, LITTER) for row in plan):
        raise ValueError("Unexpected record")
    for record, member, category in (
        (BRAZIL, "annotations/train_coco.json", "pothole"),
        (LITTER, "annotations/10_class_splits/annotations_train.json", "pile"),
    ):
        heldout = set()
        with zipfile.ZipFile(verified(f"{record}-annotations.zip")) as z:
            names, counts = coco(z, member)
            if record == LITTER:
                for split in ("val", "test"):
                    other, _ = coco(z, member.replace("_train.", f"_{split}."))
                    heldout.update(prefix(n) for n in other.values())
        for item in plan:
            if item["record"] != record:
                continue
            key = item["key"]
            if type(key) is not int or key not in names:
                raise ValueError("Unknown training identifier")
            uid = f"{record}-{key}"
            expected = hint(record, counts[key])
            member_name = names[key] if record == BRAZIL else "images/"+names[key]
            if (not expected or uid != item["uid"] or uid in seen or item["hint"] != expected
                    or item["member"] != member_name):
                raise ValueError("Unexpected manifest entry")
            seen.add(uid)
            path = base/(uid+".jpg")
            if not path.exists():
                continue
            if path.resolve().parent != base.resolve() or path.stat().st_size > LIMIT:
                raise ValueError("Invalid local image")
            raw = path.read_bytes()
            if len(raw) != item["size"] or zlib.crc32(raw) != item["crc"]:
                raise ValueError("Changed local image")
            group = recordings[key] if record == BRAZIL else prefix(names[key])
            flag = "unknown" if not group else ("check" if group in heldout else "no match")
            yield raw, record, uid, expected, counts[key][category], None, group, flag

def attribution(root, record):
    data = json.loads((root/f"{record}.json").read_text(encoding="utf-8-sig"))
    if record == INDIA:
        names = [a["full_name"] for a in data["authors"]]
        url = "https://doi.org/10.6084/m9.figshare.21431547.v1"
    else:
        names = [a["name"] for a in data["metadata"]["creators"]]
        url = f"https://zenodo.org/records/{record}"
    credit = " ".join("; ".join(names).split())
    if not credit or credit[0] in "=+-@":
        raise ValueError("Invalid credit")
    return url, credit


def write_review(candidates, sources, target):
    """Publish a complete snapshot atomically without changing prior decisions."""
    if target.exists():
        raise FileExistsError("Choose a new review folder")
    index, originals, groups = SimilarityIndex(), {}, {}
    stats, classes = Counter(), Counter()
    target.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=target.parent) as tmp:
        folder = Path(tmp)/"review"
        (folder/"images").mkdir(parents=True)
        with (folder/"review.csv").open("x", encoding="utf8", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=COLUMNS+EXTRA)
            writer.writeheader()
            for line, row in enumerate(candidates, 2):
                raw, record, uid, label, count, size, group, flag = row
                source, credit = sources[record]
                if len(raw) > LIMIT:
                    raise ValueError("Oversized image")
                with Image.open(BytesIO(raw)) as image:
                    if image.format != "JPEG" or (size and image.size != size):
                        raise ValueError("Unexpected frame format or dimensions")
                    gps = 34853 in image.getexif()
                oriented = picture(BytesIO(raw))
                key = sha256(raw).hexdigest()
                matches = index.insert(fingerprint(oriented))
                linked = originals.get(key, "")
                path = f"images/{key}.jpg"
                if not linked:
                    (folder/path).write_bytes(raw)
                    originals[key] = line
                group_id = groups.setdefault((record, group), len(groups)+1) if group else ""
                writer.writerow(dict(file=path, sha256=key, source=source, creator=credit,
                    license="CC BY 4.0", capture="vehicle", privacy="pending", rights="pending",
                    review="pending", kind="public", publisher_partition="train", source_class=label,
                    source_id=uid, object_count=count, recording_hint=group_id, heldout_prefix=flag,
                    gps_tag_present=gps, width=oriented.width, height=oriented.height,
                    exact_copy_of=linked, review_against_rows=" ".join(str(j+2) for j in matches)))
                classes[label] += 1
                stats.update(rows=1, gps_tags=int(gps), prefix_warnings=int(flag=="check"),
                             repeated_bytes=int(bool(linked)), similar_pairs=len(matches))
        if not stats["rows"]:
            raise ValueError("No downloaded training frames")
        stats["pages"] = make(folder)
        summary = dict(stats=stats, hints=classes, approved=0)
        (folder/"summary.json").write_text(json.dumps(summary, indent=2))
        (folder/"working.csv").write_bytes((folder/"review.csv").read_bytes())
        folder.rename(target)
    return summary


def main():
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", choices=("india", "zenodo"))
    parser.add_argument("snapshot", type=int)
    args = parser.parse_args()
    private = Path("private/phase5")
    base = private/"large"
    target = private/"quarantine"/f"{args.source}-{args.snapshot}-review"
    if args.source == "india":
        path = base/"india/India.zip"
        if digest(path) != INDIA_SHA:
            raise ValueError("Unexpected RDD2022 India archive")
        with zipfile.ZipFile(path) as z:
            print(write_review(india_candidates(z), {INDIA: attribution(base, INDIA)}, target))
    else:
        sources = {n: attribution(base, n) for n in (BRAZIL, LITTER)}
        print(write_review(zenodo_candidates(base/"batch"), sources, target))


if __name__ == "__main__":
    main()
