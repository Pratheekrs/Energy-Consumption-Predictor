# --------------------------------------------------------
# app.py – FastAPI backend for Energy Prediction System
# --------------------------------------------------------

import os
import io
import json
import pickle
from datetime import datetime, timedelta
from typing import List

import numpy as np
import pandas as pd
import psycopg2
import matplotlib.pyplot as plt

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score


# --------------------------------------------------------
# CONFIGURATION
# --------------------------------------------------------
import os

DB_CONFIG = {
    "host": "localhost",
    "database": "energy_predict",
    "user": "postgres",
    "password": "Gouthu29*",
    "port": 5432
}


MODEL_PATH = os.path.join(os.path.dirname(__file__), "energy_model.pkl")
TARIFF = 12.0
HISTORY_LIMIT = 500


# --------------------------------------------------------
# FASTAPI APP INIT  (FIXED)
# --------------------------------------------------------
app = FastAPI(title="Energy Prediction API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # Allow frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------------
# DATABASE CONNECTION
# --------------------------------------------------------
def get_db_connection():
    return psycopg2.connect(**DB_CONFIG)


# --------------------------------------------------------
# LOAD ML MODEL
# --------------------------------------------------------
if not os.path.exists(MODEL_PATH):
    raise RuntimeError("Model file not found. Train the model first.")

with open(MODEL_PATH, "rb") as f:
    model = pickle.load(f)

MODEL_FEATURES = model.feature_name_


# --------------------------------------------------------
# FEATURE ENGINEERING
# --------------------------------------------------------
def add_features(df: pd.DataFrame):
    df["hour"] = df["reading_time"].dt.hour
    df["day"] = df["reading_time"].dt.day
    df["month"] = df["reading_time"].dt.month
    df["weekday"] = df["reading_time"].dt.weekday
    return df


# --------------------------------------------------------
# LOAD HISTORY
# --------------------------------------------------------
def load_history(limit: int = HISTORY_LIMIT):
    conn = get_db_connection()
    query = f"""
        SELECT reading_time, global_active_power, voltage, global_intensity,
               sub_metering_1, sub_metering_2, sub_metering_3
        FROM energy_data
        ORDER BY reading_time DESC
        LIMIT {limit};
    """
    df = pd.read_sql(query, conn)
    conn.close()

    df = df.sort_values("reading_time")
    df["reading_time"] = pd.to_datetime(df["reading_time"])
    return df


# --------------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------------
class PredictRequest(BaseModel):
    timestamps: List[datetime]


class PeriodRequest(BaseModel):
    hours: int = 24


class DWMRequest(BaseModel):
    daily_hours: int = 24
    weekly_hours: int = 24 * 7
    monthly_hours: int = 24 * 30


class CustomDevice(BaseModel):
    label: str
    kwh: float


class DevicePredictionRequest(BaseModel):
    sub_metering_1: float
    sub_metering_2: float
    sub_metering_3: float
    voltage: float
    global_intensity: float
    hours: int
    custom_devices: list[CustomDevice] = []
    custom_kwh: float = 0.0


class TariffSettings(BaseModel):
    tariff_per_kwh: float
    fixed_monthly_charge: float


# --------------------------------------------------------
# SETTINGS SAVE / LOAD  (FIXED & SAFE)
# --------------------------------------------------------
def save_setting(key: str, obj: dict):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO app_settings(key, value)
        VALUES (%s, %s)
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
    """, (key, json.dumps(obj)))
    conn.commit()
    cur.close()
    conn.close()


def load_setting(key: str, default=None):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT value FROM app_settings WHERE key=%s;", (key,))
    row = cur.fetchone()
    cur.close()
    conn.close()

    if not row:
        return default

    val = row[0]

    if isinstance(val, str):
        try:
            return json.loads(val)
        except:
            return default

    return val


# --------------------------------------------------------
# FORECAST FUNCTION
# --------------------------------------------------------
def forecast_hours(hours: int):
    df = load_history()
    last = df.iloc[-1]

    base_values = {
        "global_active_power": last["global_active_power"],
        "voltage": last["voltage"],
        "global_intensity": last["global_intensity"],
        "sub_metering_1": last["sub_metering_1"],
        "sub_metering_2": last["sub_metering_2"],
        "sub_metering_3": last["sub_metering_3"]
    }

    timestamps = [last["reading_time"] + timedelta(hours=i + 1) for i in range(hours)]
    future_df = pd.DataFrame([{"reading_time": ts, **base_values} for ts in timestamps])

    future_df = add_features(future_df)

    future_df["predicted_kwh"] = model.predict(future_df[MODEL_FEATURES], validate_features=False)
    future_df["predicted_bill"] = future_df["predicted_kwh"] * TARIFF

    return future_df


# --------------------------------------------------------
# ENDPOINTS
# --------------------------------------------------------
@app.get("/health")
def health_check():
    return {"status": "online", "model_features": MODEL_FEATURES}


@app.get("/latest-data")
def get_latest_data(limit: int = 20):
    df = load_history(limit)
    return df.to_dict(orient="records")


@app.post("/predict")
def predict_custom(req: PredictRequest):
    df = load_history()
    last = df.iloc[-1]

    base = {
        "global_active_power": last["global_active_power"],
        "voltage": last["voltage"],
        "global_intensity": last["global_intensity"],
        "sub_metering_1": last["sub_metering_1"],
        "sub_metering_2": last["sub_metering_2"],
        "sub_metering_3": last["sub_metering_3"]
    }

    rows = [{"reading_time": ts, **base} for ts in req.timestamps]
    df_future = pd.DataFrame(rows)
    df_future = add_features(df_future)

    preds = model.predict(df_future[MODEL_FEATURES], validate_features=False)

    df_future["predicted_kwh"] = preds
    df_future["predicted_bill"] = preds * TARIFF

    return {
        "predictions": df_future.to_dict(orient="records"),
        "total_kwh": float(df_future["predicted_kwh"].sum()),
        "total_bill": float(df_future["predicted_bill"].sum())
    }


@app.post("/predict-bill")
def predict_bill(req: PeriodRequest):
    df = forecast_hours(req.hours)
    return {
        "hours": req.hours,
        "total_kwh": float(df["predicted_kwh"].sum()),
        "total_bill": float(df["predicted_bill"].sum()),
        "details": df.to_dict(orient="records")
    }


@app.post("/predict-dwm")
def daily_weekly_monthly(req: DWMRequest):
    daily = forecast_hours(req.daily_hours)
    weekly = forecast_hours(req.weekly_hours)
    monthly = forecast_hours(req.monthly_hours)

    return {
        "daily_bill": float(daily["predicted_bill"].sum()),
        "weekly_bill": float(weekly["predicted_bill"].sum()),
        "monthly_bill": float(monthly["predicted_bill"].sum()),
        "daily_kwh": float(daily["predicted_kwh"].sum()),
        "weekly_kwh": float(weekly["predicted_kwh"].sum()),
        "monthly_kwh": float(monthly["predicted_kwh"].sum()),
    }


@app.post("/store-predictions")
def store_predictions(req: PeriodRequest):
    df = forecast_hours(req.hours)

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS predictions(
            prediction_time TIMESTAMPTZ PRIMARY KEY,
            predicted_kwh DOUBLE PRECISION,
            predicted_bill DOUBLE PRECISION
        );
    """)

    for _, row in df.iterrows():
        cur.execute("""
            INSERT INTO predictions(prediction_time, predicted_kwh, predicted_bill)
            VALUES (%s, %s, %s)
            ON CONFLICT (prediction_time)
            DO UPDATE SET
                predicted_kwh = EXCLUDED.predicted_kwh,
                predicted_bill = EXCLUDED.predicted_bill;
        """, (row["reading_time"], row["predicted_kwh"], row["predicted_bill"]))

    conn.commit()
    conn.close()

    return {"stored_records": len(df)}


