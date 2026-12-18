from datetime import datetime, timedelta
from sqlalchemy import select, func
from database.connection import SessionLocal
from database.models import OrderDB, OrderItemDB, ProductDB


def get_summary():
    with SessionLocal() as db:
        total_orders = db.scalar(
            select(func.count(OrderDB.id))
        ) or 0

        total_revenue = db.scalar(
            select(func.coalesce(func.sum(OrderDB.total), 0))
        )

        average_order = (
            float(total_revenue) / total_orders
            if total_orders else 0
        )

        return {
            "total_orders": total_orders,
            "total_revenue": round(float(total_revenue), 2),
            "average_order_value": round(average_order, 2)
        }


def get_sales_trend(period="daily", days=30):
    if period not in {"daily", "weekly", "monthly"}:
        raise ValueError("Period must be daily, weekly or monthly")

    if isinstance(days, bool) or not isinstance(days, int) or not 1 <= days <= 365:
        raise ValueError("Days must be between 1 and 365")

    trunc_unit = {
        "daily": "day",
        "weekly": "week",
        "monthly": "month"
    }[period]

    start_date = datetime.utcnow() - timedelta(days=days)

    with SessionLocal() as db:
        bucket = func.date_trunc(
            trunc_unit, OrderDB.created_at
        ).label("period")

        results = db.execute(
            select(
                bucket,
                func.count(OrderDB.id),
                func.coalesce(func.sum(OrderDB.total), 0)
            )
            .where(OrderDB.created_at >= start_date)
            .group_by(bucket)
            .order_by(bucket)
        ).all()

        return [
            {
                "period": row[0].isoformat(),
                "orders": row[1],
                "revenue": round(float(row[2]), 2)
            }
            for row in results
        ]


def get_top_products(limit=10):
    if isinstance(limit, bool) or not isinstance(limit, int) or not 1 <= limit <= 100:
        raise ValueError("Limit must be between 1 and 100")

    with SessionLocal() as db:
        results = db.execute(
            select(
                ProductDB.id,
                ProductDB.name,
                func.sum(OrderItemDB.quantity).label("units_sold"),
                func.sum(
                    OrderItemDB.quantity * OrderItemDB.unit_price
                ).label("revenue")
            )
            .join(
                OrderItemDB,
                ProductDB.id == OrderItemDB.product_id
            )
            .group_by(ProductDB.id, ProductDB.name)
            .order_by(func.sum(OrderItemDB.quantity).desc())
            .limit(limit)
        ).all()

        return [
            {
                "product_id": row[0],
                "product_name": row[1],
                "units_sold": int(row[2]),
                "revenue": round(float(row[3]), 2)
            }
            for row in results
        ]


def get_category_sales():
    with SessionLocal() as db:
        results = db.execute(
            select(
                ProductDB.category,
                func.sum(OrderItemDB.quantity).label("units_sold"),
                func.sum(
                    OrderItemDB.quantity * OrderItemDB.unit_price
                ).label("revenue")
            )
            .join(
                OrderItemDB,
                ProductDB.id == OrderItemDB.product_id
            )
            .group_by(ProductDB.category)
            .order_by(func.sum(
                OrderItemDB.quantity * OrderItemDB.unit_price
            ).desc())
        ).all()

        return [
            {
                "category": row[0] or "Uncategorized",
                "units_sold": int(row[1]),
                "revenue": round(float(row[2]), 2)
            }
            for row in results
        ]
        

def get_demand_forecast(history_days=7, forecast_days=7):
    if not isinstance(history_days, int) or isinstance(history_days, bool) or not 1 <= history_days <= 90:
        raise ValueError("History days must be between 1 and 90")

    if not isinstance(forecast_days, int) or isinstance(forecast_days, bool) or not 1 <= forecast_days <= 30:
        raise ValueError("Forecast days must be between 1 and 30")

    today = datetime.utcnow().date()
    start_date = today - timedelta(days=history_days - 1)

    start_datetime = datetime.combine(start_date, datetime.min.time())
    end_datetime = datetime.combine(
        today + timedelta(days=1), datetime.min.time()
    )

    with SessionLocal() as db:
        products = db.execute(
            select(ProductDB.id, ProductDB.name, ProductDB.quantity)
            .order_by(ProductDB.name)
        ).all()

        sales = db.execute(
            select(
                OrderItemDB.product_id,
                func.date(OrderDB.created_at).label("sale_date"),
                func.sum(OrderItemDB.quantity).label("units_sold")
            )
            .join(OrderDB, OrderDB.id == OrderItemDB.order_id)
            .where(
                OrderDB.created_at >= start_datetime,
                OrderDB.created_at < end_datetime
            )
            .group_by(
                OrderItemDB.product_id,
                func.date(OrderDB.created_at)
            )
        ).all()

        sales_by_product = {}

        for row in sales:
            sales_by_product.setdefault(row.product_id, {})[
                row.sale_date
            ] = int(row.units_sold)

        forecasts = []

        for product in products:
            daily_sales = sales_by_product.get(product.id, {})

            historical_units = sum(
                daily_sales.get(
                    start_date + timedelta(days=offset), 0
                )
                for offset in range(history_days)
            )

            average_daily_demand = historical_units / history_days

            daily_forecast = [
                {
                    "date": (
                        today + timedelta(days=offset + 1)
                    ).isoformat(),
                    "predicted_units": round(average_daily_demand, 2)
                }
                for offset in range(forecast_days)
            ]

            forecasts.append({
                "product_id": product.id,
                "product_name": product.name,
                "current_stock": product.quantity,
                "historical_units": historical_units,
                "average_daily_demand": round(
                    average_daily_demand, 2
                ),
                "forecast_units": round(
                    average_daily_demand * forecast_days, 2
                ),
                "forecast_days": forecast_days,
                "method": "7-day moving average",
                "confidence": "Low",
                "daily_forecast": daily_forecast
            })

        return forecasts
