# LifeOS AI — Everyday Life, Smarter

A full-stack starter for a real personal-life management SaaS. Includes a responsive React + TypeScript app, FastAPI backend, PostgreSQL persistence, Supabase Auth integration, and an optional LLM-powered assistant.

## Included modules
- Dashboard with live task, expense, goal and note summaries
- Tasks: create, complete, delete
- Finance: record income/expenses and view totals
- Notes: create and delete notes
- Goals: create, track progress and delete
- AI assistant endpoint (requires an LLM API key; no fake AI replies)
- Supabase email/password authentication
- Responsive sidebar + mobile bottom navigation
- Light/dark theme toggle

## Project structure
- `frontend/` — React, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts
- `backend/` — FastAPI, SQLAlchemy, PostgreSQL, Supabase token verification
- `database/schema.sql` — optional manual schema reference

## Requirements
- Node.js 20+
- Python 3.11+
- PostgreSQL database (local or hosted)
- Supabase project for authentication
- An OpenAI-compatible API key for AI chat (optional until using AI)

## 1. Configure Supabase
1. Create a project at https://supabase.com.
2. In Authentication → Providers, enable Email.
3. Copy the Project URL and anon/public key from Project Settings → API.
4. Add those values to `frontend/.env`.
5. Create a PostgreSQL connection string from your Supabase database settings or use another PostgreSQL database.

## 2. Start the backend (Windows PowerShell)
```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env and set DATABASE_URL and SUPABASE_URL
uvicorn app.main:app --reload --port 8000
```
The API docs are at http://localhost:8000/docs.

For macOS/Linux:
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

## 3. Start the frontend
Open a second terminal:
```powershell
cd frontend
npm install
Copy-Item .env.example .env
# Edit .env with your Supabase URL/key and API URL
npm run dev
```
Open the local URL printed by Vite (normally http://localhost:5173).

## 4. Environment variables

### `frontend/.env`
```env
VITE_API_URL=http://localhost:8000
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

### `backend/.env`
```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/lifeos
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
FRONTEND_ORIGIN=http://localhost:5173
LLM_API_KEY=
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
```
For a Supabase-hosted PostgreSQL connection, use the connection string shown in Supabase → Project Settings → Database. URL-encode special characters in the password.

## Notes about security and production
- The backend verifies Supabase access tokens by calling Supabase Auth's `/auth/v1/user` endpoint.
- All app records are scoped to the authenticated Supabase user ID.
- Never commit `.env` files or API keys.
- Configure production CORS origins, HTTPS, database backups, rate limiting, monitoring and provider billing limits before public launch.
- The included subscription UI is a plan presentation only. Real payments require a payment provider integration (for example Stripe/Razorpay), webhook verification and server-side entitlement checks.
- Admin role management, file uploads, push notifications and scheduled reminders are extension points, not claimed as completed integrations.

## Deploy
- Frontend: deploy `frontend/` to Vercel; add the three `VITE_` environment variables.
- Backend: deploy `backend/` to Render as a Python web service; build command `pip install -r requirements.txt`, start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
- Add backend environment variables in Render. Set `FRONTEND_ORIGIN` to your deployed Vercel domain.
- Use a managed PostgreSQL database and set `DATABASE_URL`.

## Useful commands
```bash
# Frontend
npm run dev
npm run build

# Backend
uvicorn app.main:app --reload
```
