
class Product:
    def __init__(self, product_id, name, category, price, quantity):
        self.product_id = product_id
        self.name = name
        self.category = category
        self.price = price
        self.quantity = quantity

    def display_details(self):
        return {
            "product_id": self.product_id,
            "name": self.name,
            "category": self.category,
            "price": self.price,
            "quantity": self.quantity
        }

    def update_price(self, new_price):
        if new_price <= 0:
            raise ValueError("Price must be positive")
        self.price = new_price

    def reduce_stock(self, amount):
        if amount <= 0:
            raise ValueError("Amount must be positive")
        if amount > self.quantity:
            raise ValueError("Insufficient stock")
        self.quantity -= amount

    def add_stock(self, amount):
        if amount <= 0:
            raise ValueError("Amount must be positive")
        self.quantity += amount
