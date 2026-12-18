
from abc import ABC, abstractmethod
import uuid


class Payment(ABC):

    @abstractmethod
    def process_payment(self, amount):
        pass


class CashPayment(Payment):

    def process_payment(self, amount):
        return {
            "transaction_id": str(uuid.uuid4())[:8],
            "method": "Cash",
            "amount": round(amount, 2),
            "status": "Success"
        }


class CardPayment(Payment):

    def process_payment(self, amount):
        return {
            "transaction_id": str(uuid.uuid4())[:8],
            "method": "Card",
            "amount": round(amount, 2),
            "status": "Success"
        }


class UpiPayment(Payment):

    def process_payment(self, amount):
        return {
            "transaction_id": str(uuid.uuid4())[:8],
            "method": "UPI",
            "amount": round(amount, 2),
            "status": "Success"
        }
