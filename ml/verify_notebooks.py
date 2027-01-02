"""Validate clean notebook structure. Run only trusted repository notebooks in disposable CI."""
import os
from pathlib import Path
import sys
import nbformat

paths = sorted(Path("ml/notebooks").glob("*.ipynb"))
assert len(paths)==4
for path in paths:
    nb = nbformat.read(path,as_version=4)
    nbformat.validate(nb)
    scope = {}
    for cell in nb.cells:
        if cell.cell_type!="code":
            continue
        assert not cell.outputs and cell.execution_count is None
        code = compile(cell.source,str(path),"exec")
        if "--exercise" in sys.argv:
            if os.environ.get("GITHUB_ACTIONS")!="true":
                raise RuntimeError("Use disposable CI for notebook execution.")
            exec(code,scope)
            assert scope["FIXTURE"] and not scope["USE_FREE_DRIVE"] and not scope["COLAB"]
    print(path.name,"verified")
