# SignBridge AI

> **Every Sign Matters. Every Voice Deserves to Be Heard.**

SignBridge AI is a real-time, two-way Indian Sign Language (ISL) communication platform bridging Deaf and hearing individuals using local-first computer vision, confidence-aware AI recognition, ISL grammar-aware sentence construction, multilingual voice synthesis (English, Telugu, Hindi), and verified reverse sign demonstrations.

---

## Project Architecture

```text
signspeak/
├── frontend/               # React + TypeScript + Vite + Tailwind + MediaPipe + ONNX + Three.js
│   ├── public/             # PWA manifest, service worker, /models/, /sign-videos/
│   └── src/
│       ├── components/     # Layout, WebcamSignCanvas, SentenceBuilder, RecognitionPanel, 3D Avatar
│       ├── data/           # ISL starter dictionary (31 glosses) & emergency phrases
│       ├── pages/          # All 10 application pages
│       ├── services/       # MediaPipe, ONNX/KNN classifier, sentence builder, speech, IndexedDB
│       ├── stores/         # Zustand stores (settings, translator, conversation)
│       └── types/          # Strict TypeScript interfaces
├── backend/                # Optional Python FastAPI server (rate-limited, SQLite consented feedback)
├── ml/                     # Python training, signer-split validation, and ONNX export pipeline
├── tests/                  # Pytest suite for backend and ML preprocessing
└── docs/                   # Dataset & model documentation
```

---

## Quick Start

### 1. Frontend (Works Standalone & Offline-Capable)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 2. Backend (Optional — for consented feedback & optional Gemini grammar refinement)
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate      # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3. ML Training Pipeline
```bash
pip install -r ml/requirements.txt
# Smoke-test the training + ONNX export pipeline with synthetic debug data:
python ml/training/train_classifier.py --demo-synthetic
```
To deploy a trained model to the browser, copy `ml/exports/isl_sign_classifier.onnx` and `ml/exports/model_metadata.json` into `frontend/public/models/`.

---

## Deployment

### Vercel (Frontend)
1. Set **Root Directory** to `frontend`.
2. Build Command: `npm run build` | Output Directory: `dist`.
3. Add `VITE_API_BASE_URL` pointing to your deployed FastAPI URL (optional).

### FastAPI Host (Render / Railway / Fly.io)
1. Set **Root Directory** to `backend`.
2. Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
3. Set `ALLOWED_ORIGINS` to your Vercel domain. Never put `GEMINI_API_KEY` in frontend env vars.

---

## Development & Verification Checklist

- **Implemented & Verified**:
  - 10 responsive pages (Landing, Live Translator, Two-Way Chat, AI Tutor, Dictionary, Emergency, Calibration, History, Settings, About)
  - MediaPipe Hand & Pose Landmarker integration with real-time canvas overlay & lighting warnings
  - Confidence-aware recognition pipeline (Waiting/Detecting/Processing/Recognized/Low Confidence/Unknown Sign)
  - ISL SOV/WH-final deterministic sentence builder (English, Telugu, Hindi) + confirmation-before-speech gate
  - Personal AI Calibration using local IndexedDB + Cosine/DTW matching
  - Offline Emergency Board (9 phrases + custom phrases), PWA Service Worker, WCAG 2.2 AA themes & keyboard focus
- **Experimental**:
  - Three.js articulated 3D Sign Avatar prototype (explicitly labeled experimental until validated by ISL-fluent reviewers)
- **Requires External Reviewed Assets**:
  - Trained ONNX weights in `frontend/public/models/` require a reviewed multi-signer ISL video dataset (not fabricated).
  - Educator-reviewed ISL video files in `frontend/public/sign-videos/`.
