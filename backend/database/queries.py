
from sqlalchemy import select
from database.connection import SessionLocal
from database.models import ProductDB, CustomerDB


def add_product(name, category, price, quantity):
    with SessionLocal() as db:
        try:
            product = ProductDB(
                name=name,
                category=category,
                price=price,
                quantity=quantity
            )
            db.add(product)
            db.commit()
            db.refresh(product)
            return product.id
        except Exception:
            db.rollback()
            raise


def get_all_products():
    with SessionLocal() as db:
        return db.scalars(
            select(ProductDB).order_by(ProductDB.id)
        ).all()


def get_product(product_id):
    with SessionLocal() as db:
        return db.get(ProductDB, product_id)


def update_stock(product_id, quantity):
    with SessionLocal() as db:
        try:
            product = db.get(ProductDB, product_id)

            if product is None:
                raise ValueError("Product not found")

            new_quantity = product.quantity + quantity

            if new_quantity < 0:
                raise ValueError("Insufficient stock")

            product.quantity = new_quantity
            db.commit()
            return product.quantity

        except Exception:
            db.rollback()
            raise


def add_customer(name, phone, email):
    with SessionLocal() as db:
        try:
            customer = CustomerDB(
                name=name,
                phone=phone,
                email=email
            )
            db.add(customer)
            db.commit()
            db.refresh(customer)
            return customer.id
        except Exception:
            db.rollback()
            raise
