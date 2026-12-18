
from src.core.product import Product
from src.core.cart import Cart
from src.core.billing import Billing
from src.core.payment import CashPayment, UpiPayment

milk = Product(1, "Milk", "Dairy", 30, 50)
bread = Product(2, "Bread", "Bakery", 40, 30)

cart = Cart()
cart.add_product(milk, 2)
cart.add_product(bread, 3)

billing = Billing(cart, discount=10)

invoice = billing.generate_invoice()

payment = UpiPayment()
result = payment.process_payment(invoice["total"])

print("\nPayment Details:", result)
