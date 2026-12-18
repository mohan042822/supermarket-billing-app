
from datetime import date


class Inventory:
    def __init__(self):
        self.products = {}

    def add_product(self, product):
        if product.product_id in self.products:
            raise ValueError("Product already exists")

        self.products[product.product_id] = product

    def remove_product(self, product_id):
        if product_id not in self.products:
            raise ValueError("Product not found")

        del self.products[product_id]

    def update_stock(self, product_id, quantity):
        product = self.products.get(product_id)

        if product is None:
            raise ValueError("Product not found")

        if quantity > 0:
            product.add_stock(quantity)
        else:
            product.reduce_stock(abs(quantity))

    def check_stock(self, product_id):
        product = self.products.get(product_id)

        if product is None:
            raise ValueError("Product not found")

        return product.quantity

    def low_stock_alert(self, threshold=10):
        return [
            product.name
            for product in self.products.values()
            if product.quantity <= threshold
        ]

    def display_inventory(self):
        return [
            product.display_details()
            for product in self.products.values()
        ]
