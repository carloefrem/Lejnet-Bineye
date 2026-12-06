"""Announcements: everyone in the building reads them, the committee writes them."""
from flask import Blueprint, abort, flash, g, redirect, render_template, request, url_for

from ..buildings.access import building_required, has_role, role_required
from ..extensions import db
from ..i18n import t
from ..models import Announcement
from ..models.building import COMMITTEE_ROLES
from ..validators import clean_text

bp = Blueprint("announcements", __name__)

WRITERS = tuple(COMMITTEE_ROLES)


@bp.route("/announcements")
@building_required
def index():
    return render_template("announcements/index.html",
                           announcements=Announcement.latest(g.building.id),
                           can_write=has_role(*WRITERS), form={"title": "", "body": ""}, errors={})


@bp.post("/announcements")
@role_required(*WRITERS)
def create():
    form = {"title": request.form.get("title", ""), "body": request.form.get("body", "")}
    errors = {}
    title, errors["title"] = clean_text(form["title"], 120)
    body = (form["body"] or "").strip()
    errors["body"] = None if 1 <= len(body) <= 5000 else "announcements.body_length"
    errors = {k: v for k, v in errors.items() if v}
    if errors:
        return render_template("announcements/index.html", announcements=Announcement.latest(g.building.id),
                               can_write=True, form=form, errors=errors), 400
    db.session.add(Announcement(building_id=g.building.id, title=title, body=body,
                                pinned=request.form.get("pinned") == "1", created_by_id=g.user.id))
    db.session.commit()
    flash(t("announcements.posted"), "success")
    return redirect(url_for("announcements.index"))


@bp.post("/announcements/<int:announcement_id>/pin")
@role_required(*WRITERS)
def toggle_pin(announcement_id):
    item = _get(announcement_id)
    item.pinned = not item.pinned
    db.session.commit()
    return redirect(url_for("announcements.index"))


@bp.post("/announcements/<int:announcement_id>/delete")
@role_required(*WRITERS)
def delete(announcement_id):
    db.session.delete(_get(announcement_id))
    db.session.commit()
    flash(t("announcements.deleted"), "success")
    return redirect(url_for("announcements.index"))


def _get(announcement_id):
    item = db.session.get(Announcement, announcement_id)
    if item is None or item.building_id != g.building.id:
        abort(404)
    return item
