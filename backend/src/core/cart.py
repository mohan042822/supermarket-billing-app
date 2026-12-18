
class Cart:
    def __init__(self):
        self.items = {}

    def add_product(self, product, quantity):
        if quantity <= 0:
            raise ValueError("Quantity must be positive")

        if quantity > product.quantity:
            raise ValueError("Insufficient stock")

        product_key = product.product_id

        if product_key in self.items:
            self.items[product_key]["quantity"] += quantity
        else:
            self.items[product_key] = {
                "product": product,
                "quantity": quantity
            }

    def remove_product(self, product_id):
        if product_id not in self.items:
            raise ValueError("Product not found in cart")

        del self.items[product_id]

    def calculate_total(self):
        total = 0

        for item in self.items.values():
            product = item["product"]
            quantity = item["quantity"]
            total += product.price * quantity

        return round(total, 2)

    def display_cart(self):
        cart_details = []

        for item in self.items.values():
            product = item["product"]
            quantity = item["quantity"]

            cart_details.append({
                "product": product.name,
                "quantity": quantity,
                "price": product.price,
                "subtotal": product.price * quantity
            })

        return cart_details
