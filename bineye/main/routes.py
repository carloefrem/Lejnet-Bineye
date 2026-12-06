"""Public pages that don't belong to a specific feature."""
from flask import Blueprint, g, jsonify, render_template
from sqlalchemy import text

from ..extensions import db
from ..models import Announcement

bp = Blueprint("main", __name__)

# Cards on the home page: data in a list -> the template loops over it.
FEATURE_CARDS = [
    {"key": "payments", "icon": "$"},
    {"key": "generator", "icon": "⚡"},
    {"key": "announcements", "icon": "📢"},
]


@bp.route("/")
def home():
    # Signed in with a building chosen: show its 3 latest announcements.
    news = Announcement.latest(g.building.id, limit=3) if g.get("building") else []
    return render_template("main/home.html", cards=FEATURE_CARDS, news=news)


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
