"""
Storage utilities: directory management + in-memory job store.
For production replace job_store with Redis or a DB.
"""
from pathlib import Path

BASE_DIR = Path(__file__).parent.parent
UPLOAD_DIR = BASE_DIR / "uploads"
RESULTS_DIR = BASE_DIR / "results"
LOGS_DIR = BASE_DIR / "logs"

# In-memory store: job_id → job state dict
job_store: dict = {}


def ensure_dirs():
    for d in (UPLOAD_DIR, RESULTS_DIR, LOGS_DIR):
        d.mkdir(parents=True, exist_ok=True)
