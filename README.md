# Cubix – Intelligent 3D Storage Optimization System

Cubix is a full-stack 3D bin packing and storage optimization platform built with React 19, TypeScript, Three.js / React Three Fiber, FastAPI, Python, and Supabase.

## Project Structure

```text
Cubix/
  frontend/                 # React 19 + TypeScript + Vite + Tailwind CSS + R3F
    src/
      components/           # Reusable UI, cards, navigation, charts
      hooks/                # Auth context & custom hooks
      layouts/              # Application shell layout
      pages/                # 10 application pages
      services/             # Supabase client & FastAPI REST client
      three/                # React Three Fiber 3D container viewport
      types/                # Shared TypeScript interfaces
      utils/                # Utility helpers
  backend/                  # Modular FastAPI backend
    app/
      api/                  # Versioned REST endpoints
      algorithms/           # Independent 3D packing solver contracts & DSA
      core/                 # Config & JWT auth verification
      database/             # Supabase client initialization
      models/               # Internal domain dataclasses
      schemas/              # Pydantic request/response schemas
      services/             # Reusable business services
    tests/                  # Pytest API tests
  supabase/
    migrations/             # PostgreSQL schema & RLS policies
```

## Phase 1 Status

Phase 1 establishes the project foundation:
- React 19 + Vite + Tailwind CSS + React Router + Recharts + React Three Fiber frontend shell
- Modular FastAPI backend with Pydantic v2 schemas and independent `algorithms/` contract
- Supabase PostgreSQL migrations (`profiles`, `containers`, `optimization_projects`, `objects`, `optimization_results`, `object_placements`) with Row Level Security

## Setup & Running Locally

### 1. Environment Variables
Copy the example env files and populate your Supabase credentials (never commit `.env` files):

- `frontend/.env` (from `frontend/.env.example`):
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
  - `VITE_API_BASE_URL`
- `backend/.env` (from `backend/.env.example`):
  - `SUPABASE_URL`
  - `SUPABASE_SECRET_KEY`

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
