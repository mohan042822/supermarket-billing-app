from sqlalchemy import select
from database.connection import SessionLocal
from database.models import ProductDB, StockMovementDB


def record_stock_movement(product_id, movement_type, quantity, note=None):
    if isinstance(product_id, bool) or not isinstance(product_id, int) or product_id <= 0:
        raise ValueError("Invalid product ID")

    if isinstance(quantity, bool) or not isinstance(quantity, int) or quantity <= 0:
        raise ValueError("Quantity must be a positive integer")

    if movement_type not in {"IN", "OUT"}:
        raise ValueError("Movement type must be IN or OUT")

    with SessionLocal() as db:
        try:
            product = db.scalar(
                select(ProductDB)
                .where(ProductDB.id == product_id)
                .with_for_update()
            )

            if product is None:
                raise LookupError("Product not found")

            if movement_type == "IN":
                product.quantity += quantity
            else:
                if product.quantity < quantity:
                    raise ValueError("Insufficient stock")
                product.quantity -= quantity

            movement = StockMovementDB(
                product_id=product_id,
                movement_type=movement_type,
                quantity=quantity,
                note=note
            )

            db.add(movement)
            db.commit()

            return product.quantity

        except Exception:
            db.rollback()
            raise


def get_inventory():
    with SessionLocal() as db:
        products = db.scalars(
            select(ProductDB).order_by(ProductDB.name)
        ).all()

        return [
            {
                "product_id": p.id,
                "name": p.name,
                "category": p.category,
                "price": float(p.price),
                "quantity": p.quantity
            }
            for p in products
        ]


def get_low_stock(threshold=10):
    with SessionLocal() as db:
        products = db.scalars(
            select(ProductDB)
            .where(ProductDB.quantity <= threshold)
            .order_by(ProductDB.quantity)
        ).all()

        return [
            {
                "product_id": p.id,
                "name": p.name,
                "quantity": p.quantity,
                "alert": "Low stock"
            }
            for p in products
        ]


def get_stock_movements(product_id):
    with SessionLocal() as db:
        movements = db.scalars(
            select(StockMovementDB)
            .where(StockMovementDB.product_id == product_id)
            .order_by(StockMovementDB.created_at.desc())
        ).all()

        return [
            {
                "movement_id": m.id,
                "product_id": m.product_id,
                "movement_type": m.movement_type,
                "quantity": m.quantity,
                "note": m.note,
                "created_at": m.created_at.isoformat()
            }
            for m in movements
        ]