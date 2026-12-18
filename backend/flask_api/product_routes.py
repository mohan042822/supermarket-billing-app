
from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from database.queries import (
    add_product,
    get_all_products,
    get_product,
    update_stock
)
from database.connection import SessionLocal
from database.models import ProductDB

product_bp = Blueprint(
    "products",
    __name__,
    url_prefix="/api/products"
)


# GET: Fetch all products
@product_bp.route("/", methods=["GET"])
def list_products():
    products = get_all_products()

    return jsonify([
        {
            "id": p.id,
            "name": p.name,
            "category": p.category,
            "price": float(p.price),
            "quantity": p.quantity
        }
        for p in products
    ]), 200


# GET: Fetch one product
@product_bp.route("/<int:product_id>", methods=["GET"])
def product_details(product_id):
    product = get_product(product_id)

    if product is None:
        return jsonify({"error": "Product not found"}), 404

    return jsonify({
        "id": product.id,
        "name": product.name,
        "category": product.category,
        "price": float(product.price),
        "quantity": product.quantity
    }), 200


# POST: Add a new product
@product_bp.route("/", methods=["POST"])
def create_product():
    data = request.get_json(silent=True) or {}

    try:
        name = data.get("name")
        category = data.get("category")
        price = float(data.get("price"))
        quantity = int(data.get("quantity"))

        if not isinstance(name, str) or not name.strip():
            raise ValueError("Valid product name required")

        if not isinstance(category, str) or not category.strip():
            raise ValueError("Valid category required")

        if price <= 0 or quantity < 0:
            raise ValueError("Invalid price or quantity")

        product_id = add_product(
            name.strip(),
            category.strip(),
            price,
            quantity
        )

        return jsonify({
            "message": "Product created successfully",
            "id": product_id
        }), 201

    except (ValueError, TypeError):
        return jsonify({"error": "Invalid product data"}), 400
    except SQLAlchemyError:
        return jsonify({"error": "Database operation failed"}), 500


# PUT: Update product details
@product_bp.route("/<int:product_id>", methods=["PUT"])
def update_product(product_id):
    data = request.get_json(silent=True) or {}

    allowed_fields = {"name", "category", "price", "quantity"}

    if not data or not set(data).issubset(allowed_fields):
        return jsonify({"error": "Invalid update fields"}), 400

    try:
        with SessionLocal() as db:
            product = db.get(ProductDB, product_id)

            if product is None:
                return jsonify({"error": "Product not found"}), 404

            if "name" in data:
                if not isinstance(data["name"], str) or not data["name"].strip():
                    raise ValueError()
                product.name = data["name"].strip()

            if "category" in data:
                if not isinstance(data["category"], str) or not data["category"].strip():
                    raise ValueError()
                product.category = data["category"].strip()

            if "price" in data:
                price = float(data["price"])
                if price <= 0:
                    raise ValueError()
                product.price = price

            if "quantity" in data:
                quantity = int(data["quantity"])
                if quantity < 0:
                    raise ValueError()
                product.quantity = quantity

            db.commit()

            return jsonify({
                "message": "Product updated successfully"
            }), 200

    except (ValueError, TypeError):
        return jsonify({"error": "Invalid product values"}), 400
    except SQLAlchemyError:
        return jsonify({"error": "Database operation failed"}), 500


# DELETE: Remove a product
@product_bp.route("/<int:product_id>", methods=["DELETE"])
def delete_product(product_id):
    try:
        with SessionLocal() as db:
            product = db.get(ProductDB, product_id)

            if product is None:
                return jsonify({"error": "Product not found"}), 404

            db.delete(product)
            db.commit()

            return jsonify({
                "message": "Product deleted successfully"
            }), 200

    except SQLAlchemyError:
        return jsonify({
            "error": "Cannot delete product. It may be referenced by existing orders."
        }), 409
