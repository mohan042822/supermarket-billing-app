
from flask import Blueprint, request, jsonify
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from database.connection import SessionLocal
from database.models import CustomerDB
import re

customer_bp = Blueprint(
    "customers",
    __name__,
    url_prefix="/api/customers"
)


def validate_customer(data):
    name = data.get("name")
    phone = data.get("phone")
    email = data.get("email")

    if not all(isinstance(v, str) and v.strip()
               for v in [name, phone, email]):
        raise ValueError("Name, phone and email are required")

    digits = re.sub(r"\D", "", phone)

    if not 7 <= len(digits) <= 15:
        raise ValueError("Invalid phone number")

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise ValueError("Invalid email address")

    return name.strip(), phone.strip(), email.strip()


# GET: All customers
@customer_bp.route("/", methods=["GET"])
def list_customers():
    with SessionLocal() as db:
        customers = db.query(CustomerDB).order_by(
            CustomerDB.id
        ).all()

        return jsonify([
            {
                "id": c.id,
                "name": c.name,
                "phone": c.phone,
                "email": c.email
            }
            for c in customers
        ]), 200


# GET: Customer by ID
@customer_bp.route("/<int:customer_id>", methods=["GET"])
def get_customer(customer_id):
    with SessionLocal() as db:
        customer = db.get(CustomerDB, customer_id)

        if customer is None:
            return jsonify({"error": "Customer not found"}), 404

        return jsonify({
            "id": customer.id,
            "name": customer.name,
            "phone": customer.phone,
            "email": customer.email
        }), 200


# POST: Create customer
@customer_bp.route("/", methods=["POST"])
def create_customer():
    data = request.get_json(silent=True) or {}

    try:
        name, phone, email = validate_customer(data)

        with SessionLocal() as db:
            customer = CustomerDB(
                name=name,
                phone=phone,
                email=email
            )
            db.add(customer)
            db.commit()
            db.refresh(customer)

            return jsonify({
                "message": "Customer created successfully",
                "id": customer.id
            }), 201

    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except IntegrityError:
        return jsonify({
            "error": "Phone number or email already exists"
        }), 409
    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500


# PUT: Update customer
@customer_bp.route("/<int:customer_id>", methods=["PUT"])
def update_customer(customer_id):
    data = request.get_json(silent=True) or {}

    allowed = {"name", "phone", "email"}

    if not data or not set(data).issubset(allowed):
        return jsonify({"error": "Invalid update fields"}), 400

    try:
        with SessionLocal() as db:
            customer = db.get(CustomerDB, customer_id)

            if customer is None:
                return jsonify({"error": "Customer not found"}), 404

            updated = {
                "name": data.get("name", customer.name),
                "phone": data.get("phone", customer.phone),
                "email": data.get("email", customer.email)
            }

            name, phone, email = validate_customer(updated)

            customer.name = name
            customer.phone = phone
            customer.email = email

            db.commit()

            return jsonify({
                "message": "Customer updated successfully"
            }), 200

    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except IntegrityError:
        return jsonify({
            "error": "Phone number or email already exists"
        }), 409
    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500


# DELETE: Delete customer
@customer_bp.route("/<int:customer_id>", methods=["DELETE"])
def delete_customer(customer_id):
    try:
        with SessionLocal() as db:
            customer = db.get(CustomerDB, customer_id)

            if customer is None:
                return jsonify({"error": "Customer not found"}), 404

            db.delete(customer)
            db.commit()

            return jsonify({
                "message": "Customer deleted successfully"
            }), 200

    except SQLAlchemyError:
        return jsonify({
            "error": "Customer cannot be deleted because related records exist"
        }), 409
