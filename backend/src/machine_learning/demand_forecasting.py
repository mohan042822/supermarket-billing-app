
import joblib
import numpy as np
import pandas as pd

from pathlib import Path
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

PRODUCTS = {
    1: {"name": "Rice", "base_demand": 12},
    2: {"name": "Milk", "base_demand": 18},
    3: {"name": "Bread", "base_demand": 15},
    4: {"name": "Soap", "base_demand": 7},
    5: {"name": "Cooking Oil", "base_demand": 9},
}

FEATURES = [
    "product_id",
    "lag_1",
    "lag_7",
    "rolling_mean_7",
    "day_of_week",
    "month",
]

MODEL_DIR = Path(__file__).resolve().parent / "artifacts"
MODEL_PATH = MODEL_DIR / "demand_forecast_model.joblib"

MODEL_VERSION = 1


# --------------------------------------------------
# GENERATE SYNTHETIC DEMO DATA
# --------------------------------------------------

def generate_demo_data(days=180, seed=42):

    rng = np.random.default_rng(seed)

    dates = pd.date_range(
        end=pd.Timestamp.today().normalize() - pd.Timedelta(days=1),
        periods=days,
        freq="D",
    )

    records = []

    for product_id, product in PRODUCTS.items():

        for i, date in enumerate(dates):

            weekday_factor = (
                1.2 if date.dayofweek in [5, 6] else 1.0
            )

            trend_factor = 1 + (i / days) * 0.10

            demand = (
                product["base_demand"]
                * weekday_factor
                * trend_factor
            )

            units = max(
                0,
                int(round(demand + rng.normal(0, demand * 0.15)))
            )

            records.append({
                "date": date,
                "product_id": product_id,
                "product_name": product["name"],
                "units_sold": units,
            })

    return pd.DataFrame(records)


# --------------------------------------------------
# FEATURE ENGINEERING
# --------------------------------------------------

def create_features(data):

    df = data.sort_values(
        ["product_id", "date"]
    ).copy()

    grouped = df.groupby("product_id")["units_sold"]

    df["lag_1"] = grouped.shift(1)
    df["lag_7"] = grouped.shift(7)

    df["rolling_mean_7"] = grouped.transform(
        lambda values: values.shift(1).rolling(7).mean()
    )

    df["day_of_week"] = df["date"].dt.dayofweek
    df["month"] = df["date"].dt.month

    return df.dropna().reset_index(drop=True)


# --------------------------------------------------
# TRAIN AND SAVE MODEL
# --------------------------------------------------

def train_and_save_model():

    raw_data = generate_demo_data()
    data = create_features(raw_data)

    unique_dates = sorted(data["date"].unique())

    split_index = int(len(unique_dates) * 0.80)
    split_date = unique_dates[split_index]

    train = data[data["date"] < split_date]
    test = data[data["date"] >= split_date]

    model = RandomForestRegressor(
        n_estimators=200,
        max_depth=12,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1,
    )

    # Train using chronological training data.
    model.fit(train[FEATURES], train["units_sold"])

    # Evaluate on unseen future data.
    predictions = np.maximum(
        0,
        model.predict(test[FEATURES])
    )

    mae = mean_absolute_error(
        test["units_sold"],
        predictions
    )

    rmse = np.sqrt(
        mean_squared_error(
            test["units_sold"],
            predictions
        )
    )

    evaluation = {
        "split": "Chronological 80/20",
        "mae": round(float(mae), 3),
        "rmse": round(float(rmse), 3),
        "training_rows": len(train),
        "testing_rows": len(test),
    }

    # Retrain on all available demo data.
    model.fit(data[FEATURES], data["units_sold"])

    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    artifact = {
        "model": model,
        "evaluation": evaluation,
        "version": MODEL_VERSION,
        "features": FEATURES,
        "dataset_type": "SYNTHETIC_DEMO_DATA",
    }

    joblib.dump(artifact, MODEL_PATH)

    return artifact


# --------------------------------------------------
# LOAD MODEL
# --------------------------------------------------

def load_model():

    if not MODEL_PATH.exists():
        return train_and_save_model()

    artifact = joblib.load(MODEL_PATH)

    if (
        artifact.get("version") != MODEL_VERSION
        or artifact.get("features") != FEATURES
    ):
        return train_and_save_model()

    return artifact


# --------------------------------------------------
# FORECAST
# --------------------------------------------------

def run_demo_forecast(forecast_days=7):

    if (
        isinstance(forecast_days, bool)
        or not isinstance(forecast_days, int)
        or not 1 <= forecast_days <= 30
    ):
        raise ValueError(
            "Forecast days must be between 1 and 30"
        )

    # Recreate deterministic demo history.
    raw_data = generate_demo_data()

    # Load saved model instead of training on every request.
    artifact = load_model()
    model = artifact["model"]

    forecasts = []

    for product_id, product in PRODUCTS.items():

        history = (
            raw_data[
                raw_data["product_id"] == product_id
            ]
            .sort_values("date")["units_sold"]
            .tolist()
        )

        daily_forecast = []

        for offset in range(forecast_days):

            date = (
                raw_data["date"].max()
                + pd.Timedelta(days=offset + 1)
            )

            features = pd.DataFrame([{
                "product_id": product_id,
                "lag_1": history[-1],
                "lag_7": history[-7],
                "rolling_mean_7": np.mean(history[-7:]),
                "day_of_week": date.dayofweek,
                "month": date.month,
            }])[FEATURES]

            prediction = max(
                0,
                float(model.predict(features)[0])
            )

            prediction = round(prediction, 2)

            history.append(prediction)

            daily_forecast.append({
                "date": date.date().isoformat(),
                "predicted_units": prediction,
            })

        forecasts.append({
            "product_id": product_id,
            "product_name": product["name"],
            "forecast_units": round(
                sum(
                    item["predicted_units"]
                    for item in daily_forecast
                ),
                2,
            ),
            "daily_forecast": daily_forecast,
        })

    return {
        "dataset_type": artifact["dataset_type"],
        "model": "RandomForestRegressor",
        "model_version": artifact["version"],
        "model_status": "Loaded from saved artifact",
        "evaluation": artifact["evaluation"],
        "forecasts": forecasts,
    }
