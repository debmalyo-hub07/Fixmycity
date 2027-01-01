import unittest
import tempfile
from pathlib import Path
import secrets
from fastapi.testclient import TestClient
from .data import fixtures, read, eligible_private
from .service import build


def client(directory=None):
    secret = secrets.token_hex(24)
    return TestClient(build(directory,secret),headers={"Authorization":"Bearer "+secret})


class Evidence(unittest.TestCase):
    def test_eligibility(self):
        self.assertEqual(eligible_private([dict(id=1,consent=True,redacted=True,reviewed=True),
            dict(id=2,consent=True,redacted=True,reviewed=True,withdrawn=True),dict(id=3)]),[1])

    def test_fixture_boundaries(self):
        with tempfile.TemporaryDirectory() as path:
            sheet = fixtures(Path(path))
            self.assertEqual(len(read(sheet,True)),48)
            with self.assertRaises(ValueError):
                read(sheet)
            data = (Path(path)/"0.png").read_bytes()
            (Path(path)/"0.png").write_bytes(b"changed")
            with self.assertRaises(ValueError):
                read(sheet,True)
            with client() as api:
                self.assertEqual(api.get("/ready",headers={"Authorization":"bad"}).status_code,401)
                self.assertEqual(api.get("/health").status_code,200)
                self.assertEqual(api.post("/v1/screen").status_code,503)
                self.assertEqual(api.post("/v1/classify").status_code,503)
                self.assertEqual(api.post("/v1/quality",files={"image":b"bad"}).status_code,422)
                self.assertEqual(api.post("/v1/quality",files={"image":data}).status_code,200)
