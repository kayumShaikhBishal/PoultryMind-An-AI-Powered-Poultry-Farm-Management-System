import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.ensemble import IsolationForest
from datetime import datetime, timedelta


def forecast_egg_production(records, horizon_days=7):
    """
    Uses Ridge Regression with time-index & day-of-week cyclical features
    to forecast daily egg production transparently.
    """
    if not records or len(records) < 3:
        return {
            "error": "Insufficient historical data. At least 3 daily records are required for regression modeling."
        }

    df = pd.DataFrame(records)
    df["production_date"] = pd.to_datetime(df["production_date"])
    df = df.sort_values("production_date").reset_index(drop=True)
    df["day_index"] = np.arange(len(df))
    df["dow_sin"] = np.sin(2 * np.pi * df["production_date"].dt.dayofweek / 7.0)
    df["dow_cos"] = np.cos(2 * np.pi * df["production_date"].dt.dayofweek / 7.0)

    X = df[["day_index", "dow_sin", "dow_cos"]].values
    y = df["eggs_collected"].astype(float).values

    # Ridge regression prevents overfitting on short farm time series
    model = Ridge(alpha=1.5)
    model.fit(X, y)

    last_date = df["production_date"].iloc[-1]
    last_idx = df["day_index"].iloc[-1]

    future_rows = []
    for i in range(1, horizon_days + 1):
        f_date = last_date + timedelta(days=i)
        idx = last_idx + i
        dow_sin = np.sin(2 * np.pi * f_date.dayofweek / 7.0)
        dow_cos = np.cos(2 * np.pi * f_date.dayofweek / 7.0)
        pred = float(model.predict([[idx, dow_sin, dow_cos]])[0])
        pred = max(0, round(pred))
        future_rows.append({
            "date": f_date.strftime("%Y-%m-%d"),
            "predicted_eggs": pred
        })

    slope = float(model.coef_[0])
    avg_hist = float(np.mean(y))
    avg_pred = float(np.mean([r["predicted_eggs"] for r in future_rows]))
    pct_change = ((avg_pred - avg_hist) / avg_hist * 100) if avg_hist > 0 else 0

    trend_desc = (
        f"upward (+{pct_change:.1f}% vs. historical average)"
        if pct_change > 1.5
        else f"downward ({pct_change:.1f}% vs. historical average)"
        if pct_change < -1.5
        else f"stable ({pct_change:+.1f}% vs. historical average)"
    )

    explanation = (
        f"Based on {len(df)} historical daily records (average {round(avg_hist):,} eggs/day), "
        f"the Ridge Regression model projects a {trend_desc} trajectory over the next {horizon_days} days, "
        f"averaging {round(avg_pred):,} eggs/day. Note: Statistical forecasts assume consistent flock size, "
        f"nutrition, and ambient shed conditions."
    )

    return {
        "model": "Ridge Regression (Time-Trend + Weekly Seasonality)",
        "historical": [
            {"date": d.strftime("%Y-%m-%d"), "actual_eggs": int(e)}
            for d, e in zip(df["production_date"], y)
        ],
        "forecast": future_rows,
        "summary": {
            "total_predicted": sum(r["predicted_eggs"] for r in future_rows),
            "daily_average_predicted": round(avg_pred),
            "slope_per_day": round(slope, 2),
            "explanation": explanation
        }
    }


def detect_farm_anomalies(egg_records, feed_records, mortality_records):
    """
    Combines Scikit-learn Isolation Forest (multivariate outlier detection)
    with statistical Z-score thresholds to flag unusual operational patterns.
    Explicitly avoids medical/disease diagnosis claims.
    """
    alerts = []

    def analyze_series(records, date_col, val_col, metric_name, direction="both"):
        if len(records) < 5:
            return
        df = pd.DataFrame(records)
        df[date_col] = pd.to_datetime(df[date_col])
        df = df.sort_values(date_col).reset_index(drop=True)
        vals = df[val_col].astype(float).values.reshape(-1, 1)

        iso = IsolationForest(contamination=0.12, random_state=42)
        preds = iso.fit_predict(vals)  # -1 indicates anomaly

        mean_val = float(np.mean(vals))
        std_val = float(np.std(vals)) if np.std(vals) > 0 else 1.0

        for idx, flag in enumerate(preds):
            val = float(vals[idx][0])
            z_score = (val - mean_val) / std_val
            date_str = df[date_col].iloc[idx].strftime("%Y-%m-%d")

            if flag == -1 or abs(z_score) >= 2.0:
                if direction == "drop" and z_score > -1.5:
                    continue
                if direction == "spike" and z_score < 1.5:
                    continue

                severity = "High" if abs(z_score) >= 2.5 else "Medium"
                pct_diff = ((val - mean_val) / mean_val * 100) if mean_val else 0

                if metric_name == "Egg Production":
                    msg = (
                        f"Unusual drop in egg collection on {date_str}: {int(val):,} eggs "
                        f"({pct_diff:.1f}% vs. {int(mean_val):,} baseline). Recommended check: "
                        f"inspect shed temperature, water line pressure, lighting schedule, or consult a veterinarian."
                    )
                elif metric_name == "Feed Consumption":
                    msg = (
                        f"Unusual feed intake spike on {date_str}: {val:.1f} kg "
                        f"(+{pct_diff:.1f}% vs. {mean_val:.1f} kg baseline). Recommended check: "
                        f"verify feeder calibration, check for feed spillage/rodents, or review weighing logs."
                    )
                else:
                    msg = (
                        f"Elevated bird mortality recorded on {date_str}: {int(val)} birds "
                        f"(baseline average: {mean_val:.1f}/day). Recommended action: "
                        f"review ventilation/biosecurity logs and contact a licensed veterinarian for clinical assessment."
                    )

                alerts.append({
                    "date": date_str,
                    "metric_type": metric_name,
                    "observed_value": round(val, 2),
                    "baseline_mean": round(mean_val, 2),
                    "z_score": round(z_score, 2),
                    "severity": severity,
                    "summary": msg
                })

    analyze_series(egg_records, "production_date", "eggs_collected", "Egg Production", direction="drop")
    analyze_series(feed_records, "consumption_date", "quantity_kg", "Feed Consumption", direction="spike")
    analyze_series(mortality_records, "mortality_date", "quantity", "Mortality", direction="spike")

    alerts.sort(key=lambda x: x["date"], reverse=True)
    return {
        "model": "Isolation Forest + Modified Z-Score Statistical Screening",
        "disclaimer": (
            "Operational Decision-Support Notice: PoultryMind detects statistical deviations in farm telemetry. "
            "Anomalies indicate unusual operational patterns and do NOT constitute a veterinary or medical disease diagnosis."
        ),
        "anomaly_count": len(alerts),
        "alerts": alerts
    }