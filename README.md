# AI-Powered Resume Analyzer

Full-stack application with React frontend, Spring Boot backend, and Python AI engine.

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React.js, Recharts, React Router |
| Backend | Spring Boot 3, Java 17, JWT |
| AI Engine | Python, Flask, spaCy, scikit-learn |
| Database | MySQL 8 |
| Deployment | Docker, Docker Compose |

## Quick Start (Docker)

```bash
docker-compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8080 |
| AI Engine | http://localhost:5000 |

Default admin: `admin@resumeai.com` / `Admin@1234`

---

## Local Development

### Gemini API key

The existing Gemini integration reads the Spring property `app.gemini.api-key`,
which is configured from the `GEMINI_API_KEY` environment variable. Set the
variable before starting Spring Boot; do not put the key in source code or the
frontend.

```powershell
$env:GEMINI_API_KEY = "your-real-key"
cd backend
mvn spring-boot:run
```

For Docker Compose, copy `.env.example` to a local `.env` file, set the value,
then run `docker-compose up --build`. The compose backend forwards
`GEMINI_API_KEY` to Spring Boot.

### 1. MySQL
```bash
mysql -u root -p < database/init.sql
```

### 2. AI Engine
```bash
cd ai-engine
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
python -m spacy download en_core_web_sm
python run.py
```

### 3. Backend
```bash
cd backend
mvn spring-boot:run
```

### 4. Frontend
```bash
cd frontend
npm start
```

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/verify?token=` | Verify email |

### Resumes
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/resumes/upload` | Upload & analyze resume |
| GET | `/api/resumes/history` | Get user's resume history |
| GET | `/api/resumes/{id}/analysis` | Get analysis by ID |
| DELETE | `/api/resumes/{id}` | Delete resume |

### Admin (ADMIN role required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/users` | List all users |
| DELETE | `/api/admin/users/{id}` | Delete user |
| GET | `/api/admin/analytics` | System analytics |

### AI Engine (internal)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/resume/upload` | Parse & analyze resume file |
| POST | `/api/analysis/job-match` | Match resume vs job description |
| POST | `/api/analysis/skill-gap` | Skill gap for target role |

---

## Features
- JWT authentication with email verification
- Drag-and-drop resume upload (PDF/DOCX, max 10MB)
- NLP-based skill extraction (100+ skills across 7 categories)
- ATS score (0-100) with breakdown chart
- Career recommendations using TF-IDF cosine similarity
- Course recommendations from Coursera, Udemy, etc.
- Job description matching with % compatibility
- Resume history with re-analysis
- Admin panel for user management
- Role-based access control (CANDIDATE / ADMIN)
