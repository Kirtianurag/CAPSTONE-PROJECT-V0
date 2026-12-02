# GovInsight AI — Public Infrastructure & Risk Intelligence Platform

Full-stack AI-assisted infrastructure monitoring, fiscal anomaly detection, document OCR verification, and audit case management platform.

## Architecture

- **`frontend/`**: React 18, Vite, Tailwind CSS, Leaflet (`react-leaflet`), Recharts (`recharts`), and Framer Motion.
- **`backend/`**: Node.js, Express, MongoDB/Mongoose, JWT authentication + RBAC (`admin`, `officer`, `investigator`, `auditor`, `public`), audit logging, and live World Bank / OGD `data.gov.in` sync.
- **`ai-service/`**: Python 3.11 + FastAPI microservice running `IsolationForest`, `RandomForestClassifier`, statistical Z-score cost outlier analysis, TF-IDF + Haversine duplicate work detection, schedule delay forecasting, and Tesseract/PyMuPDF document OCR verification.

## Quick Start (Local Development)

### 1. AI Microservice (`http://localhost:8000`)
```bash
cd ai-service
.\venv\Scripts\activate      # On Windows (or python -m venv venv && pip install -r requirements.txt)
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Backend API (`http://localhost:5001`)
```bash
cd backend
cp .env.example .env         # Configure MONGO_URI, JWT_SECRET, AI_SERVICE_URL
npm install
npm run seed                 # Optional: seed baseline accounts, projects, vendors, and alerts
npm run sync:data            # Optional: ingest live Indian infrastructure projects (World Bank Open API)
npm run dev
```

### 3. Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

## Docker Compose Deployment

```bash
docker compose up --build
```
Services exposed:
- Frontend UI: `http://localhost:8080`
- Backend API: `http://localhost:5001`
- FastAPI AI Service: `http://localhost:8000`
- MongoDB: `localhost:27017`

## Automated Tests

```bash
# Backend unit & router tests
cd backend && npm test

# AI service unit tests
cd ai-service && .\venv\Scripts\python.exe -m unittest discover -s tests -v

# Frontend unit tests & production build check
cd frontend && npm test && npm run build
```

## Production Security Notes
- Set a strong `JWT_SECRET` in `backend/.env`.
- Restrict `CORS_ORIGINS` to your deployed frontend domain(s).
- Set `ALLOW_PUBLIC_ROLE_SELECTION=false` in `backend/.env` so self-registration always creates `public` accounts while staff accounts are provisioned via `POST /api/auth/users` (`admin` only).
