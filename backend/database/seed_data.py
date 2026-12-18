
from database.connection import Base, engine, SessionLocal
from database.models import ProductDB, CustomerDB

Base.metadata.create_all(bind=engine)

products = [
    ("Milk", "Dairy", 30, 50),
    ("Bread", "Bakery", 40, 30),
    ("Rice", "Grocery", 60, 100),
    ("Sugar", "Grocery", 45, 80),
    ("Eggs", "Dairy", 7, 200)
]

with SessionLocal() as db:
    for name, category, price, quantity in products:
        exists = db.query(ProductDB).filter_by(
            name=name
        ).first()

        if not exists:
            db.add(ProductDB(
                name=name,
                category=category,
                price=price,
                quantity=quantity
            ))

    db.commit()

print("Database tables created and sample products inserted.")
