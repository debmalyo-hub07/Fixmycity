from pathlib import Path
import json
import numpy as np
from scipy.special import expit
from scipy.optimize import minimize_scalar
from sklearn.metrics import average_precision_score
from sklearn.cluster import DBSCAN
from sklearn.linear_model import LogisticRegression
from .data import LABELS, fingerprint, picture
from .train import restore, predict


def metrics(y, p, threshold):
    y, p = np.asarray(y), np.asarray(p)
    known = y >= 0
    y, p = y[known], p[known]
    positive, actual = p >= threshold, y == 1
    tp = int((positive & actual).sum())
    fp = int((positive & ~actual).sum())
    fn = int((~positive & actual).sum())
    ratio = lambda n,d: n/d if d else None
    return dict(known=len(y), tp=tp, fp=fp, fn=fn, tn=len(y)-tp-fp-fn,
                precision=ratio(tp,tp+fp), recall=ratio(tp,tp+fn), f1=ratio(2*tp,2*tp+fp+fn),
                average_precision=float(average_precision_score(y,p)) if len(set(y))==2 else None,
                brier=float(np.mean((p-y)**2)) if len(y) else None,
                review_rate=float((~positive).mean()) if len(y) else None)


def choose(y, logits, cal_y, cal_logits):
    ok = cal_y >= 0
    temperature = 1.
    if all((cal_y==k).sum() >= 10 for k in (0,1)):
        def loss(t):
            z = cal_logits[ok]/t
            return np.mean(np.logaddexp(0,z)-cal_y[ok]*z)
        temperature = float(minimize_scalar(loss, bounds=(.25,5), method="bounded").x)
    p = expit(logits/temperature)
    scores = [(metrics(y,p,t)["f1"] or 0, float(t)) for t in np.linspace(.05,.95,91)]
    return temperature, max(scores)[1]


def evaluate(out, sheet, final=False):
    model, rows, c = restore(out,sheet)
    def partition(name):
        part = [r for r in rows if r["split"]==name]
        return np.array([r["y"] for r in part]),predict(model,part,c["size"]).numpy(),part
    y,z,_ = partition("validation")
    cy,cz,_ = partition("calibration")
    policies = [choose(y[:,i],z[:,i],cy[:,i],cz[:,i]) for i in range(len(LABELS))]
    ty,tz,part = partition("test" if final else "validation")
    report = {"fixture":c["fixture"],"split":"test" if final else "validation","classes":{}}
    f1s, pooled = [], []
    for i,name in enumerate(LABELS):
        t,threshold = policies[i]
        prob = expit(tz[:,i]/t)
        result = metrics(ty[:,i],prob,threshold)
        covered = c["supported"][i] and all(len(set(v[v>=0]))==2 for v in (y[:,i],ty[:,i]))
        if covered:
            f1s.append(result["f1"])
            pooled.append(result)
        by_source = {}
        for capture in sorted(set(r["capture"] for r in part)):
            subset = [r["capture"]==capture for r in part]
            by_source[capture] = metrics(ty[subset,i],prob[subset],threshold)
        report["classes"][name] = dict(result, temperature=t, threshold=threshold,
            coverage=covered, enabled=False, by_capture=by_source)
    report["macro_f1"] = sum(f1s)/len(f1s) if f1s else None
    a,b,d = (sum(m[k] for m in pooled) for k in ("tp","fp","fn"))
    report["micro_f1"] = 2*a/(2*a+b+d) if 2*a+b+d else None
    (Path(out)/(report["split"]+".json")).write_text(json.dumps(report,indent=2,allow_nan=False))
    return report


def experiments(out,sheet):
    """Training pool only. Compare candidate pairs and equal-budget label queries."""
    model,rows,c = restore(out,sheet)
    train = [r for r in rows if r["split"]=="train"]
    x = predict(model,train,c["size"],features=True).numpy()
    groups = DBSCAN(metric="cosine",eps=.05,min_samples=2).fit_predict(x)
    h = [fingerprint(picture(r["path"])) for r in train]
    pairs = {"hash":[0,0,0],"embedding":[0,0,0]}
    for i,r in enumerate(train):
        for j in range(i):
            same = r["group"]==train[j]["group"]
            for k,match in (("hash",(h[i]^h[j]).bit_count()<=4),
                            ("embedding",groups[i]>=0 and groups[i]==groups[j])):
                if match or same:
                    pairs[k][0 if match and same else 1 if match else 2]+=1
    # Hide pool labels from a fresh, untrained-on-pool feature extractor.
    # Fixed color histograms avoid using the fully supervised embedding for selection.
    vectors = []
    for r in train:
        im = np.asarray(picture(r["path"]).resize((64,64)))
        vectors.append(np.concatenate([np.histogram(im[:,:,k],16,(0,256))[0]/4096 for k in range(3)]))
    x = np.array(vectors)
    scores = {}
    rng = np.random.default_rng(42)
    for i,name in enumerate(LABELS):
        y = np.array([r["y"][i] for r in train])
        unique = list({r["group"]:j for j,r in enumerate(train) if y[j]>=0}.values())
        ids = rng.permutation(unique)
        seed,pool,hold = np.array_split(ids,3)
        if len(seed)<4 or len(set(y[seed]))<2 or len(set(y[hold]))<2:
            scores[name] = "insufficient groups"
            continue
        fit = lambda ix: LogisticRegression().fit(x[ix],y[ix])
        uncertainty = np.abs(fit(seed).predict_proba(x[pool])[:,1]-.5)
        budget = len(pool)//2
        scores[name] = {"budget":budget}
        for method,ix in [("uncertain",pool[uncertainty.argsort()[:budget]]),("random",pool[:budget])]:
            probs = fit(np.r_[seed,ix]).predict_proba(x[hold])[:,1]
            scores[name][method] = metrics(y[hold],probs,.5)
    result = {"duplicate_tp_fp_fn":pairs,"active_learning":scores,"fixture":c["fixture"]}
    (Path(out)/"experiments.json").write_text(json.dumps(result,indent=2))
    return result
