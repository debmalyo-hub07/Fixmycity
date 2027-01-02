"""Blind, matched source review. No learning labels or decisions are written."""
import csv
from hashlib import sha256
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from ml.data import LABELS, digest
from ml.review_index import make

# Match within source. The two candidate pools are publisher hints only.
POOLS = {
    "D40 pothole": ("india", True), "no objects": ("india", False),
    "pothole": ("brazil", True), "road-background": ("brazil", False), "patch": ("brazil", False),
    "pile": ("litter", True), "scattered": ("litter", False),
    "bin": ("litter", False), "no-box": ("litter", False),
}


def select(rows):
    """Sample one frame per known group across both pools. Unknown groups need manual checks."""
    pools, seen = {}, set()
    for row in rows:
        key = row["sha256"]
        if key in seen or row["review"] != "pending" or row["heldout_prefix"] == "check":
            continue
        if row["publisher_partition"] != "train":
            raise ValueError("Only publisher training frames are eligible")
        source, positive = POOLS[row["source_class"]]
        seen.add(key)
        pools.setdefault(source, ([], []))[int(positive)].append(row)
    selected = []
    for controls, positives in pools.values():
        used = set()
        # Prioritize the smaller pool. A matched count cannot establish real-world prevalence.
        pairs = []
        for pool in sorted((controls, positives), key=len):
            chosen = []
            for row in sorted(pool, key=lambda r: r["sha256"]):
                group = row["recording_hint"]
                if group and group in used:
                    continue
                used.add(group)
                chosen.append(row)
            pairs.append(chosen)
        for pair in zip(*pairs):
            selected.extend(pair)
    if not selected:
        raise ValueError("No matched review pairs")
    return sorted(selected, key=lambda r: sha256(("review/"+r["sha256"]).encode()).digest())


def build(folders, target):
    if target.exists():
        raise FileExistsError("Preserve existing review decisions")
    rows = []
    for folder in folders:
        with (folder/"review.csv").open(encoding="utf8", newline="") as f:
            for row in csv.DictReader(f):
                if not re.fullmatch(r"[0-9a-f]{64}", row["sha256"]):
                    raise ValueError("Unexpected digest")
                row["folder"] = folder
                rows.append(row)
    batch = select(rows)
    with TemporaryDirectory(dir=target.parent) as tmp:
        root = Path(tmp)/"blind"
        (root/"images").mkdir(parents=True)
        with (root/"review.csv").open("x", newline="", encoding="utf8") as out:
            writer = csv.writer(out)
            writer.writerow(["file","sha256","publisher_partition","source_class","review_against_rows",
                             *LABELS, "visible_personal_data"])
            for row in batch:
                key = row["sha256"]
                name = f"images/{key}.jpg"
                path = row["folder"]/name
                if path.resolve() != path.absolute() or digest(path) != key:
                    raise ValueError("Unexpected or modified file")
                (root/name).write_bytes(path.read_bytes())
                writer.writerow([name,key,"training","unlabelled","","","","",""])
        make(root)
        for reviewer in ("first", "second"):
            (root/f"{reviewer}.csv").write_bytes((root/"review.csv").read_bytes())
        root.rename(target)
    return len(batch)


def reconcile(root):
    """Flag missing decisions, disagreement and privacy concerns. Never approve."""
    def load(name):
        with (root/name).open(encoding="utf-8-sig", newline="") as f:
            rows = list(csv.DictReader(f))
        keyed = {row["sha256"]: row for row in rows}
        if len(keyed) != len(rows) or not rows:
            raise ValueError("Missing or duplicated review rows")
        return keyed

    original, first, second = (load(name) for name in ("review.csv", "first.csv", "second.csv"))
    if original.keys() != first.keys() or original.keys() != second.keys():
        raise ValueError("Review files do not match the inventory")
    flags = []
    for line, key in enumerate(original, 2):
        for label in (*LABELS, "visible_personal_data"):
            a, b = first[key][label], second[key][label]
            if any(v not in ("", "0", "1") for v in (a, b)):
                raise ValueError("Expected 0, 1 or blank")
            if not a or not b:
                flags.append((line, label, "unknown"))
            elif a != b:
                flags.append((line, label, "disagreement"))
            elif label == "visible_personal_data" and a == "1":
                flags.append((line, label, "privacy review"))
    return flags


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("india", type=int)
    parser.add_argument("zenodo", type=int)
    parser.add_argument("--compare", action="store_true")
    args = parser.parse_args()
    base = Path("private/phase5/quarantine")
    folders = [base/f"india-{args.india}-review", base/f"zenodo-{args.zenodo}-review"]
    target = base/f"blind-{args.india}-{args.zenodo}"
    if args.compare:
        flags = reconcile(target)
        with (target/"flags.csv").open("x", encoding="utf8", newline="") as f:
            writer = csv.writer(f)
            writer.writerow(["original_row", "field", "reason"])
            writer.writerows(flags)
        print(len(flags), "fields need review")
    else:
        print(build(folders, target), "review frames")
