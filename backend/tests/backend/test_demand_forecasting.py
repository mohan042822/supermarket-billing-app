
from src.machine_learning.demand_forecasting import (
    run_demo_forecast,
    load_model,
    MODEL_PATH,
)


def test_random_forest_forecast():
    result = run_demo_forecast()

    assert result["model"] == "RandomForestRegressor"
    assert result["dataset_type"] == "SYNTHETIC_DEMO_DATA"
    assert result["evaluation"]["mae"] >= 0
    assert result["evaluation"]["rmse"] >= 0
    assert len(result["forecasts"]) == 5


def test_model_persistence():
    first = load_model()

    assert MODEL_PATH.exists()

    second = load_model()

    assert second["version"] == first["version"]
    assert second["evaluation"] == first["evaluation"]
    assert type(second["model"]).__name__ == "RandomForestRegressor"
