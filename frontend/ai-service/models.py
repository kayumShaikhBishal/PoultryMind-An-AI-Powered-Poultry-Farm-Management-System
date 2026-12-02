"""PoultryMind AI/ML engine: egg production forecasting and farm anomaly detection.

Both features are statistical decision-support tools. Forecasts are estimates, not guarantees,
and anomalies are early warnings only (they are NOT disease diagnoses).
"""
import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.ensemble import IsolationForest

MIN_FORECAST_RECORDS = 3
MIN_ANOMALY_RECORDS = 5


def _daily(records, date_col, val_col):
    """Aggregates raw records to one value per calendar date (several entries on a day are summed)."""
    df = pd.DataFrame(records)
    if df.empty or date_col not in df or val_col not in df:
        return pd.DataFrame(columns=[date_col, val_col])
    df[date_col] = pd.to_datetime(df[date_col], errors="coerce")
    df[val_col] = pd.to_numeric(df[val_col], errors="coerce")
    df = df.dropna(subset=[date_col, val_col])
    return df.groupby(date_col, as_index=False)[val_col].sum().sort_values(date_col).reset_index(drop=True)


def _features(dates, origin):
    day = (dates - origin).dt.days.astype(float).values
    dow = dates.dt.dayofweek.values
    return np.column_stack([day, np.sin(2 * np.pi * dow / 7.0), np.cos(2 * np.pi * dow / 7.0)])


def forecast_egg_production(records, horizon_days=7):
    """Ridge regression on calendar-day trend + weekly seasonality.

    Uses the real calendar gap between records (not row position), so missing days do not distort the trend.
    """
    df = _daily(records, "production_date", "eggs_collected")
    if len(df) < MIN_FORECAST_RECORDS:
        return {"error": f"Insufficient historical data. At least {MIN_FORECAST_RECORDS} days of egg records are needed "
                         f"(you have {len(df)}). Add more daily egg production records and try again."}

    origin = df["production_date"].iloc[0]
    X = _features(df["production_date"], origin)
    y = df["eggs_collected"].astype(float).values

    model = Ridge(alpha=1.5).fit(X, y)
    fitted = model.predict(X)
    resid_std = float(np.std(y - fitted)) if len(y) > 3 else 0.0

    # Honest accuracy check: train on the earlier ~75% of days, test on the latest ~25%
    metrics = {"records_used": int(len(df)), "backtest_mae": None, "backtest_mape_pct": None}
    if len(df) >= 10:
        cut = int(len(df) * 0.75)
        m2 = Ridge(alpha=1.5).fit(X[:cut], y[:cut])
        pred_test = m2.predict(X[cut:])
        mae = float(np.mean(np.abs(pred_test - y[cut:])))
        metrics["backtest_mae"] = round(mae, 1)
        nz = y[cut:] > 0
        if nz.any():
            metrics["backtest_mape_pct"] = round(float(np.mean(np.abs(pred_test[nz] - y[cut:][nz]) / y[cut:][nz]) * 100), 1)

    n = len(df)
    confidence = "Low" if n < 7 else ("Moderate" if n < 21 else "Higher")
    warnings = []
    if n < 7:
        warnings.append(f"Only {n} days of data: the weekly pattern cannot be learned reliably, so treat this as a rough trend line.")
    if n < 21:
        warnings.append("Fewer than 3 weeks of records: accuracy improves as you log more days.")
    if len(df) >= 10 and metrics["backtest_mape_pct"] is not None:
        warnings.append(f"On the most recent held-out days the model was off by about {metrics['backtest_mape_pct']}% on average.")

    last_date = df["production_date"].iloc[-1]
    future_dates = pd.Series([last_date + pd.Timedelta(days=i) for i in range(1, horizon_days + 1)])
    preds = model.predict(_features(future_dates, origin))
    forecast = []
    for d, p in zip(future_dates, preds):
        p = max(0.0, float(p))
        forecast.append({
            "date": d.strftime("%Y-%m-%d"),
            "predicted_eggs": int(round(p)),
            "lower": int(round(max(0.0, p - 1.96 * resid_std))),
            "upper": int(round(p + 1.96 * resid_std)),
        })

    avg_hist = float(np.mean(y))
    avg_pred = float(np.mean([r["predicted_eggs"] for r in forecast]))
    pct = ((avg_pred - avg_hist) / avg_hist * 100) if avg_hist > 0 else 0.0
    trend = "upward" if pct > 1.5 else "downward" if pct < -1.5 else "stable"
    explanation = (
        f"Fitted on {n} daily records (average {round(avg_hist):,} eggs/day). The model projects a {trend} outlook "
        f"({pct:+.1f}% vs the historical average), averaging about {round(avg_pred):,} eggs/day over the next "
        f"{horizon_days} days. The shaded range is an approximate 95% band from past fit errors. "
        f"Forecasts assume stable flock size, feed and shed conditions; sudden events (heat, disease, culling) are not predicted."
    )
    return {
        "model": "Ridge Regression (calendar trend + weekly seasonality)",
        "confidence": confidence,
        "metrics": metrics,
        "warnings": warnings,
        "historical": [{"date": d.strftime("%Y-%m-%d"), "actual_eggs": int(e)} for d, e in zip(df["production_date"], y)],
        "forecast": forecast,
        "summary": {
            "total_predicted": int(sum(r["predicted_eggs"] for r in forecast)),
            "daily_average_predicted": int(round(avg_pred)),
            "daily_average_actual": int(round(avg_hist)),
            "slope_per_day": round(float(model.coef_[0]), 2),
            "explanation": explanation,
        },
    }


