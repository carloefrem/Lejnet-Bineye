"""Buildings, units, members and the building switcher."""
from flask import Blueprint, abort, flash, g, redirect, render_template, request, session, url_for

from ..auth.decorators import login_required
from ..extensions import db
from ..i18n import t
from ..models import Building, Membership, Unit, User
from ..models.building import COMMITTEE_ROLES, ROLES, UNIT_KINDS, UNIT_ROLES
from ..validators import (AMPERE_CHOICES, clean_amperes, clean_choice, clean_email, clean_int,
                          clean_phone, clean_text, clean_unit_label)
from .access import building_required, get_building_or_404, has_role, load_building, role_required

bp = Blueprint("buildings", __name__)
bp.before_app_request(load_building)


@bp.app_context_processor
def inject_building():
    return {"has_role": has_role, "current_building": g.get("building"),
            "my_buildings": g.get("my_buildings", [])}


@bp.route("/buildings")
@login_required
def my_buildings():
    return render_template("buildings/list.html")


@bp.route("/buildings/new", methods=["GET", "POST"])
@login_required
def new_building():
    form = {"name": "", "address": ""}
    errors = {}
    if request.method == "POST":
        form = {k: request.form.get(k, "") for k in form}
        name, errors["name"] = clean_text(form["name"], 100)
        address, errors["address"] = clean_text(form["address"], 200, required=False)
        errors = {k: v for k, v in errors.items() if v}
        if not errors:
            building = Building(name=name, address=address)
            db.session.add(building)
            db.session.flush()
            # Whoever creates the building is its first admin.
            db.session.add(Membership(user_id=g.user.id, building_id=building.id, role="admin"))
            db.session.commit()
            session["building_id"] = building.id
            flash(t("buildings.created"), "success")
            return redirect(url_for("buildings.overview"))
    return render_template("buildings/new.html", form=form, errors=errors), (400 if errors else 200)


@bp.post("/buildings/<int:building_id>/switch")
@login_required
def switch(building_id):
    building = get_building_or_404(building_id)
    if not Membership.query.filter_by(user_id=g.user.id, building_id=building.id).first():
        abort(403)                      # can't switch to a building you don't belong to
    session["building_id"] = building.id
    return redirect(url_for("buildings.overview"))


@bp.route("/building")
@building_required
def overview():
    building = g.building
    members = (Membership.query.filter_by(building_id=building.id)
               .join(User).order_by(User.name).all())
    my_unit_ids = {m.unit_id for m in members if m.user_id == g.user.id and m.role == "owner"}
    return render_template(
        "buildings/overview.html",
        building=building, members=members, my_owned_unit_ids=my_unit_ids,
        roles=ROLES, unit_kinds=UNIT_KINDS, ampere_choices=AMPERE_CHOICES,
        is_admin=has_role("admin"), sees_members=has_role(*COMMITTEE_ROLES),
    )


@bp.post("/building/units")
@role_required("admin")
def add_unit():
    label, e1 = clean_unit_label(request.form.get("label"))
    floor, e2 = clean_int(request.form.get("floor"), -5, 99)
    kind, e3 = clean_choice(request.form.get("kind"), UNIT_KINDS)
    amperes, e4 = clean_amperes(request.form.get("amperes"))
    error = e1 or e2 or e3 or e4
    if not error and Unit.query.filter_by(building_id=g.building.id, label=label).first():
        error = "buildings.unit_exists"
    if error:
        flash(t(error), "error")
    else:
        db.session.add(Unit(building_id=g.building.id, label=label, floor=floor, kind=kind, amperes=amperes))
        db.session.commit()
        flash(t("buildings.unit_added"), "success")
    return redirect(url_for("buildings.overview") + "#units")


@bp.post("/building/units/<int:unit_id>/amperes")
@role_required("admin", "treasurer")
def set_amperes(unit_id):
    unit = _unit_in_building(unit_id)
    amperes, error = clean_amperes(request.form.get("amperes"))
    if error:
        flash(t(error), "error")
    else:
        unit.amperes = amperes
        db.session.commit()
        flash(t("buildings.saved"), "success")
    return redirect(url_for("buildings.overview") + "#units")


@bp.post("/building/units/<int:unit_id>/tenant-books")
@building_required
def tenant_books(unit_id):
    """Only the unit's owner decides if their tenant may see the building's books."""
    unit = _unit_in_building(unit_id)
    is_owner = Membership.query.filter_by(user_id=g.user.id, unit_id=unit.id, role="owner").first()
    if not is_owner:
        abort(403)
    unit.tenant_can_view_books = request.form.get("allow") == "1"
    db.session.commit()
    flash(t("buildings.saved"), "success")
    return redirect(url_for("buildings.overview") + "#units")


@bp.post("/building/members")
@role_required("admin")
def add_member():
    """Add someone who already has an account, found by phone or email."""
    identifier = request.form.get("identifier", "").strip()
    role, error = clean_choice(request.form.get("role"), ROLES)
    unit = None
    if not error:
        unit_id, error = clean_int(request.form.get("unit_id"), 1, 10**9)
        if not error and unit_id:
            unit = _unit_in_building(unit_id)
        if not error and role in UNIT_ROLES and unit is None:
            error = "buildings.unit_needed"
    user = None
    if not error:
        if "@" in identifier:
            email, error = clean_email(identifier, required=True)
            user = None if error else User.query.filter_by(email=email).first()
        else:
            phone, error = clean_phone(identifier)
            user = None if error else User.query.filter_by(phone=phone).first()
        if not error and user is None:
            error = "buildings.user_not_found"
    if not error:
        unit_for_role = unit if role in UNIT_ROLES else None
        exists = Membership.query.filter_by(user_id=user.id, building_id=g.building.id,
                                            unit_id=unit_for_role.id if unit_for_role else None,
                                            role=role).first()
        if exists:
            error = "buildings.member_exists"
    if error:
        flash(t(error), "error")
    else:
        db.session.add(Membership(user_id=user.id, building_id=g.building.id,
                                  unit_id=unit_for_role.id if unit_for_role else None, role=role))
        db.session.commit()
        flash(t("buildings.member_added"), "success")
    return redirect(url_for("buildings.overview") + "#members")


@bp.post("/building/members/<int:membership_id>/remove")
@role_required("admin")
def remove_member(membership_id):
    membership = db.session.get(Membership, membership_id)
    if membership is None or membership.building_id != g.building.id:
        abort(404)
    admins = Membership.query.filter_by(building_id=g.building.id, role="admin").count()
    if membership.role == "admin" and admins == 1:
        flash(t("buildings.last_admin"), "error")       # never leave a building without an admin
    else:
        db.session.delete(membership)
        db.session.commit()
        flash(t("buildings.member_removed"), "success")
    return redirect(url_for("buildings.overview") + "#members")


def _unit_in_building(unit_id):
    unit = db.session.get(Unit, unit_id)
    if unit is None or unit.building_id != g.building.id:
        abort(404)
    return unit
