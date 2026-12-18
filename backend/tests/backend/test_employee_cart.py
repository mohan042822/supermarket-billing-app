
from src.core.employee import Cashier, Manager
from src.core.product import Product
from src.core.cart import Cart

cashier = Cashier(101, "Arun", 20000, 1)
manager = Manager(102, "Kumar", 40000, "Sales")

print(cashier.display_details())
print(manager.display_details())

milk = Product(1, "Milk", "Dairy", 30, 50)
bread = Product(2, "Bread", "Bakery", 40, 30)

cart = Cart()

cart.add_product(milk, 2)
cart.add_product(bread, 3)

print("Cart:", cart.display_cart())
print("Total:", cart.calculate_total())
