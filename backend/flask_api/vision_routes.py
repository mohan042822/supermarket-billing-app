
import os

import requests
from flask import Blueprint, jsonify, request


vision_bp = Blueprint(
    "vision",
    __name__,
    url_prefix="/api/vision"
)

MAX_IMAGE_SIZE = 10 * 1024 * 1024

ALLOWED_IMAGE_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp"
}


@vision_bp.route("/detect", methods=["POST"])
def detect_products():

    uploaded_file = request.files.get("file")

    if uploaded_file is None:
        return jsonify({
            "error": "No image uploaded. Use the 'file' field."
        }), 400

    if not uploaded_file.filename:
        return jsonify({
            "error": "Invalid image filename."
        }), 400

    if uploaded_file.content_type not in ALLOWED_IMAGE_TYPES:
        return jsonify({
            "error": "Only JPEG, PNG, and WebP images are supported."
        }), 415

    image_bytes = uploaded_file.read(MAX_IMAGE_SIZE + 1)

    if not image_bytes:
        return jsonify({
            "error": "Uploaded image is empty."
        }), 400

    if len(image_bytes) > MAX_IMAGE_SIZE:
        return jsonify({
            "error": "Image exceeds the 10 MB limit."
        }), 413

    vision_service_url = os.getenv(
        "VISION_SERVICE_URL",
        "http://127.0.0.1:8000"
    ).rstrip("/")

    try:
        response = requests.post(
            f"{vision_service_url}/detect",
            files={
                "file": (
                    uploaded_file.filename,
                    image_bytes,
                    uploaded_file.content_type
                )
            },
            timeout=(5, 90)
        )

        try:
            result = response.json()
        except ValueError:
            return jsonify({
                "error": "Vision service returned an invalid response."
            }), 502

        if response.status_code >= 400:
            return jsonify({
                "error": "Vision service rejected the image.",
                "details": result
            }), 502

        return jsonify(result), 200

    except requests.exceptions.Timeout:
        return jsonify({
            "error": "Vision service timed out. Please try again."
        }), 504

    except requests.exceptions.RequestException:
        return jsonify({
            "error": "Unable to connect to the vision service."
        }), 502
