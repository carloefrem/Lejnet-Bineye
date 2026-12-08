"""Application factory: builds and configures the Flask app."""
from flask import Flask, render_template

from config import Config
from .extensions import db, migrate
from .i18n import init_i18n
from .security import init_security


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Extensions
    db.init_app(app)
    migrate.init_app(app, db)

    # Import models so Flask-Migrate can see every table.
    from . import models  # noqa: F401

    # Translations: t("key") in templates, language switch route
    init_i18n(app)

    # CSRF check on every POST form
    init_security(app)

    # Blueprints (one folder per feature)
    from .main.routes import bp as main_bp
    app.register_blueprint(main_bp)
    from .auth.routes import bp as auth_bp
    app.register_blueprint(auth_bp)
    from .buildings.routes import bp as buildings_bp
    app.register_blueprint(buildings_bp)
    from .buildings.people import bp as people_bp
    app.register_blueprint(people_bp)
    from .phone import bp as phone_bp
    app.register_blueprint(phone_bp)
    from .finance import bp as finance_bp
    app.register_blueprint(finance_bp)
    from .reports.routes import bp as reports_bp
    app.register_blueprint(reports_bp)
    from .announcements.routes import bp as announcements_bp
    app.register_blueprint(announcements_bp)

    # Error pages
    @app.errorhandler(404)
    def not_found(error):
        return render_template("errors/404.html"), 404

    return app
