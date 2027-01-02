"""Synthetic local records only."""
import csv
import tempfile
import unittest

import hashlib
import json
from pathlib import Path
from PIL import Image
from ml.commons import LICENSE, build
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
