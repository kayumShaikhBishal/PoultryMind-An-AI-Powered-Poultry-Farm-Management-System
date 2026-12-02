# API reference

Base URL `http://localhost:5000/api`. Every endpoint except register/login needs `Authorization: Bearer <token>`.
Data is always scoped to the signed-in user; other users' records return `404`. Errors look like `{ "message": "..." }`
(`400` validation, `401` not signed in, `404` not found, `409` duplicate email, `503` AI service down).

List endpoints that hold dated records accept optional `?from=YYYY-MM-DD&to=YYYY-MM-DD`.
Report endpoints accept `?period=daily|weekly|monthly` (finance: `monthly|yearly`).

## Auth
| Method | Path | Body | Notes |
|---|---|---|---|
| POST | /auth/register | `full_name, email, password (6-72), farm_name` | `201 { token, user }` |
| POST | /auth/login | `email, password` | `200 { token, user }` |
| POST | /auth/logout | | stateless; client discards token |
| GET | /auth/me | | profile |
| PUT | /auth/profile | `full_name, farm_name` | returns new token |
| PUT | /auth/password | `current_password, new_password` | |

Example: `POST /auth/login {"email":"demo@poultrymind.edu","password":"Demo@1234"}` ->
`{"token":"<jwt>","user":{"id":1,"full_name":"...","email":"...","farm_name":"..."}}`

## Dashboard
`GET /dashboard` -> `{ kpis, charts{eggTrend,feedTrend,mortalityTrend,expenseByCategory,revenueBySource}, activities[], notifications[] }`

`eggTrend` rows also carry `damaged_eggs`, `source` (`Live`, `Sample` or `Mixed`) and `notes`, which the bar-chart tooltip shows.

All amounts are in Bangladeshi Taka (Tk).

## Farm operations (`/operations`)
| Resource | Endpoints |
|---|---|
| Eggs | `GET/POST /eggs`, `PUT/DELETE /eggs/:id`, `GET /eggs/report` |
| Feed | `GET/POST /feed`, `PUT/DELETE /feed/:id`, `GET /feed/summary`, `GET /feed/report` |
| Mortality | `GET/POST /mortality`, `PUT/DELETE /mortality/:id`, `GET /mortality/report` |
| Flocks | `GET/POST /flocks`, `PUT/DELETE /flocks/:id` |
| Inventory | `GET/POST /inventory`, `PUT/DELETE /inventory/:id`, `POST /inventory/:id/restock`, `GET /inventory/purchases` |

Bodies: egg `{production_date, eggs_collected, damaged_eggs, notes}`; feed `{consumption_date, feed_type, quantity_kg, unit_cost, inventory_id?}`;
mortality `{mortality_date, bird_category, quantity, cause_note}`; inventory `{item_name, category, quantity, unit, reorder_threshold, purchase_price (total), purchase_date, record_expense}`;
restock `{quantity, total_price, purchase_date, record_expense}`.

Example: `POST /operations/eggs {"production_date":"2026-11-16","eggs_collected":3300,"damaged_eggs":15}` -> `201 {"id":42,"message":"Egg record added."}`

## Finance (`/finance`)
`GET /` (expenses, revenue, byCategory, bySource, totals), `GET /report`, `GET/POST /expenses`, `PUT/DELETE /expenses/:id`,
`GET/POST /revenue`, `PUT/DELETE /revenue/:id`.
Totals use `expenses` and `revenue` only. Inventory purchases create one expense; feed-use cost is informational. Nothing is double counted.

## Feed plans: `/feed-plans`
`GET/POST /`, `PUT/DELETE /:id`. Body `{plan_name, feed_type, price_per_kg, daily_kg_per_100_birds, notes}`. The simulation itself runs in the browser (`frontend/src/utils/simulate.js`).

## Biosecurity (`/biosecurity`)
`GET /` (tasks, visitors, reminders), `GET /tasks`, `GET /visitors`, `GET /report`,
`POST /tasks {task_title, category, due_date, repeat: None|Daily|Weekly|Monthly, occurrences}`, `PUT/DELETE /tasks/:id`,
`PATCH /tasks/:id/complete`, `PATCH /tasks/:id/reopen`, `POST /visitors`, `PUT/DELETE /visitors/:id`.
Pending tasks past their due date become `Missed`.

## AI (`/ai`)
| Method | Path | Result |
|---|---|---|
| GET | /forecast?days=1..60 | `{ model, confidence, metrics, warnings, historical[], forecast[{date,predicted_eggs,lower,upper}], summary }`; `400` if under 3 days of data |
| GET | /forecast/history | saved forecast runs |
| GET | /anomalies | runs detection, saves new alerts: `{ model, disclaimer, anomaly_count, alerts[], notes[] }` |
| GET | /anomalies/history | saved alerts |
| PATCH | /anomalies/:id/resolve | `{ resolved: true|false }` |
