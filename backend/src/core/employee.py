
class Employee:
    def __init__(self, employee_id, name, salary):
        self.employee_id = employee_id
        self.name = name
        self._salary = salary

    def display_details(self):
        return {
            "employee_id": self.employee_id,
            "name": self.name,
            "salary": self._salary
        }

    def calculate_salary(self):
        return self._salary


class Cashier(Employee):
    def __init__(self, employee_id, name, salary, counter_number):
        super().__init__(employee_id, name, salary)
        self.counter_number = counter_number

    def display_details(self):
        details = super().display_details()
        details["role"] = "Cashier"
        details["counter_number"] = self.counter_number
        return details

    def process_bill(self, cart):
        return cart.calculate_total()


class Manager(Employee):
    def __init__(self, employee_id, name, salary, department):
        super().__init__(employee_id, name, salary)
        self.department = department

    def display_details(self):
        details = super().display_details()
        details["role"] = "Manager"
        details["department"] = self.department
        return details
