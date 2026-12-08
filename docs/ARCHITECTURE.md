# Architecture

```
React (3000)  --HTTP/JSON-->  Express API (5000)  --SQL-->  MySQL
                                   |
                                   +--HTTP/JSON-->  Flask AI service (5001)  (scikit-learn, pandas, NumPy)
```

## Frontend (`frontend/src`)
- `pages/` one page per module; `components/CrudManager.jsx` is the shared add/edit/delete/filter table;
  `components/ReportChart.jsx` the shared period report; `components/charts.js` registers Chart.js.
- `context/AuthContext.jsx` keeps the token, signs out on a 401; `api/axios.js` attaches the token.
- `utils/simulate.js` holds the feed simulation formulas (unit-tested).

## Backend (`backend`)
- `server.js` mounts the routers and a central error handler (hides SQL details when `NODE_ENV=production`).
- `routes/` auth, dashboard, operations (eggs, feed, mortality, flocks), inventory, finance, feedplans, biosecurity, ai.
- `middleware/auth.js` verifies the JWT; `middleware/validate.js` input checks; `middleware/asyncHandler.js` forwards async errors.
- Multi-step changes (feed with stock deduction, mortality with flock count, inventory purchase with expense) run in SQL transactions (`db.withTx`).
- Every query filters by `user_id`, so users can only see and change their own data.

## Database (`database/schema.sql`)
`users` 1-N: `poultry_flocks`, `egg_production`, `feed_consumption`, `mortality_records`, `inventory`, `expenses`, `revenue`,
`inventory_purchases`, `forecasting_records`, `anomaly_alerts`, `feed_plans`, `biosecurity_tasks`, `visitor_logs`
(all `ON DELETE CASCADE`).
Other relations: `egg_production.flock_id` and `mortality_records.flock_id` -> `poultry_flocks` (SET NULL);
`feed_consumption.inventory_id` -> `inventory` (SET NULL); `inventory_purchases.inventory_id` -> `inventory` (CASCADE);
`inventory_purchases.expense_id` -> `expenses` (SET NULL). `anomaly_alerts` has a unique key
(user, date, metric) so re-running detection never duplicates alerts. CHECK constraints keep quantities and amounts valid.

## AI/ML integration (`ai-service`)
The backend sends the user's records (summed per date) to the Flask service and stores the result.
- **Forecasting:** `Ridge` regression on days-since-first-record plus weekday sine/cosine. Uses real calendar gaps. Needs 3+ days. With 10+ days it back-tests on the last 25% of days and reports the error. Confidence is Low (<7 days), Moderate (<21), Higher (21+).
- **Anomalies:** scikit-learn `IsolationForest` per metric, combined with z-score screening (drops for eggs, spikes for feed and mortality). Needs 5+ days per metric. Alerts are early warnings, not diagnoses.
