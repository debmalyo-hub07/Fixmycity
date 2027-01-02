"""Synthetic local records only."""
import csv
import tempfile
import unittest

import hashlib
import json
from pathlib import Path
from PIL import Image
from ml.commons import LICENSE, build
from ml.compare_batches import compare, save
from ml.data import LABELS, read


class CommonsTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.dest = self.root/"output"
        self.photo = self.root/"42.jpg"
        exif = Image.Exif()
        exif[274] = 6
        Image.new("RGB", (20, 10)).save(self.photo, exif=exif)
        raw = self.photo.read_bytes()
        fields = dict(Artist="<span>Fixture &amp; Co</span>", Credit="Own work",
                      License="cc-by-4.0", LicenseShortName="CC BY 4.0", LicenseUrl=LICENSE)
        self.info = dict(descriptionurl="https://commons.wikimedia.org/wiki/File:Fixture.jpg",
                         url="https://upload.wikimedia.org/wikipedia/commons/example.jpg",
                         width=10, height=20, timestamp="2025-01-01T00:00:00Z",
                         size=len(raw), mime="image/jpeg",
                         sha1=hashlib.sha1(raw, usedforsecurity=False).hexdigest(),
                         extmetadata={k: {"value": v} for k, v in fields.items()})

    def write(self, number=42):
        data = dict(pageid=number, ns=6, imageinfo=[self.info])
        (self.root/f"item-{number}.json").write_text(json.dumps(data))

    def test_pending_and_preserved(self):
        self.write()
        self.assertEqual(build(self.root, self.dest), 1)
        sheet = self.dest/"review.csv"
        with sheet.open() as f:
            row, = csv.DictReader(f)
        self.assertEqual(row["creator"], "Fixture & Co")
        self.assertEqual((self.dest/row["file"]).read_bytes(), self.photo.read_bytes())
        self.assertTrue(all(row[k] == "pending" for k in ("review", "privacy", "rights")))
        self.assertFalse(any(row[k] for k in LABELS))
        with self.assertRaises(ValueError):
            read(sheet, require_all=False)
        with self.assertRaises(ValueError):
            build(self.root, self.dest)

    def test_compare_across_batches(self):
        self.write()
        names = ["commons-review", "commons-b-review", "commons-c-review"]
        for name in names[:2]:
            build(self.root, self.root/name)
        exif = Image.Exif()
        exif[34853] = {1: "N"}
        Image.new("RGB", (10, 20), "white").save(self.photo, exif=exif)
        raw = self.photo.read_bytes()
        self.info.update(size=len(raw), sha1=hashlib.sha1(raw, usedforsecurity=False).hexdigest())
        self.write()
        build(self.root, self.root/names[2])
        self.assertEqual(save(self.root, names), 3)
        report = (self.root/"batch-comparison.csv").read_text()
        self.assertNotIn("Fixture", report)
        a, b, c = csv.DictReader(report.splitlines())
        self.assertEqual(b["exact_copy_of"], a["reference"])
        self.assertFalse(b["similar_to"])
        self.assertEqual(c["similar_to"].split(), [a["reference"], b["reference"]])
        self.assertEqual(c["credit_group"], a["credit_group"])
        self.assertEqual([a["gps_tag_present"], c["gps_tag_present"]], ["False", "True"])
        with self.assertRaises(FileExistsError):
            save(self.root, names)
        for invalid in (names[:1], names[:1]*2, [names[0], "../commons-review"]):
            with self.assertRaises(ValueError):
                compare(self.root, invalid)
        next((self.root/names[0]/"images").glob("*.jpg")).write_bytes(b"modified")
        with self.assertRaisesRegex(ValueError, "modified"):
            compare(self.root, names)

    def test_denials_leave_no_sheet(self):
        fields = self.info["extmetadata"]
        for key, bad in (("LicenseUrl", LICENSE+"other"), ("Artist", "<b>=formula</b>"),
                         ("Credit", "repost"), ("Restrictions", "restricted")):
            original = fields.get(key)
            fields[key] = {"value": bad}
            self.write()
            with self.assertRaises(ValueError):
                build(self.root, self.dest)
            self.assertFalse(self.dest.exists())
            if original:
                fields[key] = original
            else:
                del fields[key]
        self.write()
        self.write(43)
        (self.root/"43.jpg").write_bytes(self.photo.read_bytes())
        with self.assertRaises(FileExistsError):
            build(self.root, self.dest)
        self.assertFalse(self.dest.exists())
        self.photo.write_bytes(b"changed")
        with self.assertRaisesRegex(ValueError, "Transfer mismatch"):
            build(self.root, self.dest)
