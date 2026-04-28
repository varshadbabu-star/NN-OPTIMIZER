"""
Automatic Neural Network Precision Optimizer — FastAPI Backend
"""
import os
import uuid
from pathlib import Path

from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from loguru import logger

from api.routes import router
from utils.storage import ensure_dirs

# ── Logging ──────────────────────────────────────────────────────────────────
logger.add("logs/app.log", rotation="10 MB", retention="7 days", level="INFO")

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="NN Precision Optimizer API",
    description="Automatic mixed-precision and quantization for deep neural networks",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ensure_dirs()

app.include_router(router, prefix="/api")


@app.get("/health")
async def health():
    return {"status": "online", "version": "1.0.0"}
