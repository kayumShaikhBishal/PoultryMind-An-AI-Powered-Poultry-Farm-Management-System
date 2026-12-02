# PoultryMind - AI-Powered Poultry Farm Management System

CSE 327 Software Engineering project. A full-stack web app for managing a poultry farm, with two machine-learning
features (egg production forecasting and anomaly detection) and two decision-support tools (feed cost simulation and a
biosecurity compliance tracker).

**Team:** Kayum Shaikh Bishal, Md. Miskatun Nayeem, Farhan Tajwar Robe

## Features
| Module | What you can do |
|---|---|
| Authentication | Register, sign in/out, bcrypt-hashed passwords, JWT-protected routes, profile and password change |
| Dashboard | Birds, latest eggs, feed, mortality, low stock, expenses, revenue, profit, trend charts, expense and revenue pie charts, notifications, recent activity (all from the database) |
| Flocks | Add/edit/delete bird batches; active flocks drive the bird total |
| Egg production | Add/edit/delete, date filter, daily/weekly/monthly report and chart |
| Feed consumption | Feed types, quantity and price, cost per type, trend, optional stock deduction from inventory |
| Mortality | Records by bird category, reports, mortality rate; updates the flock's bird count |
| Inventory | Feed, medicine, vaccines, supplies; restock, low-stock alerts, purchase history; purchases create one matching expense |
| Finance | Expenses and revenue CRUD, profit, monthly/yearly reports, bar chart plus expense and revenue pie charts |
| **AI forecasting** | Ridge regression on calendar trend + weekly pattern; actual vs predicted chart, approximate range, confidence level, back-test error |
| **AI anomaly detection** | Isolation Forest + z-score screening of eggs, feed and mortality; saved alert history with resolve/reopen |
| **Feed cost simulator** | Compare feed plans, editable inputs, live cost/revenue/profit, formulas and assumptions shown |
| **Biosecurity tracker** | Tasks, repeating cleaning schedules, missed-task detection, visitor log, compliance report |

AI notes: forecasts are statistical estimates, not guarantees, and the app refuses to forecast with fewer than 3 days of
data. Anomaly alerts are early warnings only; they do not diagnose disease.

## Currency
All money is shown in Bangladeshi Taka (Tk). The demo data uses realistic Taka amounts (for example feed at Tk 58/kg and eggs sold by the tray).

## Design
- **Day and night mode:** a sun/moon switch (top bar, and top-right on the sign-in pages). It remembers your choice, follows your system setting the first time, and also re-colors the charts.
- **Sign-in and register:** a full-screen countryside background (sky, sun or moon and stars, barn, trees, hens, flowers) with a frosted-glass form card. The scene changes between day and night.
- **Colorful dashboard:** gradient stat tiles with colored icons, a vivid welcome banner, colored sidebar icons, gradient charts.
- Fonts: Bricolage Grotesque + Figtree (bundled with the app, so they work offline). Responsive down to phone width.

## Tech stack
React 18 + Chart.js, Node.js + Express, MySQL 8, Python (Flask, scikit-learn, pandas, NumPy).

## Requirements
Node.js 18+ (tested on 22), Python 3.11 or 3.12 (not 3.13+), MySQL 8.0+

## Setup

### 1. Configure the backend
Copy `backend/.env.example` to `backend/.env` and set `DB_PASSWORD` (your MySQL root password) and `JWT_SECRET`.

### 2. Create the database
From the `backend` folder:
```
npm install
npm run setup-db
```
This creates `poultrymind_db`, all tables and the demo data. (Re-running it resets the database.)
Alternative: run `database/database.sql` (schema + sample data) in MySQL Workbench or with `source`.

### 3. Start the three services (separate terminals)
```
# AI service, port 5001
cd ai-service
python -m venv venv
venv\Scripts\activate          # Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
python app.py

# Backend API, port 5000
cd backend
npm run dev                    # or: npm start

# Frontend, port 3000
cd frontend
npm install
npm start
```
Open http://localhost:3000.

### Demo login
`demo@poultrymind.edu` / `Demo@1234` (pre-loaded with 14 days of data, including a deliberate production drop, feed spike
and mortality spike two days ago so the anomaly detector has something to find). You can also register your own account.

## Tests
Start MySQL (after `npm run setup-db`), the AI service and the backend, then:
```
cd backend  && npm test        # 26 API integration tests
cd frontend && npm test        # 19 tests: UI flows (incl. day/night mode) against the real backend + feed simulation formulas
```

## Documentation
- [docs/API.md](docs/API.md): endpoints
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): structure, database relationships, AI integration

## Troubleshooting
- `Access denied for user 'root'`: wrong `DB_PASSWORD` in `backend/.env` (quote it if it contains `#`).
- `EADDRINUSE`: a service from an earlier run still holds the port; stop it with Ctrl+C.
- AI pages show "AI service is not reachable": start `ai-service` on port 5001.
