from sqlalchemy import select, func
from sqlalchemy.orm import aliased

from database.connection import SessionLocal
from database.models import (
    CustomerDB,
    OrderDB,
    OrderItemDB,
    ProductDB
)


def get_recommendations(customer_id, cart_product_ids=None, limit=5):
    if not isinstance(customer_id, int) or isinstance(customer_id, bool) or customer_id <= 0:
        raise ValueError("Invalid customer ID")

    if not isinstance(limit, int) or isinstance(limit, bool) or not 1 <= limit <= 20:
        raise ValueError("Limit must be between 1 and 20")

    cart_product_ids = set(cart_product_ids or [])

    with SessionLocal() as db:
        customer = db.get(CustomerDB, customer_id)

        if customer is None:
            raise LookupError("Customer not found")

        # Products previously purchased by this customer.
        purchased_ids = db.scalars(
            select(OrderItemDB.product_id)
            .join(OrderDB, OrderDB.id == OrderItemDB.order_id)
            .where(OrderDB.customer_id == customer_id)
            .distinct()
        ).all()

        if not purchased_ids:
            return []

        source = aliased(OrderItemDB)
        candidate = aliased(OrderItemDB)

        # Find products purchased in the same orders as this
        # customer's previously purchased products.
        results = db.execute(
            select(
                ProductDB.id,
                ProductDB.name,
                ProductDB.category,
                ProductDB.price,
                ProductDB.quantity,
                func.count(func.distinct(candidate.order_id)).label("score")
            )
            .join(candidate, candidate.product_id == ProductDB.id)
            .join(source, source.order_id == candidate.order_id)
            .where(
                source.product_id.in_(purchased_ids),
                candidate.product_id != source.product_id,
                ProductDB.quantity > 0
            )
            .group_by(
                ProductDB.id,
                ProductDB.name,
                ProductDB.category,
                ProductDB.price,
                ProductDB.quantity
            )
            .order_by(
                func.count(func.distinct(candidate.order_id)).desc(),
                ProductDB.name.asc()
            )
        ).all()

        recommendations = []

        for row in results:
            if row.id in cart_product_ids:
                continue

            recommendations.append({
                "product_id": row.id,
                "product_name": row.name,
                "category": row.category,
                "price": float(row.price),
                "available_stock": row.quantity,
                "score": row.score,
                "reason": "Frequently bought alongside your previous purchases"
            })

            if len(recommendations) >= limit:
                break

        return recommendations