@app.get("/graph/actual-vs-predicted")
def graph_actual_vs_predicted(hours: int = 24):
    df_hist = load_history(hours)
    df_pred = forecast_hours(hours)

    plt.figure(figsize=(10, 5))
    plt.plot(df_hist["reading_time"], df_hist["global_active_power"], label="Actual")
    plt.plot(df_pred["reading_time"], df_pred["predicted_kwh"], label="Predicted")
    plt.title("Actual vs Predicted Energy Consumption")
    plt.xlabel("Time")
    plt.ylabel("kWh")
    plt.legend()

    buf = io.BytesIO()
    plt.savefig(buf, format="png")
    plt.close()
    buf.seek(0)

    return StreamingResponse(buf, media_type="image/png")


@app.get("/graph/prediction-next-24h")
def graph_prediction_next():
    df_pred = forecast_hours(24)

    plt.figure(figsize=(10, 5))
    plt.plot(df_pred["reading_time"], df_pred["predicted_kwh"], label="Predicted Energy (kWh)")
    plt.title("Predicted Consumption for Next 24 Hours")
    plt.xlabel("Time")
    plt.ylabel("kWh")
    plt.legend()

    buf = io.BytesIO()
    plt.savefig(buf, format="png")
    plt.close()
    buf.seek(0)

    return StreamingResponse(buf, media_type="image/png")


