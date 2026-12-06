"""Which building is the user working in, and what may they do there?

g.building     the building chosen with the switcher (or None)
g.roles        set of the user's roles in that building, e.g. {"owner", "treasurer"}
has_role(...)  True if the user holds any of the given roles (usable in templates)
"""
from functools import wraps

from flask import abort, flash, g, redirect, session, url_for

from ..extensions import db
from ..i18n import t
from ..models import Building, Membership


def load_building():
    g.building = None
    g.roles = set()
    g.my_buildings = []
    if not g.get("user"):
        return
    memberships = Membership.query.filter_by(user_id=g.user.id).all()
    g.my_buildings = sorted({m.building for m in memberships}, key=lambda b: b.name.lower())
    building_id = session.get("building_id")
    if building_id is None and len(g.my_buildings) == 1:
        building_id = g.my_buildings[0].id          # only one building: pick it
    for m in memberships:
        if m.building_id == building_id:
            g.building = m.building
            g.roles.add(m.role)


def has_role(*roles):
    return bool(g.get("roles", set()) & set(roles))


def my_units():
    """Units in the current building where the user is owner or tenant."""
    if not g.building:
        return []
    rows = Membership.query.filter(
        Membership.user_id == g.user.id,
        Membership.building_id == g.building.id,
        Membership.unit_id.isnot(None),
    ).all()
    return sorted({m.unit for m in rows}, key=lambda u: u.label)


def building_required(view):
    """The user must be logged in AND have chosen a building."""
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not g.get("user"):
            from flask import request
            return redirect(url_for("auth.login", next=request.path))
        if not g.building:
            flash(t("buildings.choose_first"), "error")
            return redirect(url_for("buildings.my_buildings"))
        return view(*args, **kwargs)
    return wrapped


def role_required(*roles):
    """Only users with one of these roles in the current building may continue."""
    def decorator(view):
        @wraps(view)
        @building_required
        def wrapped(*args, **kwargs):
            if not has_role(*roles):
                abort(403)
            return view(*args, **kwargs)
        return wrapped
    return decorator


def get_building_or_404(building_id):
    building = db.session.get(Building, building_id)
    if building is None:
        abort(404)
    return building
