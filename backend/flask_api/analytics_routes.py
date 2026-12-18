
from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError
from src.machine_learning.demand_forecasting import run_demo_forecast
from src.machine_learning.customer_segmentation import (run_customer_segmentation)

from database.analytics_queries import (
    get_summary,
    get_sales_trend,
    get_top_products,
    get_category_sales,
    get_demand_forecast
)

analytics_bp = Blueprint(
    "analytics", __name__, url_prefix="/api/analytics"
)


@analytics_bp.route("/summary", methods=["GET"])
def summary():
    try:
        return jsonify(get_summary()), 200
    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500


@analytics_bp.route("/sales-trend", methods=["GET"])
def sales_trend():
    period = request.args.get("period", "daily")
    days = request.args.get("days", default="30")

    try:
        days = int(days)
        return jsonify(get_sales_trend(period, days)), 200
    except (ValueError, TypeError) as error:
        return jsonify({"error": str(error)}), 400
    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500


@analytics_bp.route("/top-products", methods=["GET"])
def top_products():
    limit = request.args.get("limit", default="10")

    try:
        limit = int(limit)
        return jsonify(get_top_products(limit)), 200
    except (ValueError, TypeError) as error:
        return jsonify({"error": str(error)}), 400
    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500


@analytics_bp.route("/category-sales", methods=["GET"])
def category_sales():
    try:
        return jsonify(get_category_sales()), 200
    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500


@analytics_bp.route("/forecast", methods=["GET"])
def demand_forecast():
    try:
        history_days = int(request.args.get("history_days", 7))
        forecast_days = int(request.args.get("forecast_days", 7))

        result = get_demand_forecast(
            history_days=history_days,
            forecast_days=forecast_days
        )

        return jsonify(result), 200

    except (ValueError, TypeError) as error:
        return jsonify({"error": str(error)}), 400

    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500
    
@analytics_bp.route("/forecast/ml-demo", methods=["GET"])
def ml_demand_forecast():
    try:
        forecast_days = int(request.args.get("forecast_days", 7))
        result = run_demo_forecast(forecast_days)
        return jsonify(result), 200

    except (ValueError, TypeError) as error:
        return jsonify({"error": str(error)}), 400

@analytics_bp.route("/customer-segmentation", methods=["GET"])
def customer_segmentation():
    try:
        result = run_customer_segmentation()
        return jsonify(result), 200

    except SQLAlchemyError:
        return jsonify({
            "error": "Database error during customer segmentation"
        }), 500

    except Exception:
        return jsonify({
            "error": "Customer segmentation failed"
        }), 500

