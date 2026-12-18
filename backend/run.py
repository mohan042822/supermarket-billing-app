from flask_api import create_app
from config import Config

app = create_app()
app.config.from_object(Config)

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=app.config["DEBUG"]
    )