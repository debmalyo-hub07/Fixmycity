"""Offline intake of original Commons JPEGs and matching imageinfo records."""
import csv
import hashlib
from html import unescape
import io
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory

from PIL import Image

from ml.data import COLUMNS, SimilarityIndex, fingerprint, picture
from ml.review_index import make

LICENSE = "https://creativecommons.org/licenses/by/4.0/"
EXTRA = ["page_id", "license_url", "revision", "publisher_sha1", "width", "height",
         "publisher_partition", "source_class", "review_against_rows"]


def candidate(path, index):
    if not re.fullmatch("[1-9][0-9]*", path.stem) or path.stat().st_size > 10 * 1024**2:
        raise ValueError("Expected a numeric page ID and at most 10 MiB")
    record = json.loads(path.with_name(f"item-{path.stem}.json").read_text(encoding="utf-8-sig"))
    info, = record["imageinfo"]
    meta = info["extmetadata"]

    def plain(key):
        return " ".join(unescape(re.sub("<[^>]*>", "", meta[key]["value"])).split())

    creator = plain("Artist")
    if (record["pageid"] != int(path.stem) or record["ns"] != 6
            or not info["descriptionurl"].startswith("https://commons.wikimedia.org/wiki/File:")
            or not info["url"].startswith("https://upload.wikimedia.org/wikipedia/commons/")
            or plain("License") != "cc-by-4.0" or plain("LicenseShortName") != "CC BY 4.0"
            or plain("LicenseUrl").rstrip("/") != LICENSE.rstrip("/")
            or plain("Credit") != "Own work" or meta.get("Restrictions", {}).get("value")
            or not creator or creator[0] in "=+-@" or creator.lower() in {"unknown", "anonymous"}
            or not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ", info["timestamp"])):
        raise ValueError("Unverified Commons provenance")
    raw = path.read_bytes()
    # Compare with the publisher's legacy transfer checksum. Inventory by SHA-256.
    if (len(raw) != info["size"] or info["mime"] != "image/jpeg"
            or hashlib.sha1(raw, usedforsecurity=False).hexdigest() != info["sha1"]):
        raise ValueError("Transfer mismatch")
    with Image.open(io.BytesIO(raw)) as image:
        if image.format != "JPEG":
            raise ValueError("Unexpected image header")
    oriented = picture(io.BytesIO(raw))
    if oriented.size != (info["width"], info["height"]):
        raise ValueError("Unexpected display dimensions")
    matches = index.insert(fingerprint(oriented))
    key = hashlib.sha256(raw).hexdigest()
    return raw, dict(file=f"images/{key}.jpg", sha256=key, source=info["descriptionurl"],
                     creator=creator, license="CC BY 4.0", capture="unknown", kind="public",
                     privacy="pending", rights="pending", review="pending", page_id=path.stem,
                     license_url=LICENSE, revision=info["timestamp"], publisher_sha1=info["sha1"],
                     width=info["width"], height=info["height"], publisher_partition="unassigned",
                     source_class="unlabelled", review_against_rows=" ".join(str(i+2) for i in matches))


def build(source, target):
    files = sorted(source.glob("*.jpg"))
    if not files or target.exists():
        raise ValueError("Need local JPEGs and an unused review directory")
    index = SimilarityIndex()
    target.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=target.parent) as tmp:
        root = Path(tmp)/"review"
        (root/"images").mkdir(parents=True)
        with (root/"review.csv").open("x", encoding="utf8", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=COLUMNS + EXTRA)
            writer.writeheader()
            for path in files:
                raw, row = candidate(path, index)
                with (root/row["file"]).open("xb") as dest:
                    dest.write(raw)
                writer.writerow(row)
        make(root)
        root.rename(target)
    return len(files)


if __name__ == "__main__":
    base = Path("private/phase5")
    print(build(base/"commons", base/"quarantine/commons-review"), "pending candidates")
