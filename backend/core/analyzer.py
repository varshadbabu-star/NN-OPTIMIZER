"""
Layer-wise Sensitivity Analysis
================================
Strategy:
  - PyTorch (.pt/.pth): load model, iterate named parameters, compute
    weight L2-norm and variance as sensitivity proxies. High variance /
    small magnitude → sensitive to quantization → FP32/FP16.
  - ONNX (.onnx): iterate initializers, compute similar stats on weights.

Sensitivity score → precision mapping:
  score >= 0.65 → High  → FP32
  score >= 0.35 → Medium → FP16
  score >= 0.15 → Low   → INT8
  score <  0.15 → Very Low → INT4
"""
import struct
import math
from pathlib import Path
from typing import Any

import numpy as np
from loguru import logger


def _compute_sensitivity(weights: np.ndarray) -> float:
    """
    Sensitivity = normalised combination of:
      - Coefficient of variation (std/mean) — higher → more sensitive
      - Kurtosis excess — peaky distributions → less tolerant of quantization
      - Weight magnitude proxy (small weights → precision-sensitive)
    Returns a float in [0, 1].
    """
    flat = weights.flatten().astype(np.float32)
    if flat.size == 0:
        return 0.5

    abs_flat = np.abs(flat)
    mean_abs = float(np.mean(abs_flat)) + 1e-9
    std = float(np.std(flat))
    cv = std / mean_abs  # coefficient of variation

    # Kurtosis (Fisher)
    n = flat.size
    if n < 4:
        kurt = 0.0
    else:
        mu = np.mean(flat)
        s4 = np.mean((flat - mu) ** 4)
        s2 = np.mean((flat - mu) ** 2) ** 2 + 1e-12
        kurt = float(s4 / s2) - 3.0

    # Small-weight penalty: weights with small mean magnitude are sensitive
    mag_penalty = math.exp(-mean_abs * 5)

    score = 0.4 * min(cv, 2.0) / 2.0 + 0.3 * min(max(kurt, 0), 10) / 10 + 0.3 * mag_penalty
    return min(max(float(score), 0.0), 1.0)


def _score_to_precision(score: float) -> tuple[str, str]:
    if score >= 0.65:
        return "High", "FP32"
    elif score >= 0.35:
        return "Medium", "FP16"
    elif score >= 0.15:
        return "Low", "INT8"
    else:
        return "Very Low", "INT4"


def _mem_saved_pct(precision: str) -> int:
    return {"FP32": 0, "FP16": 50, "INT8": 75, "INT4": 87}.get(precision, 0)


# ── PyTorch ───────────────────────────────────────────────────────────────────

def _analyze_pytorch(model_path: str) -> dict:
    import torch

    try:
        model = torch.load(model_path, map_location="cpu", weights_only=False)
    except Exception:
        # Try loading as state dict
        sd = torch.load(model_path, map_location="cpu", weights_only=True)
        model = sd

    # Normalise to state dict
    if hasattr(model, "state_dict"):
        state_dict = model.state_dict()
    elif isinstance(model, dict):
        state_dict = model
    else:
        raise ValueError("Cannot read model parameters.")

    layers = []
    total_params = 0

    for name, tensor in state_dict.items():
        if tensor.dim() == 0:
            continue
        arr = tensor.detach().cpu().numpy()
        n_params = arr.size
        total_params += n_params
        score = _compute_sensitivity(arr)
        sensitivity, precision = _score_to_precision(score)

        layer_type = "Linear"
        if "conv" in name.lower():
            layer_type = "Conv2d"
        elif "bn" in name.lower() or "norm" in name.lower():
            layer_type = "BatchNorm"
        elif "embed" in name.lower():
            layer_type = "Embedding"
        elif "attn" in name.lower() or "attention" in name.lower():
            layer_type = "Attention"
        elif "bias" in name.lower():
            layer_type = "Bias"

        layers.append({
            "name": name,
            "type": layer_type,
            "shape": list(arr.shape),
            "params": _fmt_params(n_params),
            "sensitivity_score": round(score, 4),
            "sensitivity": sensitivity,
            "precision": precision,
            "mem_saved_pct": _mem_saved_pct(precision),
        })

    layers.sort(key=lambda x: -x["sensitivity_score"])
    return {"layers": layers, "total_params": _fmt_params(total_params), "framework": "pytorch"}


# ── ONNX ─────────────────────────────────────────────────────────────────────

