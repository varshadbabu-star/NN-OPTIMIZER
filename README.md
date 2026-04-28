# Automatic Neural Network Precision Optimizer

> Mixed Precision Training + Quantization-Aware Training for Deep Neural Networks

A full-stack web application that uploads PyTorch/ONNX models, performs layer-wise sensitivity analysis, assigns optimal precision (FP32 → INT4), applies quantization, and visualizes all results in a modern dashboard.

---

## Project Structure

```
nn-optimizer/
├── backend/
│   ├── main.py                    # FastAPI app entry point
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── generate_test_model.py     # Script to create sample .pt / .onnx
│   ├── api/
│   │   └── routes.py              # All API endpoints
│   ├── core/
│   │   ├── analyzer.py            # Layer sensitivity analysis (real logic)
│   │   └── optimizer.py           # Quantization + metrics engine
│   └── utils/
│       └── storage.py             # Directory management + job store
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── vercel.json
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── api/client.js          # Axios API calls
│       ├── components/            # Reusable UI components
│       │   ├── Sidebar.jsx/css
│       │   ├── Card.jsx/css
│       │   ├── Button.jsx/css
│       │   ├── Tag.jsx/css
│       │   ├── MetricCard.jsx/css
│       │   ├── ProgressBar.jsx/css
│       │   └── Spinner.jsx/css
│       └── pages/
│           ├── Dashboard.jsx/css
│           ├── ModelUpload.jsx/css
│           ├── Analysis.jsx/css
│           └── Results.jsx/css
├── docker-compose.yml
└── README.md
```

---

##  Quick Start (Local)

### 1. Generate a test model (optional but recommended)

```bash
cd backend
pip install torch torchvision
python generate_test_model.py
# Creates: test_model.pt and test_model.onnx
```

### 2. Start the Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Backend runs at: http://localhost:8000  
API docs: http://localhost:8000/docs

### 3. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:5173

---

##  API Reference

| Method | Endpoint                  | Description                         |
|--------|---------------------------|-------------------------------------|
| POST   | `/api/upload-model`       | Upload .pt / .pth / .onnx file     |
| POST   | `/api/analyze`            | Run layer sensitivity analysis      |
| POST   | `/api/optimize`           | Apply quantization + get metrics    |
| GET    | `/api/results/{job_id}`   | Fetch full job state                |
| GET    | `/api/jobs`               | List all jobs                       |
| GET    | `/health`                 | Health check                        |

### Example cURL workflow:

```bash
# 1. Upload
curl -X POST http://localhost:8000/api/upload-model \
  -F "file=@backend/test_model.pt"
# → { "job_id": "abc123...", "filename": "test_model.pt", "size_mb": 2.1 }

# 2. Analyze
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"job_id": "abc123..."}'

# 3. Optimize (with optional precision overrides)
curl -X POST http://localhost:8000/api/optimize \
  -H "Content-Type: application/json" \
  -d '{
    "job_id": "abc123...",
    "overrides": [
      {"layer_name": "fc", "precision": "FP32"},
      {"layer_name": "conv1", "precision": "INT8"}
    ]
  }'

# 4. Get results
curl http://localhost:8000/api/results/abc123...
```

---

##  Docker Deployment

```bash
# Build and run everything
docker-compose up --build

# Frontend: http://localhost:3000
# Backend:  http://localhost:8000
```

---

##  Cloud Deployment

### Backend → Railway (free tier)

```bash
# Install Railway CLI
npm install -g @railway/cli

cd backend
railway login
railway init
railway up
# Set VITE_API_URL in frontend .env to the Railway URL
```

### Frontend → Vercel

```bash
cd frontend
npm install -g vercel
vercel

# Set environment variable in Vercel dashboard:
# VITE_API_URL = https://your-backend.railway.app/api
```

### Frontend → Netlify

```bash
cd frontend
npm run build
# Drag & drop the dist/ folder to netlify.com
# Or: netlify deploy --dir=dist --prod
```

---

##  ML Core: How It Works

### Sensitivity Analysis (`core/analyzer.py`)

Each layer's weights are scored using three proxies:

1. **Coefficient of Variation** (std/mean) — layers with high relative variance are more sensitive to bit-width reduction
2. **Kurtosis** — peaky distributions tolerate quantization poorly
3. **Weight Magnitude Penalty** — very small weights lose precision in lower bit-widths

```
score = 0.4 × CV_score + 0.3 × kurtosis_score + 0.3 × magnitude_penalty
```

Score → Precision mapping:
- `score ≥ 0.65` → **High** → FP32
- `score ≥ 0.35` → **Medium** → FP16  
- `score ≥ 0.15` → **Low** → INT8
- `score < 0.15`  → **Very Low** → INT4

### Quantization (`core/optimizer.py`)

- **PyTorch models**: `torch.quantization.quantize_dynamic()` applied to Linear/Conv2d layers
- **ONNX models**: `onnxruntime.quantization.quantize_dynamic()` with QInt8
- **Metrics** are computed from actual output file sizes + principled formulas for latency and energy

---

## Dependencies

### Backend
- `fastapi` — async REST API framework
- `torch` + `torchvision` — PyTorch model loading and quantization
- `onnx` + `onnxruntime` — ONNX model support
- `loguru` — structured logging
- `aiofiles` — async file I/O

### Frontend
- `react` + `vite` — fast SPA framework
- `recharts` — charts and visualizations
- `axios` — HTTP client
- `lucide-react` — icons

---

## Testing with the Sample Model

```bash
# Terminal 1: Start backend
cd backend && uvicorn main:app --reload

# Terminal 2: Generate and test
cd backend && python generate_test_model.py

# Then open the frontend at localhost:5173:
# 1. Go to "Model Upload" tab
# 2. Upload test_model.pt
# 3. Go to "Analysis" → click "Run Analysis"
# 4. Edit any precision in the table
# 5. Click "Optimize & View Results"
# 6. View charts and export metrics
```

---


