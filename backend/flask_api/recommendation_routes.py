from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from src.recommendation.recommendation_engine import (
    get_recommendations
)

recommendation_bp = Blueprint(
    "recommendations",
    __name__,
    url_prefix="/api/recommendations"
)


@recommendation_bp.route("/<int:customer_id>", methods=["GET"])
def recommend(customer_id):
    try:
        limit = int(request.args.get("limit", 5))

        excluded = request.args.get("exclude", "")
        cart_ids = [
            int(value)
            for value in excluded.split(",")
            if value.strip()
        ]

        result = get_recommendations(
            customer_id,
            cart_product_ids=cart_ids,
            limit=limit
        )

        return jsonify(result), 200

    except (ValueError, TypeError) as error:
        return jsonify({"error": str(error)}), 400

    except LookupError as error:
        return jsonify({"error": str(error)}), 404

    except SQLAlchemyError:
        return jsonify({"error": "Database operation failed"}), 500