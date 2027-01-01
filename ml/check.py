"""No network, credentials, personal data or pretrained downloads."""
from pathlib import Path
import sys
import math
import torch
from .data import fixtures, read
from .train import ARCH, fit, objective, restore, predict
from .evaluate import evaluate, experiments, metrics
from .export import export
from .test_api import client

torch.set_num_threads(2)
root = Path(sys.argv[2])
sheet = root/"examples.csv"
args = dict(fixture=True,epochs=2,batch=8,size=64)
if sys.argv[1]=="start":
    fixtures(root)
    logits = torch.tensor([[0.,500.,-500.]],requires_grad=True)
    y = torch.tensor([[1.,-1.,-1.]])
    loss = objective(logits,y)
    assert math.isclose(loss.item(),math.log(2),abs_tol=1e-6)
    loss.backward()
    assert logits.grad.tolist()==[[-.5,0.,0.]]
    assert objective(logits,torch.full_like(y,-1)) is None
    assert torch.isfinite(objective(logits,torch.tensor([[0,0,1]])))
    m = metrics([1]*12+[0]*2,[1]*8+[0]*4+[1]*2,.5)
    assert m["precision"]==.8 and m["recall"]==8/12 and m["f1"]==16/22
    fit(sheet,root/"resume",stop_after=1,**args)
else:
    fit(sheet,root/"resume",**args)
    for arch in ARCH:
        fit(sheet,root/arch,arch,**args)
        evaluate(root/arch,sheet)
    a,rows,_ = restore(root/ARCH[0],sheet)
    b,_,_ = restore(root/"resume",sheet)
    torch.testing.assert_close(predict(a,rows,64),predict(b,rows,64))
    experiments(root/ARCH[0],sheet)
    evaluate(root/ARCH[0],sheet,final=True)
    print("Synthetic export only",export(root/ARCH[0],sheet))
    import json
    with torch.no_grad():
        zero = a(torch.zeros(1,3,64,64))[0].tolist()
    (root/ARCH[0]/"zero.json").write_text(json.dumps(zero))
    with client(root/ARCH[0]) as api:
        file = ("image",("test.png",(root/"0.png").read_bytes(),"image/png"))
        for n in (1,3):
            path = "/v1/classify" if n==1 else "/v1/classify-batch"
            reply = api.post(path,files=[file]*n)
            assert reply.status_code==200 and len(reply.json()["results"])==n
            assert all(x["review"] and not x["suggestions"] for x in reply.json()["results"])
        assert api.post("/v1/classify-batch",files=[file]*4).status_code>=400
    print("Synthetic restart, candidate architectures, export and API checks passed")
