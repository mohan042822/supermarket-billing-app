from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from database.inventory_queries import (
    record_stock_movement,
    get_inventory,
    get_low_stock,
    get_stock_movements
)

inventory_bp = Blueprint(
    "inventory", __name__, url_prefix="/api/inventory"
)


@inventory_bp.route("/", methods=["GET"])
def inventory_list():
    try:
        return jsonify(get_inventory()), 200
    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500


@inventory_bp.route("/low-stock", methods=["GET"])
def low_stock():
    try:
        threshold = request.args.get("threshold", default=10, type=int)

        if threshold < 0:
            return jsonify({"error": "Threshold cannot be negative"}), 400

        return jsonify(get_low_stock(threshold)), 200

    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500


@inventory_bp.route("/<int:product_id>/movement", methods=["POST"])
def stock_movement(product_id):
    data = request.get_json(silent=True) or {}

    movement_type = data.get("movement_type")
    quantity = data.get("quantity")
    note = data.get("note")

    if not isinstance(note, (str, type(None))):
        return jsonify({"error": "Note must be text"}), 400

    if isinstance(note, str):
        note = note.strip() or None

    if note and len(note) > 255:
        return jsonify({"error": "Note cannot exceed 255 characters"}), 400

    try:
        remaining = record_stock_movement(
            product_id, movement_type, quantity, note
        )

        return jsonify({
            "message": "Stock updated successfully",
            "product_id": product_id,
            "remaining_stock": remaining
        }), 200

    except LookupError as error:
        return jsonify({"error": str(error)}), 404

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500


@inventory_bp.route("/<int:product_id>/movements", methods=["GET"])
def movement_history(product_id):
    try:
        movements = get_stock_movements(product_id)

        if not movements:
            # Distinguish an empty history from a missing product.
            from database.connection import SessionLocal
            from database.models import ProductDB

            with SessionLocal() as db:
                if db.get(ProductDB, product_id) is None:
                    return jsonify({"error": "Product not found"}), 404

        return jsonify(movements), 200

    except SQLAlchemyError:
        return jsonify({"error": "Database error"}), 500