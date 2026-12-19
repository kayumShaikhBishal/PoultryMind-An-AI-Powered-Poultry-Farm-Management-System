# Software Testing

PoultryMind is tested automatically on GitHub with **GitHub Actions**.
Every push and every pull request to `main` runs the full test suite.
The results are shown in the repository's **Actions** tab, and as a green tick (pass) or red cross (fail) next to each commit and pull request.

Workflow file: [`.github/workflows/tests.yml`](../.github/workflows/tests.yml)

## What the pipeline does

1. Starts a fresh **MySQL 8** database (inside GitHub's server, separate from anyone's local data).
2. Installs the Python AI service and starts it on port 5001.
3. Installs the backend, creates the test database with `npm run setup-db`, and starts the API on port 5000.
4. Runs the **backend unit tests** first (no database or server needed).
5. Runs the **backend API integration tests** (`backend/tests/api.test.js`, Node.js built-in test runner).
6. Runs the **frontend tests** (Jest + React Testing Library): unit tests and full integration tests that drive the real UI against the real backend.

## Test levels

| Level | Tool | File | Tests |
|---|---|---|---|
| Unit (backend) | node:test | `backend/tests/unit/validate.test.js` | 15 |
| Unit (backend) | node:test | `backend/tests/unit/auth.test.js` | 6 |
| Unit (backend) | node:test | `backend/tests/unit/asyncHandler.test.js` | 4 |
| Unit | Jest | `frontend/src/utils/simulate.test.js` | 3 |
| Unit | Jest | `frontend/src/components/charts.test.js` | 2 |
| Integration (API + DB + AI) | node:test | `backend/tests/api.test.js` | 26 |
| System / UI integration | Jest + React Testing Library | `frontend/src/App.integration.test.js` | 16 |
| **Total** | | | **72** |

## Backend unit test cases (`backend/tests/unit/`)

Unit tests check one small piece of code on its own, using fake request/response objects. They need no MySQL, no running server and no AI service. Run them with `cd backend && npm run test:unit`.

| File | Unit under test | What is checked |
|---|---|---|
| `validate.test.js` | `isDate()` | Accepts real `YYYY-MM-DD` dates; rejects wrong formats, impossible dates, non-strings |
| `validate.test.js` | `num()`, `isInt()` | Numeric strings convert; empty/null become NaN (not 0); whole numbers only |
| `validate.test.js` | `text()` | Required vs optional text, length limits, non-string values rejected |
| `validate.test.js` | `oneOf()` | Only values from the allowed list (case-sensitive) |
| `validate.test.js` | `dateRange()` | Builds `?` placeholders for valid filters; ignores invalid or injected dates |
| `validate.test.js` | `periodExpr()` | Daily / weekly / monthly / yearly grouping; unknown period falls back to daily |
| `validate.test.js` | `bad()`, `notFound()` | Send 400 / 404 with the right message |
| `auth.test.js` | `authenticateToken` | Valid token passes and sets `req.user`; missing header, wrong scheme, garbage, forged (wrong secret) and expired tokens get 401 |
| `asyncHandler.test.js` | `asyncHandler` | Passes req/res/next; thrown errors and rejected promises go to `next(err)`; success does not call `next` |

## Backend API test cases (`backend/tests/api.test.js`)

| # | Module | What is checked |
|---|---|---|
| 1 | Authentication | Invalid registration input is rejected (400) |
| 1 | Authentication | Duplicate email is refused (409, case-insensitive) |
| 1 | Authentication | Login works; wrong password / unknown user give 401; password hash never returned |
| 1 | Authentication | Profile update and password change |
| 2 | Dashboard | Empty account shows zeros; new data changes the KPIs |
| 2 | Dashboard | Demo account has seeded data |
| 3 | Egg production | Input validation |
| 3 | Egg production | Create, list, filter, update, report, delete |
| 4 | Feed consumption | Total cost = quantity × unit cost, summary by type, edit, delete |
| 4 | Feed consumption | Feed use deducts from and restores inventory stock |
| 5 | Mortality / flocks | Flock validation and CRUD |
| 5 | Mortality / flocks | Mortality adjusts flock count on add, edit and delete |
| 6 | Inventory | Purchase creates one expense; restock; low-stock; history; no double counting |
| 7 | Finance | Totals, profit, reports, edit, delete |
| 8 | AI forecasting | Refuses insufficient data and bad periods |
| 8 | AI forecasting | Returns actual vs predicted, confidence label, respects the period |
| 8 | AI forecasting | Uses real calendar dates (gaps) and sums several entries on one day |
| 9 | AI anomaly detection | Flags the seeded egg drop, feed spike and mortality spike |
| 9 | AI anomaly detection | Does not flag a steady farm; explains thin data |
| 9 | AI anomaly detection | Alert history is private to each user |
| 10 | Feed plans | CRUD and validation |
| 11 | Biosecurity | Tasks, schedules, missed detection, completion, visitors, compliance report |
| 12 | List endpoints | Feed report, finance lists and biosecurity lists with date filters |
| 13 | Robustness | Unknown endpoints and malformed JSON handled without leaking internals |
| 14 | Security | Every protected endpoint rejects missing and invalid tokens (401) |
| 14 | Security | A user cannot read, change or delete another user's records |

## Frontend test cases

**Integration (`frontend/src/App.integration.test.js`)**: day/night mode, theme saved after reload, protected pages redirect to login, wrong-credential message, registration, demo dashboard figures and notifications, finance page in Taka with pie charts, egg production add/edit/delete, every module page opens, inventory low-stock and restock, AI forecast, AI forecast with no data, AI anomaly alerts and resolve, feed simulator, biosecurity schedules, profile update and sign out.

**Unit (`simulate.test.js`, `charts.test.js`)**: feed simulation formulas, divide-by-zero safety, cheaper feed is not automatically more profitable, chart tooltip rows and bar colours.

## Running the tests on your own computer

> ⚠️ `npm run setup-db` **deletes and recreates** `poultrymind_db`. On GitHub this is safe (a new empty database every run). On your own computer, skip it if you want to keep your own data; the backend tests only add new test users and do not delete existing records.

```bash
# 1. MySQL running, AI service and backend started
cd ai-service && python app.py
cd backend && npm start

# Backend unit tests only (no MySQL or server needed)
cd backend && npm run test:unit

# 2. Backend API integration tests
cd backend && npm run test:api

# 3. Frontend tests
cd frontend && npm test
```

## How to see the results on GitHub

1. Open the repository and click the **Actions** tab.
2. Click the latest **Software Tests** run.
3. Open the job to see every step; expand **Run backend unit tests**, **Run backend API integration tests** and **Run frontend tests** to see each test case and the pass/fail summary.
4. To run it again by hand: **Actions → Software Tests → Run workflow**.
