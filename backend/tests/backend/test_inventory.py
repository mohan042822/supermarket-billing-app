
from src.core.product import Product
from src.core.inventory import Inventory

inventory = Inventory()

milk = Product(101, "Milk", "Dairy", 30, 8)
rice = Product(102, "Rice", "Grocery", 60, 50)

inventory.add_product(milk)
inventory.add_product(rice)

print("Inventory:", inventory.display_inventory())

print("Milk Stock:", inventory.check_stock(101))

inventory.update_stock(101, 20)

print("Updated Milk Stock:", inventory.check_stock(101))

print("Low Stock Alerts:", inventory.low_stock_alert())
