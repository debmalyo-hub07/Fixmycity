"""Reproducible head training followed by optional low-rate fine tuning."""
from pathlib import Path
import random
import json
import platform
import importlib.metadata as packages
import numpy as np
import torch
from torch import nn
from torch.utils.data import DataLoader, Dataset
from torchvision import models, transforms as T
from .data import LABELS, picture, read, snapshot

ARCH = ("mobilenet_v3_small", "mobilenet_v3_large", "efficientnet_b0")
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"


def objective(logits, targets, weight=None):
    mask = targets >= 0
    if not mask.any():
        return None
    loss = nn.functional.binary_cross_entropy_with_logits(
        logits, targets.clamp_min(0).float(), reduction="none", pos_weight=weight)
    return loss[mask].mean()


def make(arch, pretrained=False):
    if arch not in ARCH:
        raise ValueError("Unknown architecture")
    model = models.get_model(arch, weights="DEFAULT" if pretrained else None)
    model.classifier[-1] = nn.Linear(model.classifier[-1].in_features, len(LABELS))
    return model


class Images(Dataset):
    def __init__(self, rows, size, augment=False):
        self.rows = rows
        self.transform = T.Compose([T.Resize((size, size))] +
            ([T.RandomHorizontalFlip(), T.ColorJitter(.15, .15, .1)] if augment else []) +
            [T.ToTensor(), T.Normalize((.485,.456,.406),(.229,.224,.225))])

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, i):
        r = self.rows[i]
        return self.transform(picture(r["path"])), torch.tensor(r["y"], dtype=torch.float32)


@torch.no_grad()
def predict(model, rows, size, batch=16, features=False):
    model.eval()
    outputs = []
    for x, _ in DataLoader(Images(rows, size), batch_size=batch):
        x = x.to(next(model.parameters()).device)
        result = model.avgpool(model.features(x)).flatten(1) if features else model(x)
        outputs.append(result.cpu())
    return torch.cat(outputs)


def save(path, state):
    temp = path.with_suffix(".part")
    torch.save(state, temp)
    temp.replace(path)


def fit(sheet, out, arch=ARCH[0], *, fixture=False, weights_reviewed=False,
        epochs=30, batch=16, size=224, weighted=False, tune=True, stop_after=None):
    if not fixture and not weights_reviewed:
        raise ValueError("First review source, pretrained weight terms and training scope")
    if not 0 < epochs <= 30 or batch < 2:
        raise ValueError("Use 1–30 epochs and a batch of at least two")
    rows = read(sheet, fixture)
    train = [r for r in rows if r["split"] == "train"]
    valid = [r for r in rows if r["split"] == "validation"]
    y = torch.tensor([r["y"] for r in train])
    pos, neg = (y == 1).sum(0), (y == 0).sum(0)
    supported = ((pos > 0) & (neg > 0)).tolist()
    if not any(supported) or len(train) < 2:
        raise ValueError("Need both outcomes for a trainable label")
    w = (neg/pos.clamp_min(1)).clamp(.1,10).to(DEVICE) if weighted else None
    config = dict(arch=arch, fixture=fixture, size=size, epochs=epochs, batch=batch,
                  weighted=weighted, tune=tune, labels=list(LABELS), manifest=snapshot(rows),
                  supported=supported, seed=25031, python=platform.python_version(),
                  versions={p:packages.version(p) for p in ("torch","torchvision","pillow","numpy")})
    out = Path(out)
    out.mkdir(exist_ok=True, parents=True)
    last = out/"last.pt"
    torch.manual_seed(config["seed"])
    random.seed(config["seed"])
    np.random.seed(config["seed"])
    model = make(arch, not fixture and not last.exists()).to(DEVICE)
    model.requires_grad_(False)
    model.classifier.requires_grad_(True)
    tail = model.features[-2:]
    opt = torch.optim.AdamW([{"params":model.classifier.parameters(),"lr":1e-3},
                             {"params":tail.parameters(),"lr":1e-4}], weight_decay=1e-4)
    schedule = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=epochs)
    start, best, patience = 0, float("inf"), 0
    if last.exists():
        state = torch.load(last, map_location="cpu", weights_only=True)
        if state["config"] != config:
            raise ValueError("Changed configuration or manifest. Use another run directory.")
        model.load_state_dict(state["model"])
        opt.load_state_dict(state["optimizer"])
        schedule.load_state_dict(state["schedule"])
        start, best, patience = state["epoch"], state["best"], state["patience"]
        torch.set_rng_state(state["cpu"])
        random.setstate(state["random"])
        if DEVICE == "cuda" and state["cuda"] is not None:
            torch.cuda.set_rng_state_all(state["cuda"])
    (out/"config.json").write_text(json.dumps(config, indent=2))
    loader = DataLoader(Images(train, size, True), batch_size=batch, shuffle=True)
    eligible = torch.tensor(supported)
    val_y = torch.tensor([r["y"] for r in valid])
    val_y[:, ~eligible] = -1
    for epoch in range(start, epochs):
        if patience >= 5:
            break
        model.eval()
        model.classifier.train()
        if tune and epoch >= min(3, epochs//2):
            tail.requires_grad_(True)
        for x, target in loader:
            target[:, ~eligible] = -1
            opt.zero_grad(set_to_none=True)
            loss = objective(model(x.to(DEVICE)), target.to(DEVICE), w)
            if loss is not None:
                if not torch.isfinite(loss):
                    raise ArithmeticError("Nonfinite training loss")
                loss.backward()
                opt.step()
        schedule.step()
        value = objective(predict(model, valid, size, batch), val_y)
        if value is None or not torch.isfinite(value):
            raise ValueError("Need finite validation loss on supported labels")
        improved = value.item() < best
        patience = 0 if improved else patience+1
        best = min(best, value.item())
        checkpoint = dict(config=config, model=model.state_dict(), epoch=epoch+1, best=best,
                          patience=patience, optimizer=opt.state_dict(), schedule=schedule.state_dict(),
                          cpu=torch.get_rng_state(), random=random.getstate(),
                          cuda=torch.cuda.get_rng_state_all() if DEVICE=="cuda" else None)
        if improved:
            save(out/"best.pt", {"config":config,"model":model.state_dict()})
        save(last, checkpoint)
        print(arch, epoch+1, "validation loss", round(value.item(),5))
        if stop_after and epoch+1 >= stop_after:
            break
    return best


def restore(out, sheet):
    state = torch.load(Path(out)/"best.pt", map_location="cpu", weights_only=True)
    c = state["config"]
    rows = read(sheet, c["fixture"])
    if c["manifest"] != snapshot(rows):
        raise ValueError("Changed evaluation data")
    model = make(c["arch"])
    model.load_state_dict(state["model"])
    return model.eval(), rows, c
