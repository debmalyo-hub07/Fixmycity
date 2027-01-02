"""Build offline contact sheets beside a *private* archive review CSV."""
import csv
from html import escape
from pathlib import Path
import re

PAGE_SIZE = 60
HTML = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>FixMyCity · Local source review</title>
<style>
body{font:16px/1.5 system-ui;background:#f9f8ef;color:#183833;margin:3vw}
nav{display:flex;gap:16px;flex-wrap:wrap;align-items:center}
a{color:#005c55;font-weight:bold}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:18px;margin:22px 0}
article{background:white;padding:14px;border:1px solid #d5ded5;border-radius:14px;overflow-wrap:anywhere}
article:target{outline:4px solid #097461}
img{width:100%;height:174px;object-fit:contain;background:#f3f4f2}
strong{display:block}
small{color:#5e6159}
</style><body><h1>Private source review</h1>
<p>For local inspection only. Each number is a row in the original review.csv.
Open a tile for the original file. Publisher folders are hints. No item has been approved by this index.
Record decisions in a separate working copy of the CSV, preserving row order.</p>"""


def make(folder):
    folder = Path(folder)
    with (folder/"review.csv").open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        raise ValueError("Nothing to review")
    pages = (len(rows)+PAGE_SIZE-1)//PAGE_SIZE

    def link(page, text, anchor=""):
        return f'<a href="review-{page}.html{anchor}">{text}</a>'

    for page in range(1,pages+1):
        nav = f"<nav>Page {page} of {pages} " + " ".join(
            link(n,label) for n,label in ((1,"First"),(page-1,"Previous"),(page+1,"Next"),(pages,"Last"))
            if 1<=n<=pages and n!=page) + "</nav>"
        start = (page-1)*PAGE_SIZE
        items = []
        for i,r in enumerate(rows[start:start+PAGE_SIZE],start+2):
            path = r["file"]
            if not re.fullmatch(r"images/[a-f0-9]{64}\.(?:jpg|png|jpeg|webp)",path):
                raise ValueError("Expected local, content-addressed image paths")
            matches = [int(n) for n in r["review_against_rows"].split()]
            if any(n<2 or n>=i for n in matches):
                raise ValueError("Bad comparison reference")
            links = ", ".join(link((n-2)//PAGE_SIZE+1,str(n),f"#r{n}") for n in matches)
            group = escape(r["publisher_partition"]+" / "+r["source_class"])
            flags = []
            if r.get("gps_tag_present") == "True":
                flags.append("GPS tag present")
            if r.get("heldout_prefix") == "check":
                flags.append("Possible held-out sequence")
            if r.get("exact_copy_of"):
                flags.append("Exact copy")
            if r.get("recording_hint"):
                flags.append("Source group " + escape(r["recording_hint"]))
            if "object_count" in r:
                group = f'<details><summary>Publisher hint</summary>{group}</details>'
            items.append(f'<article id="r{i}"><a href="{path}"><img loading="lazy" alt="Row {i}" src="{path}"></a>'
                         f'<strong>Row {i}</strong><small>{group}</small>'
                         + (f'<div>{" · ".join(flags)}</div>' if flags else '')
                         + (f'<div>Compare with {links}</div>' if links else '') + '</article>')
        with (folder/f"review-{page}.html").open("x",encoding="utf8") as f:
            f.write(HTML+nav+"<main>"+"".join(items)+"</main>"+nav+"</body></html>")
    return pages


if __name__ == "__main__":
    print(make(Path("private/phase5/quarantine/7795975-review")), "private pages")