def detect_farm_anomalies(egg_records, feed_records, mortality_records):
    """Isolation Forest (scikit-learn) combined with z-score screening, per metric.

    Flags: sudden egg drops, unusually high feed intake, unexpected mortality increases.
    """
    alerts, notes = [], []

    def analyze(records, date_col, val_col, metric, direction):
        df = _daily(records, date_col, val_col)
        if len(df) < MIN_ANOMALY_RECORDS:
            notes.append(f"{metric}: only {len(df)} day(s) of data (need at least {MIN_ANOMALY_RECORDS}) - not analysed.")
            return
        vals = df[val_col].astype(float).values
        mean, std = float(np.mean(vals)), float(np.std(vals))
        if std == 0:
            return
        iso = IsolationForest(contamination=0.12, random_state=42).fit(vals.reshape(-1, 1))
        flags = iso.predict(vals.reshape(-1, 1))  # -1 = outlier

        for i, flag in enumerate(flags):
            val, z = float(vals[i]), (float(vals[i]) - mean) / std
            wrong_way = (direction == "drop" and z > 0) or (direction == "spike" and z < 0)
            if wrong_way:
                continue
            strong = abs(z) >= 2.0
            moderate = flag == -1 and abs(z) >= 1.5
            if not (strong or moderate):
                continue
            date = df[date_col].iloc[i].strftime("%Y-%m-%d")
            sev = "High" if abs(z) >= 2.5 else "Medium"
            pct = (val - mean) / mean * 100 if mean else 0.0
            if metric == "Egg Production":
                msg = (f"Unusual drop in egg collection on {date}: {int(val):,} eggs ({pct:.1f}% vs the {int(mean):,} average). "
                       f"Suggested checks: shed temperature, water supply, lighting, feed access, or ask a veterinarian.")
            elif metric == "Feed Consumption":
                msg = (f"Unusually high feed use on {date}: {val:.1f} kg ({pct:+.1f}% vs the {mean:.1f} kg average). "
                       f"Suggested checks: feeder calibration, spillage or pests, and weighing/recording errors.")
            else:
                msg = (f"Higher than usual bird mortality on {date}: {int(val)} birds (average {mean:.1f}/day). "
                       f"Suggested actions: review ventilation, heat and biosecurity logs, and contact a licensed veterinarian.")
            alerts.append({"date": date, "metric_type": metric, "observed_value": round(val, 2),
                           "baseline_mean": round(mean, 2), "z_score": round(z, 2), "severity": sev, "summary": msg})

    analyze(egg_records, "production_date", "eggs_collected", "Egg Production", "drop")
    analyze(feed_records, "consumption_date", "quantity_kg", "Feed Consumption", "spike")
    analyze(mortality_records, "mortality_date", "quantity", "Mortality", "spike")

    alerts.sort(key=lambda a: (a["date"], a["metric_type"]), reverse=True)
    return {
        "model": "Isolation Forest + z-score screening",
        "disclaimer": ("Early-warning notice: PoultryMind highlights statistical deviations in your own records. "
                       "An alert does NOT confirm disease or any specific cause; it is a prompt to inspect the farm and consult a veterinarian."),
        "anomaly_count": len(alerts),
        "alerts": alerts,
        "notes": notes,
    }
