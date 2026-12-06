"""Application factory: builds and configures the Flask app."""
from flask import Flask

from config import Config
from .extensions import db, migrate


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Extensions
    db.init_app(app)
    migrate.init_app(app, db)

    # Import models so Flask-Migrate can see every table.
    from . import models  # noqa: F401

    # Blueprints (one folder per feature)
    from .main.routes import bp as main_bp
    app.register_blueprint(main_bp)

    return app