@app.post("/predict-device")
def predict_device(req: DevicePredictionRequest):

    base_values = {
        "global_active_power": req.sub_metering_1 + req.sub_metering_2 + req.sub_metering_3 + req.custom_kwh,
        "voltage": req.voltage,
        "global_intensity": req.global_intensity,
        "sub_metering_1": req.sub_metering_1,
        "sub_metering_2": req.sub_metering_2,
        "sub_metering_3": req.sub_metering_3
    }

    df_hist = load_history()
    last_time = df_hist.iloc[-1]["reading_time"]

    timestamps = [last_time + timedelta(hours=i + 1) for i in range(req.hours)]

    df_future = pd.DataFrame([{"reading_time": ts, **base_values} for ts in timestamps])
    df_future = add_features(df_future)

    preds = model.predict(df_future[MODEL_FEATURES], validate_features=False)
    df_future["predicted_kwh"] = preds

    total_kwh = float(df_future["predicted_kwh"].sum())
    total_bill = total_kwh * TARIFF

    fixed_devices = [
        {"label": "Kitchen", "kwh": req.sub_metering_1},
        {"label": "Laundry", "kwh": req.sub_metering_2},
        {"label": "AC / Heating", "kwh": req.sub_metering_3}
    ]

    graph_data = fixed_devices + [{"label": d.label, "kwh": d.kwh} for d in req.custom_devices]

    return {
        "total_kwh": total_kwh,
        "total_bill": total_bill,
        "graphs": {"daily": graph_data}
    }


# --------------------------------------------------------
# ANALYTICS
# --------------------------------------------------------
@app.get("/analytics/monthly-bill")
def monthly_bill(months: int = 12):
    conn = get_db_connection()
    query = f"""
        WITH intervals AS (
            SELECT
                reading_time,
                global_active_power,
                EXTRACT(epoch FROM lead(reading_time)
                 OVER (ORDER BY reading_time) - reading_time) / 3600.0 AS hours_span
            FROM energy_data
            WHERE global_active_power IS NOT NULL
        )
        SELECT
            date_trunc('month', reading_time) AS period,
            SUM(global_active_power * hours_span) AS total_kwh
        FROM intervals
        WHERE hours_span IS NOT NULL
        GROUP BY period
        ORDER BY period DESC
        LIMIT {months};
    """
    df = pd.read_sql(query, conn)
    conn.close()

    if not df.empty:
        df['total_bill'] = df['total_kwh'] * TARIFF
        df = df.sort_values('period')
        return {
            "data": [
                {
                    "period": row["period"].isoformat(),
                    "total_kwh": float(row["total_kwh"] or 0),
                    "total_bill": float(row["total_bill"] or 0)
                }
                for _, row in df.iterrows()
            ]
        }

    return {"data": []}


@app.get("/analytics/weekly-bill")
def weekly_bill(weeks: int = 12):
    conn = get_db_connection()
    query = f"""
        WITH intervals AS (
            SELECT
                reading_time,
                global_active_power,
                EXTRACT(epoch FROM lead(reading_time)
                 OVER (ORDER BY reading_time) - reading_time) / 3600.0 AS hours_span
            FROM energy_data
            WHERE global_active_power IS NOT NULL
        )
        SELECT
            date_trunc('week', reading_time) AS period,
            SUM(global_active_power * hours_span) AS total_kwh
        FROM intervals
        WHERE hours_span IS NOT NULL
        GROUP BY period
        ORDER BY period DESC
        LIMIT {weeks};
    """
    df = pd.read_sql(query, conn)
    conn.close()

    if not df.empty:
        df['total_bill'] = df['total_kwh'] * TARIFF
        df = df.sort_values('period')
        return {
            "data": [
                {
                    "period": row["period"].isoformat(),
                    "total_kwh": float(row["total_kwh"] or 0),
                    "total_bill": float(row["total_bill"] or 0)
                }
                for _, row in df.iterrows()
            ]
        }

    return {"data": []}


