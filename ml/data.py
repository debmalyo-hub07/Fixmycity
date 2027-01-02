"""Build private review sheets and enforce provenance before loading pixels."""
from pathlib import Path
from hashlib import sha256
import csv
import hashlib
import json
import numpy as np
from PIL import Image, ImageOps

LABELS = ("Potholes", "Damaged roads", "Garbage accumulation")
SPLITS = ("train", "validation", "calibration", "test")
COLUMNS = ["file", "sha256", "source", "creator", "license", "capture", "group", "split",
           "privacy", "rights", "review", "similarity", "kind", *LABELS]
SOURCES = {
    "tj2m7zz4rg": (1, "Mobile road scenes", "Review road type and video sequences"),
    "xnzhj3x8v4": (2, "Asphalt cracks", "Non-crack does not mean undamaged"),
    "fbhdy3bxgv": (2, "Road comparison", "Check overlap before using as holdout"),
    "zndzygc3p3": (2, "QR4Change", "Quarantine mixed sources pending item provenance"),
}


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def picture(path):
    with Image.open(path) as im:
        # Pillow's single-frame JPEG handler may omit n_frames entirely.
        if (im.format not in ("JPEG", "PNG", "WEBP") or im.width*im.height > 24000000
                or getattr(im, "n_frames", 1) != 1):
            raise ValueError("Unsupported image")
        return ImageOps.exif_transpose(im).convert("RGB")


def fingerprint(im):
    p = np.array(im.convert("L").resize((9, 8)))
    return int.from_bytes(np.packbits(p[:, 1:] > p[:, :-1]).tobytes(), "big")


class SimilarityIndex:
    """Index exact candidates for Hamming distance <= 4 across 64-bit hashes."""
    def __init__(self):
        self.buckets = {}
        self.values = []

    def insert(self, h):
        # With at most four changed bits at least one of five bands is unchanged.
        candidates = set()
        for offset in range(0,64,13):
            band = (offset,(h>>offset)&8191)
            bucket = self.buckets.setdefault(band,[])
            candidates.update(bucket)
            bucket.append(len(self.values))
        matches = sorted(j for j in candidates if (self.values[j]^h).bit_count()<=4)
        self.values.append(h)
        return matches


def inventory(root):
    """Local images only. Never infer other task labels from folder names."""
    files = sorted(p for p in root.rglob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".webp", ".png"})
    if not files:
        raise ValueError("Add a permitted dataset to the private directory first")
    with (root/"review.csv").open("x", newline="", encoding="utf8") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS)
        writer.writeheader()
        for path in files:
            picture(path)
            writer.writerow({"file": path.relative_to(root).as_posix(), "sha256": digest(path),
                             "kind": "public", "review": "pending"})
    return len(files)


def read(sheet, fixture=False, require_all=True):
    rows, hashes, groups, near = [], set(), {}, []
    index = SimilarityIndex()
    with sheet.open(encoding="utf-8-sig", newline="") as f:
        for i, r in enumerate(csv.DictReader(f), 2):
            if r["review"] != "approved":
                continue
            path = (sheet.parent/r["file"]).resolve()
            if not path.is_relative_to(sheet.parent.resolve()) or not path.is_file():
                raise ValueError(f"Invalid path at row {i}")
            if (r["kind"] != ("fixture" if fixture else "public") or
                r["rights"] != "cleared" or r["privacy"] != "cleared" or
                any(not r[k].strip() for k in ("source","license","creator","group","capture"))):
                raise ValueError(f"Missing provenance at row {i}")
            if not fixture and (not r["source"].startswith("https://") or r["license"] != "CC BY 4.0"):
                raise ValueError(f"Unreviewed source or terms at row {i}")
            if not fixture and "zndzygc3p3" in r["source"].lower():
                raise ValueError(f"Mixed QR4Change origin at row {i}. Require an independently verified original source.")
            if r["sha256"] != digest(path) or r["sha256"] in hashes:
                raise ValueError(f"Duplicate or changed image at row {i}")
            hashes.add(r["sha256"])
            split = r["split"]
            if split not in SPLITS or groups.setdefault(r["group"], split) != split:
                raise ValueError(f"Unknown split or scene leakage at row {i}")
            if any(r[k] not in ("", "0", "1") for k in LABELS):
                raise ValueError(f"Use 0, 1 or blank at row {i}")
            r["y"] = [int(r[k]) if r[k] else -1 for k in LABELS]
            if max(r["y"]) < 0:
                raise ValueError(f"No reviewed labels at row {i}")
            h = fingerprint(picture(path))
            for match in index.insert(h):
                other, confirmed, j = near[match]
                if split != other and not (confirmed and r["similarity"] == "distinct"):
                    raise ValueError(f"Review near-duplicate rows {j} and {i} before splitting")
            near.append((split, r["similarity"] == "distinct", i))
            r["path"] = path
            rows.append(r)
    if not rows or (require_all and set(groups.values()) != set(SPLITS)):
        raise ValueError("Need approved examples in each independent partition")
    return rows


def snapshot(rows):
    return sha256(json.dumps([[r[k] for k in COLUMNS] for r in rows]).encode()).hexdigest()


def eligible_private(records):
    """Consent test only. No private contribution is admitted by read()."""
    return [r["id"] for r in records if r.get("consent") is True and not r.get("withdrawn")
            and r.get("reviewed") is True and r.get("redacted") is True]


def fixtures(root):
    """Random procedural patterns for wiring tests only. No real-world meaning."""
    root.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(29)
    with (root/"examples.csv").open("w", newline="", encoding="utf8") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS)
        w.writeheader()
        for i in range(48):
            values = [(i >> j) & 1 for j in range(3)]
            arr = rng.integers(0, 95, (72, 72, 3), dtype=np.uint8)
            arr += np.array(values, dtype=np.uint8)*128
            path = root/f"{i}.png"
            Image.fromarray(arr).save(path)
            w.writerow(dict(file=path.name, sha256=digest(path), kind="fixture", creator="test",
                            license="generated", source="generated", capture="synthetic", group=str(i),
                            split=SPLITS[max(0, i//8-2)], rights="cleared", privacy="cleared",
                            review="approved", similarity="distinct", **dict(zip(LABELS, values))))
    return root/"examples.csv"