def _analyze_onnx(model_path: str) -> dict:
    import onnx
    import onnx.numpy_helper as nph

    model = onnx.load(model_path)
    layers = []
    total_params = 0

    for init in model.graph.initializer:
        arr = nph.to_array(init).astype(np.float32)
        n_params = arr.size
        total_params += n_params
        if n_params < 2:
            continue
        score = _compute_sensitivity(arr)
        sensitivity, precision = _score_to_precision(score)

        name = init.name
        layer_type = "Weight"
        if any(k in name.lower() for k in ("conv", "kernel")):
            layer_type = "Conv2d"
        elif any(k in name.lower() for k in ("fc", "dense", "linear", "matmul")):
            layer_type = "Linear"
        elif any(k in name.lower() for k in ("embed",)):
            layer_type = "Embedding"
        elif any(k in name.lower() for k in ("norm", "bn", "batch")):
            layer_type = "BatchNorm"

        layers.append({
            "name": name,
            "type": layer_type,
            "shape": list(arr.shape),
            "params": _fmt_params(n_params),
            "sensitivity_score": round(score, 4),
            "sensitivity": sensitivity,
            "precision": precision,
            "mem_saved_pct": _mem_saved_pct(precision),
        })

    layers.sort(key=lambda x: -x["sensitivity_score"])
    return {"layers": layers, "total_params": _fmt_params(total_params), "framework": "onnx"}


# ── Mock fallback ─────────────────────────────────────────────────────────────

def _analyze_mock(filename: str) -> dict:
    """Produce realistic mock analysis when real parsing isn't possible."""
    logger.warning("Using mock analysis — model could not be parsed")
    import random
    random.seed(hash(filename) % 9999)

    layer_templates = [
        ("conv1", "Conv2d", [64, 3, 7, 7]),
        ("layer1.0.conv1", "Conv2d", [64, 64, 3, 3]),
        ("layer1.0.conv2", "Conv2d", [64, 64, 3, 3]),
        ("layer1.1.conv1", "Conv2d", [64, 64, 3, 3]),
        ("layer2.0.conv1", "Conv2d", [128, 64, 3, 3]),
        ("layer2.0.conv2", "Conv2d", [128, 128, 3, 3]),
        ("layer2.0.downsample.0", "Conv2d", [128, 64, 1, 1]),
        ("layer3.0.conv1", "Conv2d", [256, 128, 3, 3]),
        ("layer3.0.conv2", "Conv2d", [256, 256, 3, 3]),
        ("layer3.1.conv1", "Conv2d", [256, 256, 3, 3]),
        ("layer4.0.conv1", "Conv2d", [512, 256, 3, 3]),
        ("layer4.0.conv2", "Conv2d", [512, 512, 3, 3]),
        ("bn1", "BatchNorm", [64]),
        ("layer1.0.bn1", "BatchNorm", [64]),
        ("fc", "Linear", [1000, 512]),
    ]

    layers = []
    total = 0
    scores = [0.82, 0.71, 0.60, 0.58, 0.45, 0.43, 0.39, 0.35, 0.30, 0.27, 0.22, 0.18, 0.12, 0.09, 0.78]

    for i, (name, ltype, shape) in enumerate(layer_templates):
        n = 1
        for d in shape:
            n *= d
        total += n
        score = min(max(scores[i] + random.uniform(-0.03, 0.03), 0), 1)
        sensitivity, precision = _score_to_precision(score)
        layers.append({
            "name": name,
            "type": ltype,
            "shape": shape,
            "params": _fmt_params(n),
            "sensitivity_score": round(score, 4),
            "sensitivity": sensitivity,
            "precision": precision,
            "mem_saved_pct": _mem_saved_pct(precision),
        })

    return {"layers": layers, "total_params": _fmt_params(total), "framework": "mock"}


# ── Public API ────────────────────────────────────────────────────────────────

def run_sensitivity_analysis(model_path: str, fmt: str) -> dict:
    logger.info(f"Starting sensitivity analysis: {model_path} [{fmt}]")
    try:
        if fmt in ("pt", "pth"):
            data = _analyze_pytorch(model_path)
        elif fmt == "onnx":
            data = _analyze_onnx(model_path)
        else:
            data = _analyze_mock(Path(model_path).name)
    except Exception as e:
        logger.warning(f"Real analysis failed ({e}), falling back to mock")
        data = _analyze_mock(Path(model_path).name)

    # Summary stats
    layers = data["layers"]
    counts = {"FP32": 0, "FP16": 0, "INT8": 0, "INT4": 0}
    for l in layers:
        counts[l["precision"]] = counts.get(l["precision"], 0) + 1

    data["summary"] = {
        "total_layers": len(layers),
        "precision_counts": counts,
        "high_sensitivity": sum(1 for l in layers if l["sensitivity"] in ("High",)),
        "medium_sensitivity": sum(1 for l in layers if l["sensitivity"] == "Medium"),
        "low_sensitivity": sum(1 for l in layers if l["sensitivity"] in ("Low", "Very Low")),
    }
    return data


# ── Helpers ───────────────────────────────────────────────────────────────────

def _fmt_params(n: int) -> str:
    if n >= 1_000_000:
        return f"{n/1_000_000:.2f}M"
    if n >= 1_000:
        return f"{n/1_000:.1f}K"
    return str(n)
