from flask import Blueprint, request, jsonify
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError

from database.connection import SessionLocal
from database.models import PaymentDB, OrderDB

payment_bp = Blueprint(
    "payments", __name__, url_prefix="/api/payments"
)

ALLOWED_METHODS = {"Cash", "Card", "UPI"}


@payment_bp.route("/", methods=["POST"])
def create_payment():
    data = request.get_json(silent=True) or {}

    order_id = data.get("order_id")
    method = data.get("method")

    if isinstance(order_id, bool) or not isinstance(order_id, int) or order_id <= 0:
        return jsonify({"error": "Valid order_id is required"}), 400

    if not isinstance(method, str) or method not in ALLOWED_METHODS:
        return jsonify({
            "error": "Method must be Cash, Card or UPI"
        }), 400

    try:
        with SessionLocal() as db:
            order = db.get(OrderDB, order_id)

            if order is None:
                return jsonify({"error": "Order not found"}), 404

            existing = db.scalar(
                select(PaymentDB).where(
                    PaymentDB.order_id == order_id,
                    PaymentDB.status == "Success"
                )
            )

            if existing:
                return jsonify({
                    "error": "This order has already been paid"
                }), 409

            payment = PaymentDB(
                order_id=order_id,
                method=method,
                amount=order.total,
                status="Success"
            )

            db.add(payment)
            db.commit()
            db.refresh(payment)

            return jsonify({
                "message": "Payment completed successfully (simulated)",
                "payment_id": payment.id,
                "order_id": payment.order_id,
                "method": payment.method,
                "amount": float(payment.amount),
                "status": payment.status
            }), 201

    except SQLAlchemyError:
        return jsonify({"error": "Database operation failed"}), 500


@payment_bp.route("/", methods=["GET"])
def list_payments():
    try:
        with SessionLocal() as db:
            payments = db.scalars(
                select(PaymentDB).order_by(PaymentDB.id.desc())
            ).all()

            return jsonify([
                {
                    "payment_id": p.id,
                    "order_id": p.order_id,
                    "method": p.method,
                    "amount": float(p.amount),
                    "status": p.status
                }
                for p in payments
            ]), 200

    except SQLAlchemyError:
        return jsonify({"error": "Database operation failed"}), 500


@payment_bp.route("/<int:payment_id>", methods=["GET"])
def get_payment(payment_id):
    try:
        with SessionLocal() as db:
            payment = db.get(PaymentDB, payment_id)

            if payment is None:
                return jsonify({"error": "Payment not found"}), 404

            return jsonify({
                "payment_id": payment.id,
                "order_id": payment.order_id,
                "method": payment.method,
                "amount": float(payment.amount),
                "status": payment.status
            }), 200

    except SQLAlchemyError:
        return jsonify({"error": "Database operation failed"}), 500