from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy import select
from database.connection import SessionLocal
from database.models import (
    OrderDB, OrderItemDB, ProductDB, CustomerDB
)
from database.models import (
    OrderDB,
    OrderItemDB,
    ProductDB,
    CustomerDB,
    StockMovementDB
)

GST_RATE = Decimal("0.05")


def money(value):
    return Decimal(str(value)).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )


def create_order(customer_id, items):
    if not isinstance(items, list) or not items:
        raise ValueError("At least one item is required")

    quantities = {}

    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Each item must be an object")

        product_id = item.get("product_id")
        quantity = item.get("quantity")

        if isinstance(product_id, bool) or isinstance(quantity, bool):
            raise ValueError("Invalid product ID or quantity")

        if not isinstance(product_id, int) or product_id <= 0:
            raise ValueError("Invalid product ID")

        if not isinstance(quantity, int) or quantity <= 0:
            raise ValueError("Quantity must be a positive integer")

        quantities[product_id] = (
            quantities.get(product_id, 0) + quantity
        )

    with SessionLocal() as db:
        try:
            if customer_id is not None:
                if isinstance(customer_id, bool) or not isinstance(customer_id, int):
                    raise ValueError("Invalid customer ID")

                if db.get(CustomerDB, customer_id) is None:
                    raise LookupError("Customer not found")

            products = {}

            for product_id in sorted(quantities):
                product = db.scalar(
                    select(ProductDB)
                    .where(ProductDB.id == product_id)
                    .with_for_update()
                )

                if product is None:
                    raise LookupError(
                        f"Product {product_id} not found"
                    )

                quantity = quantities[product_id]

                if product.quantity < quantity:
                    raise ValueError(
                        f"Insufficient stock for {product.name}"
                    )

                products[product_id] = product

            subtotal = Decimal("0.00")

            order = OrderDB(
                customer_id=customer_id,
                total=Decimal("0.00")
            )
            db.add(order)
            db.flush()

            for product_id, quantity in quantities.items():
                product = products[product_id]
                unit_price = money(product.price)

                subtotal += unit_price * quantity

                db.add(OrderItemDB(
                    order_id=order.id,
                    product_id=product_id,
                    quantity=quantity,
                    unit_price=unit_price
                ))

                product.quantity -= quantity
                db.add(StockMovementDB(
                    product_id = product_id,
                    movement_type = "OUT",
                    quantity = quantity,
                    note = f"Sale through order #{order.id}"
                ))

            subtotal = money(subtotal)
            gst = money(subtotal * GST_RATE)
            total = money(subtotal + gst)

            order.total = total
            db.commit()

            return {
                "order_id": order.id,
                "customer_id": customer_id,
                "subtotal": float(subtotal),
                "gst_rate": 5,
                "gst_amount": float(gst),
                "total": float(total)
            }

        except Exception:
            db.rollback()
            raise


def get_all_orders():
    with SessionLocal() as db:
        orders = db.scalars(
            select(OrderDB).order_by(OrderDB.created_at.desc())
        ).all()

        return [
            {
                "order_id": order.id,
                "customer_id": order.customer_id,
                "total": float(order.total),
                "created_at": order.created_at.isoformat()
            }
            for order in orders
        ]


def get_order_details(order_id):
    with SessionLocal() as db:
        order = db.get(OrderDB, order_id)

        if order is None:
            return None

        items = db.scalars(
            select(OrderItemDB).where(
                OrderItemDB.order_id == order_id
            )
        ).all()

        subtotal = sum(
            (money(item.unit_price) * item.quantity for item in items),
            Decimal("0.00")
        )

        return {
            "order_id": order.id,
            "customer_id": order.customer_id,
            "items": [
                {
                    "product_id": item.product_id,
                    "quantity": item.quantity,
                    "unit_price": float(item.unit_price),
                    "line_total": float(
                        money(item.unit_price) * item.quantity
                    )
                }
                for item in items
            ],
            "subtotal": float(money(subtotal)),
            "gst_amount": float(money(order.total - subtotal)),
            "total": float(order.total),
            "created_at": order.created_at.isoformat()
        }