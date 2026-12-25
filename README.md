# SkillBridge — AI Student Skill & Internship Platform

React + Tailwind frontend, Flask REST API, MySQL database, Gemini AI, PDF resume analysis and Student / Company / Admin roles.

## Requirements
Python 3.10+, Node.js 20+, MySQL 8+ and a Gemini API key (AI features).

## Database
In phpMyAdmin run:
```sql
CREATE DATABASE skillbridge CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## Backend (PowerShell)
```powershell
cd SkillBridge\backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
notepad .env
python seed.py
python run.py
```
Set DATABASE_URL, SECRET_KEY, JWT_SECRET_KEY, GEMINI_API_KEY and GEMINI_MODEL in `.env`. If activation is blocked, use `\.venv\Scripts\python.exe` instead of `python`.

## Frontend (new terminal)
```powershell
cd SkillBridge\frontend
npm install
Copy-Item .env.example .env
npm run dev
```
Open http://localhost:5173. Backend runs at http://127.0.0.1:5000; health check `/api/health`.

## Demo accounts
Admin `admin@skillbridge.local` / `Admin@12345`
Company `company@skillbridge.local` / `Company@12345`
Student `student@skillbridge.local` / `Student@12345`
Change these before deployment.

## Included
Role-based JWT authentication, student profile, internship browsing/filtering, applications, saved internships, company internship publishing and applicant status updates, admin overview/user management, PDF resume parsing + Gemini analysis, AI skill-gap roadmap, AI mock interview questions and answer feedback.

Gemini calls require a valid Google AI Studio key. Resume upload is PDF-only and limited to 5 MB. This is an educational starter, not production-audited; add email verification, password reset, rate limiting, file malware scanning, audit logs, HTTPS, backups and privacy controls before public use.
