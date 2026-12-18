
from src.core.product import Product
from src.core.customer import Customer

product = Product(101, "Milk", "Dairy", 30, 50)

print(product.display_details())

product.reduce_stock(5)
print("Remaining stock:", product.quantity)

customer = Customer(
    1, "Arun", "9876543210", "arun@gmail.com"
)

customer.add_purchase({"bill_id": 1001, "total": 150})

print(customer.display_details())
print(customer.get_purchase_history())
