
from datetime import datetime
import uuid


class Billing:
    GST_RATE = 0.05

    def __init__(self, cart, discount=0):
        self.bill_id = str(uuid.uuid4())[:8].upper()
        self.cart = cart
        self.discount = discount
        self.created_at = datetime.now()

    def calculate_bill(self):
        subtotal = self.cart.calculate_total()

        if not 0 <= self.discount <= 100:
            raise ValueError("Discount must be between 0 and 100")

        discount_amount = subtotal * self.discount / 100
        taxable_amount = subtotal - discount_amount
        gst = taxable_amount * self.GST_RATE
        final_total = taxable_amount + gst

        return {
            "bill_id": self.bill_id,
            "date": self.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "subtotal": round(subtotal, 2),
            "discount": round(discount_amount, 2),
            "gst": round(gst, 2),
            "total": round(final_total, 2)
        }

    def generate_invoice(self):
        bill = self.calculate_bill()

        print("\n===== SUPERMARKET INVOICE =====")
        print("Bill ID:", bill["bill_id"])

        for item in self.cart.display_cart():
            print(
                item["product"],
                "x", item["quantity"],
                "=", item["subtotal"]
            )

        print("-------------------------------")
        print("Subtotal:", bill["subtotal"])
        print("Discount:", bill["discount"])
        print("GST:", bill["gst"])
        print("Grand Total:", bill["total"])

        return bill
