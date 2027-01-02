"""Exercise the offline audits using in-memory synthetic annotations."""
import io
import json
import unittest
import zipfile
from ml.source_audit import brazil, litter, road_inventory


def fixture(items, category):
    return json.dumps({
        "images": [{"id": key, "file_name": name} for key, name in items],
        "categories": [{"id": 1, "name": category}],
        "annotations": [{"id": i, "category_id": 1, "image_id": items[0][0]} for i in (1, 2)]
    })


class SourceAudit(unittest.TestCase):
    def test_road_inventory(self):
        lines = ["---train", "A_01.jpg", "A_01.xml", "---test", "A_02.jpg"]
        self.assertEqual(road_inventory(lines), {"A/train": 1, "A/test": 1})
        for bad in (lines[:2], lines + ["A_02.xml"], lines + ["A_02.jpg"]):
            with self.assertRaises(ValueError):
                road_inventory(bad)

    def test_recordings_and_counts(self):
        rows = {}
        with zipfile.ZipFile(io.BytesIO(), "w") as z:
            for i, split in enumerate(("train", "val", "test"), 1):
                rows[i] = dict(split=split, recording=str(i), potholes="2", patches="0", crack_polygons="0")
                z.writestr(f"annotations/{split}_coco.json",
                           fixture([(i, f"images/{split}/{i:06d}.jpg")], "pothole"))
            self.assertEqual(brazil(z, rows)["train"]["positive_frames"], 1)
            rows[2]["potholes"] = "1"
            with self.assertRaisesRegex(ValueError, "count"):
                brazil(z, rows)
            rows[2].update(recording="1", potholes="2")
            with self.assertRaisesRegex(ValueError, "Recording"):
                brazil(z, rows)

    def test_piles(self):
        for repeat, mismatch in ((False, False), (True, False), (False, True)):
            with zipfile.ZipFile(io.BytesIO(), "w") as z:
                folder = "annotations/10_class_splits/"
                all_rows = dict(images=[], annotations=[], categories=[dict(id=1, name="pile")])
                for i, split in enumerate(("train", "val", "test"), 1):
                    row = json.loads(fixture([(i, f"scene_{1 if repeat else i}.jpg")], "pile"))
                    z.writestr(folder+f"annotations_{split}.json", json.dumps(row))
                    all_rows["images"].extend(row["images"])
                    for box in row["annotations"]:
                        box["id"] += 2*i
                        all_rows["annotations"].append(box)
                if mismatch:
                    all_rows["annotations"].pop()
                z.writestr(folder+"annotations_all.json", json.dumps(all_rows))
                if repeat or mismatch:
                    with self.assertRaisesRegex(ValueError, "shared" if repeat else "disagree"):
                        litter(z)
                else:
                    totals, overlap = litter(z)
                    self.assertEqual(overlap, 1)
                    self.assertEqual(totals["train"], dict(frames=1, boxes=2, positive_frames=1))
