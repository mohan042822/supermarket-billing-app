
from flask import Flask
from flask_cors import CORS

from flask_api.product_routes import product_bp
from flask_api.customer_routes import customer_bp
from flask_api.employee_routes import employee_bp
from flask_api.order_routes import order_bp
from flask_api.payment_routes import payment_bp
from flask_api.inventory_routes import inventory_bp
from flask_api.analytics_routes import analytics_bp
from flask_api.recommendation_routes import recommendation_bp
def create_app():
    app = Flask(__name__)
    app.config.from_object("config.Config")

    CORS(app, resources={
        r"/api/*": {
            "origins": ["http://localhost:5173","http://localhost:4173"]
        }
    })

    app.register_blueprint(product_bp)
    app.register_blueprint(customer_bp)
    app.register_blueprint(employee_bp)
    app.register_blueprint(order_bp)
    app.register_blueprint(payment_bp)
    app.register_blueprint(inventory_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(recommendation_bp)

    return app
