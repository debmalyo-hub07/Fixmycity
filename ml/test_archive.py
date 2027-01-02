"""Small synthetic archives only. The test runner never contacts dataset hosts."""
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import csv
import unittest
from unittest.mock import patch
from zipfile import ZipFile

from PIL import Image
from .audit_archive import audit, candidates, verify, working_copy
from .data import read, SimilarityIndex
from .review_index import make


class ImportChecks(unittest.TestCase):
    def test_single_jpeg_and_animated_png(self):
        frames = [Image.new("RGB",(64,64),c) for c in ("red","green")]
        photo, animation = BytesIO(), BytesIO()
        frames[0].save(photo, "JPEG")
        frames[0].save(animation,"PNG",save_all=True,append_images=frames[1:])
        buf = BytesIO()
        with ZipFile(buf,"w") as z:
            z.writestr("photo.jpg",photo.getvalue())
            z.writestr("animation.png",animation.getvalue())
        with ZipFile(buf) as z:
            images = candidates(z)
            self.assertEqual(next(images)[2].size,(64,64))
            with self.assertRaises(ValueError):
                next(images)

    def test_index_matches_exhaustive_search(self):
        import random
        rng = random.Random(23)
        base = [rng.getrandbits(64) for _ in range(80)]
        values = [x ^ sum(1<<i for i in rng.sample(range(64),k))
                  for x in base for k in range(7)]
        index = SimilarityIndex()
        for i,h in enumerate(values):
            expected = [j for j,v in enumerate(values[:i]) if (v^h).bit_count()<=4]
            self.assertEqual(index.insert(h),expected)

    def test_incomplete_download_cannot_be_accepted(self):
        with TemporaryDirectory() as t:
            path = Path(t)/"7795975.zip"
            path.write_bytes(b"partial")
            with self.assertRaises(ValueError):
                verify(path,"7795975")
            self.assertFalse((Path(t)/"7795975-review").exists())

    def test_cannot_escape_quarantine(self):
        buf = BytesIO()
        with ZipFile(buf,"w") as z:
            z.writestr("../untrusted.png", b"fake")
        with ZipFile(buf) as z, self.assertRaises(ValueError):
            list(candidates(z))

    def test_duplicate_held_and_labels_unapproved(self):
        with TemporaryDirectory() as t:
            base = Path(t)
            image = BytesIO()
            Image.new("RGB",(64,64),color="gray").save(image,"PNG")
            with ZipFile(base/"7795975.zip","w") as z:
                z.writestr("train/positive/scene.png",image.getvalue())
                z.writestr("test/negative/other.png",image.getvalue())
                z.writestr("readme.txt",b"ignored")
            with patch("ml.audit_archive.verify",return_value="fixture"):
                report = audit(base,"7795975")
                with self.assertRaises(FileExistsError):
                    audit(base,"7795975")
            self.assertEqual(report["counts"]["cross_partition_pixels"],1)
            self.assertEqual(report["counts"]["different_class_pairs"],1)
            self.assertEqual(report["distinct_bytes"],1)
            review = base/"7795975-review"/"review.csv"
            with review.open() as f:
                rows = list(csv.DictReader(f))
            self.assertEqual(len(rows),2)
            self.assertTrue(all(r["review"]=="pending" and not r["Damaged roads"] for r in rows))
            self.assertEqual(make(review.parent),1)
            page = (review.parent/"review-1.html").read_text(encoding="utf8")
            self.assertIn('href="review-1.html#r2"',page)
            self.assertNotIn("https:",page)
            self.assertNotIn("<script",page)
            with self.assertRaisesRegex(ValueError,"conflicting"):
                working_copy(review.parent)
            rows[1]["source_class"]=rows[0]["source_class"]
            with review.open("w",newline="") as f:
                writer=csv.DictWriter(f,fieldnames=rows[0].keys())
                writer.writeheader()
                writer.writerows(rows)
            self.assertEqual(working_copy(review.parent),1)
            with (review.parent/"working.csv").open() as f:
                kept=next(csv.DictReader(f))
            self.assertEqual(kept["publisher_partition"],"test")
            self.assertEqual(kept["review"],"pending")
            with self.assertRaises(FileExistsError):
                working_copy(review.parent)
            with self.assertRaises(ValueError):
                read(review,require_all=False)
