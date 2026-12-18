
class Customer:
    def __init__(self, customer_id, name, phone, email):
        self.customer_id = customer_id
        self.name = name
        self.phone = phone
        self.email = email
        self.purchase_history = []

    def display_details(self):
        return {
            "customer_id": self.customer_id,
            "name": self.name,
            "phone": self.phone,
            "email": self.email
        }

    def add_purchase(self, bill):
        self.purchase_history.append(bill)

    def get_purchase_history(self):
        return self.purchase_history

    def update_contact(self, phone, email):
        self.phone = phone
        self.email = email
