"""Internal loopback inference API. No uploads logged, no category can clear safety."""
import io
import json
import os
import secrets
import threading
from pathlib import Path
from collections import deque
from time import monotonic

import cv2
import numpy as np
import onnxruntime as ort
from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from PIL import Image
from .data import LABELS, digest, picture


def build(directory=None, token=None):
    app = FastAPI(title="FixMyCity local inference",docs_url=None,redoc_url=None,openapi_url=None)
    lock = threading.BoundedSemaphore(2)
    recent = deque()
    session = None
    if directory:
        root = Path(directory)
        model = root/"baseline.onnx"
        meta = json.loads((root/"bundle.json").read_text())
        if (meta["version"]!=digest(model) or meta["labels"]!=list(LABELS)
            or len(meta["policy"])!=len(LABELS) or meta["size"] not in (64,224,320)):
            raise ValueError("Invalid model bundle")
        session = ort.InferenceSession(str(model),providers=["CPUExecutionProvider"])

    @app.middleware("http")
    async def protect(request: Request,call_next):
        from fastapi.responses import JSONResponse
        if request.url.path!="/health":
            if not token or len(token)<32 or not secrets.compare_digest(
                    request.headers.get("authorization","").encode(),("Bearer "+token).encode()):
                return JSONResponse({"error":"unauthorized"},401)
            now = monotonic()
            while recent and recent[0]<now-60:
                recent.popleft()
            if len(recent)>=60 or not lock.acquire(False):
                return JSONResponse({"error":"busy"},429)
            recent.append(now)
            try:
                response = await call_next(request)
            finally:
                lock.release()
        else:
            response = await call_next(request)
        response.headers["cache-control"]="no-store"
        return response

    @app.get("/health")
    def health():
        return {"alive":True}

    @app.get("/ready")
    @app.get("/v1/models")
    def ready():
        if not session:
            raise HTTPException(503,"No model loaded")
        return {"version":meta["version"],"fixture":meta["fixture"],"safety_ready":False}

    @app.get("/v1/categories")
    def categories():
        return {"categories":LABELS,"public_intake":False}

    @app.post("/v1/screen")
    def safety():
        raise HTTPException(503,"No validated screening model. Keep evidence pending.")

    def infer(raw,quality):
        try:
            im = picture(io.BytesIO(raw))
        except (ValueError,OSError,Image.DecompressionBombError,SyntaxError) as e:
            raise HTTPException(422,"Invalid image") from e
        if quality:
            grey = np.array(im.convert("L").resize((256,256)))
            return {"sharpness":float(cv2.Laplacian(grey,cv2.CV_64F).var()),"brightness":float(grey.mean())}
        size = meta["size"]
        rgb = np.asarray(im.resize((size,size),Image.Resampling.BILINEAR))/255.
        x = ((rgb-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype("float32")
        logits = session.run(None,{"image":x})[0].reshape(-1)
        if logits.shape!=(len(LABELS),) or not np.isfinite(logits).all():
            raise HTTPException(503,"Invalid inference")
        scores,labels = {},[]
        for name,z,p in zip(LABELS,logits,meta["policy"]):
            score = float(1/(1+np.exp(-np.clip(z/p["temperature"],-80,80))))
            scores[name]=score
            if not meta["fixture"] and p["coverage"] and p["enabled"] and score>=p["threshold"]:
                labels.append(name)
        return {"scores":scores,"suggestions":labels,"review":not labels}

    @app.post("/v1/quality")
    @app.post("/v1/classify")
    @app.post("/v1/classify-batch")
    async def classify(request: Request):
        quality = request.url.path.endswith("quality")
        if not quality:
            ready()
        count = 3 if request.url.path.endswith("batch") else 1
        if request.headers.get("transfer-encoding") or not request.headers.get("content-length","").isdigit():
            raise HTTPException(411)
        limit = 10*1024*1024
        if int(request.headers["content-length"])>limit*count+16384:
            raise HTTPException(413)
        async with request.form(max_files=count,max_fields=0) as form:
            files = form.getlist("image")
            if not 1<=len(files)<=count or len(form.multi_items())!=len(files):
                raise HTTPException(422)
            results = []
            for file in files:
                if not hasattr(file,"read"):
                    raise HTTPException(422)
                data = await file.read(limit+1)
                if len(data)>limit:
                    raise HTTPException(413)
                results.append(await run_in_threadpool(infer,data,quality))
        return {"results":results,"model":None if quality else ready()}
    return app


def create_app():
    return build(os.getenv("FMC_MODEL_DIR"),os.getenv("FMC_ML_TOKEN"))
