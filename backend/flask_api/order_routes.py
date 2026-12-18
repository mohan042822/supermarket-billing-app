from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from database.order_queries import (
    create_order,
    get_all_orders,
    get_order_details
)

order_bp = Blueprint(
    "orders", __name__, url_prefix="/api/orders"
)


@order_bp.route("/", methods=["POST"])
def place_order():
    data = request.get_json(silent=True) or {}

    try:
        result = create_order(
            data.get("customer_id"),
            data.get("items")
        )
        return jsonify({
            "message": "Order placed successfully",
            **result
        }), 201

    except LookupError as error:
        return jsonify({"error": str(error)}), 404

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except SQLAlchemyError:
        return jsonify({"error": "Database operation failed"}), 500


@order_bp.route("/", methods=["GET"])
def list_orders():
    try:
        return jsonify(get_all_orders()), 200
    except SQLAlchemyError:
        return jsonify({"error": "Database operation failed"}), 500


@order_bp.route("/<int:order_id>", methods=["GET"])
def order_details(order_id):
    try:
        order = get_order_details(order_id)

        if order is None:
            return jsonify({"error": "Order not found"}), 404

        return jsonify(order), 200

    except SQLAlchemyError:
        return jsonify({"error": "Database operation failed"}), 500