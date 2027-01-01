from pathlib import Path
from time import perf_counter
import json
import numpy as np
import torch
import onnxruntime as ort
from onnxruntime.quantization import CalibrationDataReader, QuantType, quantize_static
from .data import LABELS, digest
from .train import Images, restore


def export(out, sheet):
    out = Path(out)
    model,rows,c = restore(out,sheet)
    samples = Images([r for r in rows if r["split"]=="calibration"],c["size"])
    valid = Images([r for r in rows if r["split"]=="validation"],c["size"])
    def array(ds,i):
        return ds[i][0][None].numpy()
    class Reader(CalibrationDataReader):
        def __init__(self):
            self.it = iter(range(min(len(samples),100)))
        def get_next(self):
            i = next(self.it,None)
            return {"image":array(samples,i)} if i is not None else None
    fp,q = out/"baseline.onnx",out/"trial-int8.onnx"
    torch.onnx.export(model,torch.from_numpy(array(valid,0)),str(fp),opset_version=17,
                      input_names=["image"],output_names=["logits"],dynamo=False)
    quantize_static(str(fp),str(q),Reader(),weight_type=QuantType.QInt8,
                    activation_type=QuantType.QInt8,op_types_to_quantize=["Conv","Gemm"])
    report = json.loads((out/"validation.json").read_text())
    policy = [report["classes"][name] for name in LABELS]
    limit = np.array([np.log(p["threshold"]/(1-p["threshold"]))*p["temperature"] for p in policy])
    results = {}
    for path in (fp,q):
        session = ort.InferenceSession(str(path),providers=["CPUExecutionProvider"])
        def run(a):
            return session.run(None,{"image":a})[0]
        worst,changes = 0.,0
        for i in range(len(valid)):
            a = array(valid,i)
            with torch.no_grad():
                expected = model(torch.from_numpy(a)).numpy()
            actual = run(a)
            if not np.isfinite(actual).all():
                raise ValueError("Invalid export")
            worst = max(worst,float(np.abs(actual-expected).max()))
            changes += int(((actual>=limit)!=(expected>=limit)).sum())
        times = {}
        sample = array(valid,0)
        for n in (1,3):
            elapsed = []
            for _ in range(10):
                start = perf_counter()
                for _ in range(n):
                    run(sample)
                elapsed.append((perf_counter()-start)*1000)
            times[str(n)] = np.percentile(elapsed,[50,95]).tolist()
        results[path.name] = dict(max_logit_delta=worst,decision_changes=changes,
                                  bytes=path.stat().st_size,warm_ms_p50_p95=times)
        if path==fp and (worst>1e-4 or changes):
            raise ValueError("Float export diverged")
    manifest = dict(version=digest(fp),size=c["size"],fixture=c["fixture"],labels=list(LABELS),
                    policy=policy,benchmarks=results)
    (out/"bundle.json").write_text(json.dumps(manifest,indent=2))
    return results