# --------------------------------------------------------
# MODEL METRICS
# --------------------------------------------------------
@app.get("/model-metrics")
def model_metrics(test_ratio: float = 0.2):
    df = load_history(limit=5000)
    df["reading_time"] = pd.to_datetime(df["reading_time"])
    df = add_features(df)

    X = df[MODEL_FEATURES]
    y = df["global_active_power"]

    split_idx = int(len(df) * (1 - test_ratio))
    X_test = X.iloc[split_idx:]
    y_test = y.iloc[split_idx:]

    preds = model.predict(X_test, validate_features=False)

    mse = mean_squared_error(y_test, preds)
    rmse = mse ** 0.5
    mae = mean_absolute_error(y_test, preds)
    r2 = r2_score(y_test, preds)

    return {
        "mse": float(mse),
        "rmse": float(rmse),
        "mae": float(mae),
        "r2": float(r2),
        "test_size": len(X_test)
    }


# --------------------------------------------------------
# SETTINGS ENDPOINTS (TARIFF) - WORKING
# --------------------------------------------------------
@app.get("/settings/tariff")
def get_tariff():
    default = {
        "tariff_per_kwh": 12.0,
        "fixed_monthly_charge": 0.0
    }
    return load_setting("tariff", default)


@app.post("/settings/tariff")
def save_tariff(req: TariffSettings):
    obj = req.dict()
    save_setting("tariff", obj)
    return {"status": "saved", "data": obj}

@app.get("/ai/best-usage-time")
def best_usage_time(hours: int = 24):
    """
    AI heuristic to recommend best off-peak hours to run appliances
    based on predicted energy load & historical consumption.
    """

    # Load next 24h prediction
    future = forecast_hours(hours)

    # Compute avg predicted load
    avg_load = future["predicted_kwh"].mean()

    # Identify off-peak hours (load < 80% of average)
    off_peak = future[future["predicted_kwh"] < avg_load * 0.8]

    # Create human readable suggestions
    suggestions = []
    for _, row in off_peak.iterrows():
        suggestions.append({
            "time": row["reading_time"].isoformat(),
            "predicted_kwh": float(row["predicted_kwh"]),
            "reason": "Low predicted grid load → cheaper & efficient usage"
        })

    return {
        "best_hours": suggestions[:6],       # Top 6 off-peak hours
        "summary": {
            "avg_load": avg_load,
            "min_load": future["predicted_kwh"].min(),
            "max_load": future["predicted_kwh"].max()
        }
    }
@app.get("/analytics/device-vs-history")
def device_vs_history():
    """
    Compare today's device usage vs historical averages.
    """

    conn = get_db_connection()

    # Historical averages
    df_hist = pd.read_sql("""
        SELECT 
            AVG(sub_metering_1) AS kitchen_avg,
            AVG(sub_metering_2) AS laundry_avg,
            AVG(sub_metering_3) AS ac_avg
        FROM energy_data
        WHERE sub_metering_1 IS NOT NULL
          AND sub_metering_2 IS NOT NULL
          AND sub_metering_3 IS NOT NULL;
    """, conn)

    # Today’s usage (last 24 entries)
    df_today = pd.read_sql("""
        SELECT
            sub_metering_1,
            sub_metering_2,
            sub_metering_3
        FROM energy_data
        ORDER BY reading_time DESC
        LIMIT 24;
    """, conn)

    conn.close()

    # Sometimes DB returns empty values → handle safely
    today_sum = df_today.sum(numeric_only=True).fillna(0)

    return {
        "today": {
            "kitchen": float(today_sum.get("sub_metering_1", 0)),
            "laundry": float(today_sum.get("sub_metering_2", 0)),
            "ac": float(today_sum.get("sub_metering_3", 0)),
        },
        "historical_avg": {
            "kitchen": float(df_hist["kitchen_avg"].iloc[0] or 0),
            "laundry": float(df_hist["laundry_avg"].iloc[0] or 0),
            "ac": float(df_hist["ac_avg"].iloc[0] or 0),
        },
    }
