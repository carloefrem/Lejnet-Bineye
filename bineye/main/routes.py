"""Public pages that don't belong to a specific feature."""
from flask import Blueprint, jsonify, render_template
from sqlalchemy import text

from ..extensions import db

bp = Blueprint("main", __name__)


@bp.route("/")
def home():
    # The home page is a walk along one street: its text lives in translations/home.<lang>.json,
    # its pictures are drawn in the browser (static/js/scene-art.js, static/js/home.js).
    return render_template("main/home.html")


@bp.get("/health")
def health():
    """Used to check the app and database are reachable (e.g. on Render)."""
    try:
        db.session.execute(text("SELECT 1"))
        database = "ok"
        status = 200
    except Exception:  # noqa: BLE001 - report any DB failure as unavailable
        database = "unavailable"
        status = 503
    return jsonify({"app": "ok", "database": database}), status
