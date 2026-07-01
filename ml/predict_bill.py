import psycopg2
import pandas as pd
import numpy as np
import pickle
from datetime import timedelta

# -----------------------------
# SETTINGS
# -----------------------------
TARIFF = 12  # Rs per kWh (change to your electricity tariff)
DB_NAME = "energy_predict"

# -----------------------------
# 1. CONNECT TO POSTGRESQL
# -----------------------------
conn = psycopg2.connect(
    host="localhost",
    database=DB_NAME,
    user="postgres",
    password="Gouthu29*",
    port=5432
)

# -----------------------------
# 2. LOAD TRAINED MODEL
# -----------------------------
with open("energy_model.pkl", "rb") as f:
    model = pickle.load(f)

print("Model loaded successfully.")

# -----------------------------
# 3. LOAD LATEST HISTORICAL DATA
# -----------------------------
query = """
SELECT reading_time, global_active_power, voltage, global_intensity,
       sub_metering_1, sub_metering_2, sub_metering_3
FROM energy_data
ORDER BY reading_time DESC
LIMIT 500;
"""

df = pd.read_sql(query, conn)
df = df.sort_values("reading_time")
df["reading_time"] = pd.to_datetime(df["reading_time"])

print("Loaded latest data:", df.shape)

# -----------------------------
# 4. FEATURE ENGINEERING
# -----------------------------
def add_features(data):
    data['hour'] = data['reading_time'].dt.hour
    data['day'] = data['reading_time'].dt.day
    data['month'] = data['reading_time'].dt.month
    data['weekday'] = data['reading_time'].dt.weekday
    return data

df = add_features(df)

# Model feature list (auto-detected)
FEATURES = model.feature_name_
print("\nModel was trained on features:", FEATURES)


# -----------------------------
# 5. FORECASTING FUNCTION
# -----------------------------
def forecast_period(hours, df, model):
    """Forecast future energy usage for given hours."""
    
    last_time = df['reading_time'].iloc[-1]

    # Create future timestamps
    future_times = [
        last_time + timedelta(hours=i+1) for i in range(hours)
    ]

    # Repeat last known readings for future prediction base
    future_df = pd.DataFrame({
        "reading_time": future_times,
        "global_active_power": df["global_active_power"].iloc[-1],
        "voltage": df["voltage"].iloc[-1],
        "global_intensity": df["global_intensity"].iloc[-1],
        "sub_metering_1": df["sub_metering_1"].iloc[-1],
        "sub_metering_2": df["sub_metering_2"].iloc[-1],
        "sub_metering_3": df["sub_metering_3"].iloc[-1]
    })

    future_df = add_features(future_df)

    # Predict using model
    predicted_power = model.predict(
        future_df[FEATURES],
        validate_features=False
    )

    future_df["predicted_kwh"] = predicted_power
    future_df["predicted_bill"] = future_df["predicted_kwh"] * TARIFF

    return future_df


# -----------------------------
# 6. PREDICT NEXT 24 HOURS
# -----------------------------
print("\n=== NEXT 24 HOURS PREDICTION ===")
daily_24 = forecast_period(24, df, model)
print(daily_24[["reading_time", "predicted_kwh", "predicted_bill"]])

print("\nTotal predicted consumption (24h):", daily_24["predicted_kwh"].sum(), "kWh")
print("Total predicted bill (24h): Rs", daily_24["predicted_bill"].sum())

# -----------------------------
# 7. DAILY BILL
# -----------------------------
print("\n================= DAILY BILL =================")
daily = forecast_period(24, df, model)
print("Daily kWh:", daily["predicted_kwh"].sum())
print("Daily Bill: Rs", daily["predicted_bill"].sum())

# -----------------------------
# 8. WEEKLY BILL
# -----------------------------
print("\n================= WEEKLY BILL (7 days) =================")
weekly = forecast_period(24 * 7, df, model)
print("Weekly kWh:", weekly["predicted_kwh"].sum())
print("Weekly Bill: Rs", weekly["predicted_bill"].sum())

# -----------------------------
# 9. MONTHLY BILL
# -----------------------------
print("\n================= MONTHLY BILL (30 days) =================")
monthly = forecast_period(24 * 30, df, model)
print("Monthly kWh:", monthly["predicted_kwh"].sum())
print("Monthly Bill: Rs", monthly["predicted_bill"].sum())
