import psycopg2
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error
import lightgbm as lgb
import shap
import pickle

# ---------------------------
# 1. Connect to PostgreSQL
# ---------------------------
conn = psycopg2.connect(
    host="localhost",
    database="energy_predict",
    user="postgres",
    password="Gouthu29*",
    port=5432
)

query = """
SELECT reading_time, global_active_power, voltage, global_intensity,
       sub_metering_1, sub_metering_2, sub_metering_3
FROM energy_data
ORDER BY reading_time;
"""

df = pd.read_sql(query, conn)
conn.close()

print("Data loaded:", df.shape)
print(df.head())

# ---------------------------
# 2. Preprocessing
# ---------------------------
df['reading_time'] = pd.to_datetime(df['reading_time'])

# Fill missing random
df = df.fillna(method='ffill').fillna(method='bfill')

# time-based features
df['hour'] = df['reading_time'].dt.hour
df['day'] = df['reading_time'].dt.day
df['month'] = df['reading_time'].dt.month
df['weekday'] = df['reading_time'].dt.weekday

# target & features
target = "global_active_power"
features = [c for c in df.columns if c not in ("reading_time", target)]

X = df[features]
y = df[target]

# ---------------------------
# 3. Train/Test Split
# ---------------------------
train_size = int(len(df) * 0.7)
X_train, X_test = X[:train_size], X[train_size:]
y_train, y_test = y[:train_size], y[train_size:]

# ---------------------------
# 4. Train LightGBM
# ---------------------------
model = lgb.LGBMRegressor(
    n_estimators=500,
    learning_rate=0.05,
    num_leaves=31
)

model.fit(X_train, y_train)

# ---------------------------
# 5. Evaluate
# ---------------------------
pred = model.predict(X_test)

mse = mean_squared_error(y_test, pred)
rmse = np.sqrt(mse)
mae = mean_absolute_error(y_test, pred)

print("RMSE:", rmse)
print("MAE:", mae)

# ---------------------------
# 6. Save Model
# ---------------------------
with open("energy_model.pkl", "wb") as f:
    pickle.dump(model, f)

print("Model saved as energy_model.pkl")

# ---------------------------
# 7. SHAP Explainability
# ---------------------------
explainer = shap.TreeExplainer(model)
shap_values = explainer.shap_values(X_test.head(500))

shap.summary_plot(shap_values, X_test.head(500), show=False)
print("SHAP summary generated (display not shown here).")
