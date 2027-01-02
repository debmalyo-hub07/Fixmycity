"""Compare private Commons inventories without creating training labels or exposing EXIF values."""
import argparse
import csv
from pathlib import Path
import re
from PIL import Image

from ml.data import SimilarityIndex, digest, fingerprint, picture


def compare(root, batches):
    if len(set(batches)) != len(batches) or len(batches) < 2:
        raise ValueError("Choose at least two different batches")
    index = SimilarityIndex()
    credits, originals, rows, keys = {}, {}, [], []
    for name in batches:
        if not re.fullmatch(r"commons[-a-z0-9]*-review", name):
            raise ValueError("Expected Commons review directory name")
        folder = (root/name).resolve()
        if folder.parent != root.resolve() or folder.name != name:
            raise ValueError("Unexpected batch location")
        sheet = folder/"review.csv"
        if sheet.resolve() != sheet:
            raise ValueError("Expected original inventory")
        with sheet.open(encoding="utf-8-sig", newline="") as stream:
            before = len(rows)
            for number, record in enumerate(csv.DictReader(stream), 2):
                key = record["sha256"]
                if not re.fullmatch("[a-f0-9]{64}", key) or record["file"] != f"images/{key}.jpg":
                    raise ValueError("Expected content-addressed JPEG")
                path = folder/record["file"]
                if path.resolve() != path or digest(path) != key:
                    raise ValueError("Unexpected or modified file")
                ref = f"{name}#{number}"
                credit = " ".join(record["creator"].casefold().split())
                if not credit:
                    raise ValueError("Missing credit")
                with Image.open(path) as im:
                    gps = 34853 in im.getexif()
                matches = index.insert(fingerprint(picture(path)))
                rows.append(dict(reference=ref, gps_tag_present=gps,
                                 credit_group=credits.setdefault(credit, len(credits)+1),
                                 exact_copy_of=originals.get(key, ""),
                                 similar_to=" ".join(rows[j]["reference"] for j in matches
                                                     if keys[j] != key)))
                keys.append(key)
                originals.setdefault(key, ref)
            if len(rows) == before:
                raise ValueError("Empty inventory")
    return rows


def save(root, batches):
    rows = compare(root, batches)
    with (root/"batch-comparison.csv").open("x", encoding="utf8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    return len(rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("batches", nargs="+")
    print(save(Path("private/phase5/quarantine"), parser.parse_args().batches), "rows compared")
