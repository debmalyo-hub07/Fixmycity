"""Synthetic frames only. No downloads or local datasets required."""
from collections import Counter
import csv
from io import BytesIO
from pathlib import Path
import tempfile
import unittest
from zipfile import ZipFile

from PIL import Image

from ml.data import LABELS, read
from ml.blind_review import build, reconcile, select
from ml.training_review import BRAZIL, INDIA, LITTER, hint, india_candidates, potholes, write_review

NAME = "India_000001"
BOX = ("<object><name>D40</name><bndbox><xmin>0</xmin><ymin>2</ymin>"
       "<xmax>4</xmax><ymax>7</ymax></bndbox></object>")
XML = (f"<annotation><filename>{NAME}.jpg</filename><size><width>8</width><height>8</height>"
       f"</size>{BOX}{BOX}</annotation>").encode()


class TrainingReview(unittest.TestCase):
    def test_invalid_boxes_entities_and_reference(self):
        for bad in (b"<!DOCTYPE annotation>"+XML, XML.replace(b"7", b"9"),
                    XML.replace(b"000001", b"000002"), b"\x00"+XML):
            with self.assertRaises(ValueError):
                potholes(bad, NAME+".jpg")

    def test_reject_unpaired(self):
        with ZipFile(BytesIO(), "w") as z:
            z.writestr(f"India/train/images/{NAME}.jpg", b"bad")
            with self.assertRaises(ValueError):
                list(india_candidates(z))

    def test_hints(self):
        self.assertEqual(hint(BRAZIL, Counter(patch=1)), "patch")
        self.assertIsNone(hint(BRAZIL, Counter(crack=1)))
        self.assertEqual(hint(LITTER, Counter()), "no-box")
        self.assertEqual(hint(LITTER, Counter({"trash bin": 1})), "bin")
        self.assertEqual(hint(LITTER, Counter({"trash bin": 1, "pile": 2})), "pile")

    def test_training_only_and_pending(self):
        image = BytesIO()
        Image.new("RGB", (8, 8)).save(image, format="JPEG")
        with ZipFile(BytesIO(), "w") as z:
            z.writestr(f"India/test/images/{NAME}.jpg", b"unreadable")
            z.writestr(f"India/train/images/{NAME}.jpg", image.getvalue())
            z.writestr(f"India/train/annotations/xmls/{NAME}.xml", XML)
            row, = india_candidates(z)
        self.assertEqual(row[4], 2)
        credit = {INDIA: ("https://example.org/sample", "Synthetic")}
        with tempfile.TemporaryDirectory() as d:
            target = Path(d)/"sample"
            with self.assertRaises(ValueError):
                write_review([row, (*row[:5], (2, 2), "", "")], credit, target)
            self.assertFalse(target.exists())
            summary = write_review([row, (*row[:6], "synthetic", "check")], credit, target)
            self.assertEqual(summary["stats"]["repeated_bytes"], 1)
            self.assertEqual(summary["stats"]["prefix_warnings"], 1)
            page = (target/"review-1.html").read_text(encoding="utf8")
            self.assertIn("Possible held-out sequence", page)
            self.assertIn("<details>", page)
            sheet = target/"working.csv"
            with sheet.open() as f:
                for record in csv.DictReader(f):
                    self.assertFalse(any(record[k] for k in (*LABELS, "group", "split")))
                    self.assertEqual(record["review"], "pending")
            with self.assertRaises(ValueError):
                read(sheet, require_all=False)
            with self.assertRaises(FileExistsError):
                write_review([row], credit, target)

    def test_blind_review(self):
        def sample(value, hint, group, flag):
            data = BytesIO()
            Image.new("RGB", (8, 8), (value, value, value)).save(data, format="JPEG")
            return data.getvalue(), BRAZIL, str(value), hint, 0, None, group, flag

        candidates = [sample(10, "patch", "a", "no match"), sample(80, "pothole", "b", "check"),
                      sample(130, "pothole", "a", "no match"), sample(220, "pothole", "c", "no match")]
        with tempfile.TemporaryDirectory() as d:
            source, blind = Path(d)/"source", Path(d)/"blind"
            write_review(candidates, {BRAZIL: ("https://example.org/", "Synthetic")}, source)
            with (source/"review.csv").open() as f:
                rows = list(csv.DictReader(f))
            self.assertEqual({r["source_id"] for r in select(rows)}, {"10", "220"})
            self.assertEqual(build([source], blind), 2)
            self.assertNotIn("patch", (blind/"review.csv").read_text())
            self.assertEqual(len(reconcile(blind)), 8)
            for name, value in (("first.csv", "0"), ("second.csv", "1")):
                path = blind/name
                with path.open() as f:
                    entries = list(csv.reader(f))
                entries[1][-4:] = [value, "0", "0", "1"]
                with path.open("w", newline="") as f:
                    csv.writer(f).writerows(entries)
            flags = reconcile(blind)
            self.assertIn((2, "Potholes", "disagreement"), flags)
            self.assertIn((2, "visible_personal_data", "privacy review"), flags)
            with self.assertRaises(FileExistsError):
                build([source], blind)
