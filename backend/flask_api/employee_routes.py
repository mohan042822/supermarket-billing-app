
from flask import Blueprint, request, jsonify
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from database.connection import SessionLocal
from database.models import EmployeeDB

employee_bp = Blueprint(
    "employees",
    __name__,
    url_prefix="/api/employees"
)

ALLOWED_ROLES = {"Cashier", "Manager", "Admin"}


def validate_employee(data):
    name = data.get("name")
    role = data.get("role")
    salary = data.get("salary")

    if not isinstance(name, str) or not name.strip():
        raise ValueError("Valid employee name required")

    if not isinstance(role, str) or role not in ALLOWED_ROLES:
        raise ValueError("Role must be Cashier, Manager or Admin")

    if isinstance(salary, bool):
        raise ValueError("Invalid salary")

    salary = float(salary)

    if salary <= 0:
        raise ValueError("Salary must be positive")

    return name.strip(), role, salary


# GET: All employees
@employee_bp.route("/", methods=["GET"])
def list_employees():
    with SessionLocal() as db:
        employees = db.query(EmployeeDB).order_by(
            EmployeeDB.id
        ).all()

        return jsonify([
            {
                "id": e.id,
                "name": e.name,
                "role": e.role,
                "salary": float(e.salary)
            }
            for e in employees
        ]), 200


# GET: Employee by ID
@employee_bp.route("/<int:employee_id>", methods=["GET"])
def get_employee(employee_id):
    with SessionLocal() as db:
        employee = db.get(EmployeeDB, employee_id)

        if employee is None:
            return jsonify({"error": "Employee not found"}), 404

        return jsonify({
            "id": employee.id,
            "name": employee.name,
            "role": employee.role,
            "salary": float(employee.salary)
        }), 200


# POST: Create employee
@employee_bp.route("/", methods=["POST"])
def create_employee():
    data = request.get_json(silent=True) or {}

    try:
        name, role, salary = validate_employee(data)

        with SessionLocal() as db:
            employee = EmployeeDB(
                name=name,
                role=role,
                salary=salary
            )

            db.add(employee)
            db.commit()
            db.refresh(employee)

            return jsonify({
                "message": "Employee created successfully",
                "id": employee.id
            }), 201

    except (ValueError, TypeError):
        return jsonify({"error": "Invalid employee data"}), 400
    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500


# PUT: Update employee
@employee_bp.route("/<int:employee_id>", methods=["PUT"])
def update_employee(employee_id):
    data = request.get_json(silent=True) or {}

    allowed = {"name", "role", "salary"}

    if not data or not set(data).issubset(allowed):
        return jsonify({"error": "Invalid update fields"}), 400

    try:
        with SessionLocal() as db:
            employee = db.get(EmployeeDB, employee_id)

            if employee is None:
                return jsonify({"error": "Employee not found"}), 404

            updated = {
                "name": data.get("name", employee.name),
                "role": data.get("role", employee.role),
                "salary": data.get("salary", employee.salary)
            }

            name, role, salary = validate_employee(updated)

            employee.name = name
            employee.role = role
            employee.salary = salary

            db.commit()

            return jsonify({
                "message": "Employee updated successfully"
            }), 200

    except (ValueError, TypeError):
        return jsonify({"error": "Invalid employee data"}), 400
    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500


# DELETE: Delete employee
@employee_bp.route("/<int:employee_id>", methods=["DELETE"])
def delete_employee(employee_id):
    try:
        with SessionLocal() as db:
            employee = db.get(EmployeeDB, employee_id)

            if employee is None:
                return jsonify({"error": "Employee not found"}), 404

            db.delete(employee)
            db.commit()

            return jsonify({
                "message": "Employee deleted successfully"
            }), 200

    except SQLAlchemyError:
        return jsonify({
            "error": "Employee cannot be deleted"
        }), 409
