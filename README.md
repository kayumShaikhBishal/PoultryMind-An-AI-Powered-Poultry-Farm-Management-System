# PoultryMind: An AI-Powered Poultry Farm Management System

PoultryMind is a web application that helps a poultry farmer record daily farm work in one place and get early warnings from simple, explainable AI models.

**CSE327 Software Engineering Project**

[![Software Tests](https://github.com/kayumShaikhBishal/PoultryMind-An-AI-Powered-Poultry-Farm-Management-System/actions/workflows/tests.yml/badge.svg)](https://github.com/kayumShaikhBishal/PoultryMind-An-AI-Powered-Poultry-Farm-Management-System/actions/workflows/tests.yml) · See [docs/TESTING.md](docs/TESTING.md) for all test cases.

---

## Table of contents
1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [System architecture](#system-architecture)
4. [Project structure](#project-structure)
5. [Getting started](#getting-started)
6. [Running the tests](#running-the-tests)
7. [API overview](#api-overview)
8. [AI models](#ai-models)
9. [Security](#security)
10. [Team](#team)

---

## Features

### Farm operations
- **Dashboard**: live KPIs (total birds, today's eggs, feed used, mortality, low stock, profit), 14-day trend charts, expense and revenue pie charts, notifications and recent activity.
- **Flocks**: add and manage bird batches (layer, broiler, breeder).
- **Egg production**: daily collection and damaged eggs, with daily, weekly and monthly reports.
- **Feed consumption**: feed usage and cost; using feed lowers the linked inventory stock automatically.
- **Mortality**: record bird deaths; the flock's bird count is reduced automatically.
- **Inventory**: feed, medicine, vaccine and supplies, low-stock warnings, restocking and purchase history.
- **Expenses & finance**: expenses, revenue, monthly and yearly reports, profit. All amounts are in Taka (Tk).

### AI and smart modules
- **AI egg forecasting**: predicts egg production for the next 1 to 60 days and explains the result.
- **AI anomaly detection**: flags unusual drops in eggs and spikes in feed or mortality, with severity and suggested checks. It is decision support, not a veterinary diagnosis.
- **Feed cost simulator**: compares feed plans by cost and margin.
- **Biosecurity tracker**: cleaning and disinfection task schedules (overdue tasks become *Missed*) and a visitor log.

### Account
- Register, sign in, edit profile, change password, day/night theme.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router, Axios, Chart.js (react-chartjs-2), lucide-react icons |
| Backend | Node.js, Express.js |
| Database | MySQL 8 (`mysql2` driver with connection pool and transactions) |
| AI service | Python, Flask, scikit-learn, pandas, NumPy |
| Authentication | JSON Web Tokens (`jsonwebtoken`), password hashing with `bcryptjs` |
| Testing | Node built-in test runner (`node:test`) for the API, Jest + React Testing Library for the UI |
| Version control | Git and GitHub (feature branches, issues and pull requests) |

---

## System architecture

```
React frontend (port 3000)
        |  HTTP / JSON, JWT in the Authorization header
        v
Express backend API (port 5000)  ---- SQL ---->  MySQL 8 (poultrymind_db)
        |
        |  HTTP / JSON
        v
Python Flask AI service (port 5001)  (scikit-learn, pandas, NumPy)
```

The frontend never talks to the database or the AI service directly. Every request goes through the backend, which checks the user's token, validates the input, reads or writes MySQL, and calls the AI service when needed.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

---

## Project structure

```
PoultryMind/
├── frontend/              React app
│   └── src/
│       ├── pages/         One page per module (Dashboard, EggProduction, Inventory, ...)
│       ├── components/    Layout, shared table/form, charts
│       ├── context/       Auth and theme state
│       └── api/axios.js   API client (adds the token to every request)
├── backend/               Node.js + Express API
│   ├── server.js          App entry: routes and central error handler
│   ├── setup-db.js        Creates the database, tables and demo data
│   ├── config/            Database pool, JWT secret
│   ├── middleware/        auth (token check), asyncHandler, validate
│   ├── routes/            auth, dashboard, operations, inventory, finance,
│   │                      feedplans, biosecurity, ai
│   ├── tests/             API integration tests
│   └── .env.example       Template for backend/.env
├── ai-service/            Python Flask AI service
│   ├── app.py             Endpoints: /health, /predict-eggs, /detect-anomalies
│   ├── models.py          Forecasting and anomaly detection models
│   └── requirements.txt
├── database/
│   ├── schema.sql         Tables only
│   ├── seed.sql           Demo data
│   └── database.sql       Schema and demo data in one file
└── docs/
    ├── API.md             Full API reference
    └── ARCHITECTURE.md    Architecture notes
```

---

## Getting started

### Prerequisites
- [Node.js](https://nodejs.org/) 18 or newer
- [Python](https://www.python.org/) 3.10 or newer
- [MySQL](https://dev.mysql.com/downloads/) 8 (the Windows service is usually named `MySQL80`)
- Git

### 1. Clone the repository
```bash
git clone https://github.com/kayumShaikhBishal/PoultryMind-An-AI-Powered-Poultry-Farm-Management-System.git
cd PoultryMind-An-AI-Powered-Poultry-Farm-Management-System
```

### 2. Configure the backend
```bash
cd backend
npm install
```
Copy `backend/.env.example` to `backend/.env` and fill in your values:

| Variable | Meaning | Example |
|---|---|---|
| `PORT` | Backend port | `5000` |
| `DB_HOST` | MySQL host | `localhost` |
| `DB_USER` | MySQL user | `root` |
| `DB_PASSWORD` | Your MySQL password | |
| `DB_NAME` | Database name | `poultrymind_db` |
| `JWT_SECRET` | Long random string used to sign login tokens | |
| `AI_SERVICE_URL` | Address of the AI service | `http://localhost:5001` |
| `NODE_ENV` | `production` hides technical error details | `development` |

Never commit `backend/.env`. It is listed in `.gitignore`.

### 3. Create the database (first time only)
Make sure MySQL is running, then from the `backend` folder:
```bash
npm run setup-db
```
This creates `poultrymind_db`, all tables and the demo data.

> **Warning:** `setup-db` **deletes** `poultrymind_db` and creates it again. Run it only on a fresh install. If you already have data you want to keep, skip this step, or back it up first:
> ```bash
> mysqldump -u root -p poultrymind_db > poultrymind_backup.sql
> ```

You can also load `database/database.sql` in MySQL Workbench instead.

### 4. Start the backend
```bash
npm start
```
The API runs at `http://localhost:5000/api`. Check `http://localhost:5000/api/health`.

### 5. Start the AI service (new terminal)
```bash
cd ai-service
pip install -r requirements.txt
python app.py
```
The AI service runs at `http://localhost:5001`.

### 6. Start the frontend (new terminal)
```bash
cd frontend
npm install
npm start
```
The app opens at `http://localhost:3000`. To use a different backend address, set `REACT_APP_API_URL` (default `http://localhost:5000/api`).

### Demo account
| Email | Password |
|---|---|
| `demo@poultrymind.edu` | `Demo@1234` |

The demo farm has 14 days of sample data, including a deliberate drop in eggs and a spike in feed and mortality so the anomaly detector has something to find. This account is for local testing only; change or remove it before any public deployment.

---

## Running the tests

The tests call the real API, so MySQL, the backend and the AI service must be running first.

**Backend API tests** (from `backend`):
```bash
npm test
```
These cover authentication, input validation, that one user cannot see or change another user's data, every module's create/edit/delete, reports, and the AI endpoints.

**Frontend tests** (from `frontend`):
```bash
npm test
```
These drive the real UI (sign in, dashboard, forms, AI pages) against the running backend.

The tests create their own test accounts and do not delete existing farm data.

---

## API overview

Base URL: `http://localhost:5000/api`. Every endpoint except register and login needs the header `Authorization: Bearer <token>`.

| Area | Base path | Main operations |
|---|---|---|
| Auth | `/auth` | register, login, logout, me, profile, password |
| Dashboard | `/dashboard` | KPIs, charts, notifications, activity |
| Operations | `/operations` | eggs, feed, mortality, flocks (CRUD and reports) |
| Inventory | `/operations/inventory` | items, restock, purchase history |
| Finance | `/finance` | expenses, revenue, reports |
| Feed plans | `/feed-plans` | CRUD for the feed simulator |
| Biosecurity | `/biosecurity` | tasks, visitors, compliance report |
| AI | `/ai` | forecast, forecast history, anomalies, resolve alert |

Status codes: `200` OK, `201` created, `400` invalid input, `401` not signed in, `404` not found, `409` email already registered, `500` server error, `503` AI service not running.

Full reference: [docs/API.md](docs/API.md)

---

## AI models

| Feature | Model | How it works |
|---|---|---|
| Egg forecasting | **Ridge Regression** (scikit-learn) | Learns the daily trend plus a weekly pattern from past egg records, then predicts the coming days. It checks itself on the most recent days and reports how far off it was. Needs at least 3 days of data. |
| Anomaly detection | **Isolation Forest** + **z-score** | Finds days that are unusual compared with the farm's own history: drops in eggs, spikes in feed or mortality. Each alert gets a severity (Medium/High) and a suggested check. |

The backend saves every forecast and alert, so their history can be reviewed later.

---

## Security

- Passwords are hashed with bcrypt; plain passwords are never stored.
- Login uses JWT tokens that expire after 24 hours.
- Every query is filtered by the signed-in user's ID, so a user can only reach their own farm data.
- All SQL uses parameterized queries (`?` placeholders) to prevent SQL injection.
- Inputs are validated on the server; bad input returns `400` with a clear message.
- Multi-step changes (for example mortality plus flock count, or feed use plus stock) run in a database transaction, so they either fully succeed or are fully rolled back.
- Secrets live in `backend/.env`, which is not committed.

---

## Team

| Member | GitHub | Responsibility |
|---|---|---|
| Kayum Shaikh Bishal | [@kayumShaikhBishal](https://github.com/kayumShaikhBishal) | Database, AI service |
| Farhan | [@ft-8296](https://github.com/ft-8296) | Frontend |
| Md Miskatun Nayeem | [@mish-nayeem](https://github.com/mish-nayeem) | Backend |

**Course:** CSE327 Software Engineering
