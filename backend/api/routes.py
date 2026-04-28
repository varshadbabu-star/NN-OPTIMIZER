"""
API Routes: upload-model, analyze, optimize, results
"""
import uuid
import asyncio
from pathlib import Path
from typing import Optional

import aiofiles
from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.responses import JSONResponse
from loguru import logger
from pydantic import BaseModel

from core.analyzer import run_sensitivity_analysis
from core.optimizer import run_optimization
from utils.storage import UPLOAD_DIR, RESULTS_DIR, job_store

router = APIRouter()

# ── Schemas ───────────────────────────────────────────────────────────────────

class PrecisionOverride(BaseModel):
    layer_name: str
    precision: str  # FP32 | FP16 | INT8 | INT4

class OptimizeRequest(BaseModel):
    job_id: str
    overrides: Optional[list[PrecisionOverride]] = []


# ── Upload ────────────────────────────────────────────────────────────────────

@router.post("/upload-model")
async def upload_model(file: UploadFile = File(...)):
    """Accept .pt / .pth / .onnx files and persist to disk."""
    allowed = {".pt", ".pth", ".onnx"}
    suffix = Path(file.filename).suffix.lower()
    if suffix not in allowed:
        raise HTTPException(400, f"Unsupported format '{suffix}'. Use {allowed}")

    job_id = str(uuid.uuid4())
    dest = UPLOAD_DIR / f"{job_id}{suffix}"

    async with aiofiles.open(dest, "wb") as f:
        while chunk := await file.read(1024 * 1024):
            await f.write(chunk)

    file_size = dest.stat().st_size
    job_store[job_id] = {
        "job_id": job_id,
        "filename": file.filename,
        "path": str(dest),
        "format": suffix.lstrip("."),
        "file_size_mb": round(file_size / 1024 / 1024, 3),
        "status": "uploaded",
        "analysis": None,
        "results": None,
    }
    logger.info(f"Uploaded [{job_id}] {file.filename} ({file_size} bytes)")
    return {"job_id": job_id, "filename": file.filename, "size_mb": job_store[job_id]["file_size_mb"]}


# ── Analyze ───────────────────────────────────────────────────────────────────

@router.post("/analyze")
async def analyze(payload: dict):
    """Run layer-wise sensitivity analysis on an uploaded model."""
    job_id = payload.get("job_id")
    if not job_id or job_id not in job_store:
        raise HTTPException(404, "Job not found. Upload a model first.")

    job = job_store[job_id]
    if job["status"] not in ("uploaded", "analyzed"):
        raise HTTPException(400, f"Cannot analyze in state '{job['status']}'")

    job["status"] = "analyzing"
    try:
        analysis = run_sensitivity_analysis(job["path"], job["format"])
        job["analysis"] = analysis
        job["status"] = "analyzed"
        logger.info(f"Analysis done [{job_id}] — {len(analysis['layers'])} layers")
        return {"job_id": job_id, "analysis": analysis}
    except Exception as e:
        job["status"] = "error"
        logger.error(f"Analysis failed [{job_id}]: {e}")
        raise HTTPException(500, str(e))


# ── Optimize ──────────────────────────────────────────────────────────────────

@router.post("/optimize")
async def optimize(req: OptimizeRequest):
    """Apply precision assignment + quantization and return metrics."""
    if req.job_id not in job_store:
        raise HTTPException(404, "Job not found.")

    job = job_store[req.job_id]
    if job["status"] not in ("analyzed", "optimized"):
        raise HTTPException(400, "Run /analyze before /optimize.")

    job["status"] = "optimizing"
    overrides = {o.layer_name: o.precision for o in req.overrides}
    try:
        results = run_optimization(job["path"], job["format"], job["analysis"], overrides)
        job["results"] = results
        job["status"] = "optimized"
        logger.info(f"Optimization done [{req.job_id}]")
        return {"job_id": req.job_id, "results": results}
    except Exception as e:
        job["status"] = "error"
        logger.error(f"Optimization failed [{req.job_id}]: {e}")
        raise HTTPException(500, str(e))


# ── Results ───────────────────────────────────────────────────────────────────

@router.get("/results/{job_id}")
async def get_results(job_id: str):
    """Fetch full job state including analysis + results."""
    if job_id not in job_store:
        raise HTTPException(404, "Job not found.")
    return job_store[job_id]


@router.get("/jobs")
async def list_jobs():
    """List all job IDs and their statuses."""
    return [{"job_id": k, "filename": v["filename"], "status": v["status"]} for k, v in job_store.items()]
