"""Buildings, units, the building switcher, editing, deleting and restoring a building."""
from datetime import timedelta

from flask import Blueprint, abort, flash, g, redirect, render_template, request, session, url_for

from ..auth.decorators import login_required
from ..extensions import db
from ..i18n import current_language, t
from ..models import Announcement, Building, Charge, FeeTemplate, Invite, JoinRequest, Membership, Notice, Payment, \
    Unit, User
from ..models.building import KEEP_DELETED_DAYS, SUGGESTED_ROLES, UNIT_KINDS, Role, add_default_roles, new_code, now
from ..phone import pretty, wa_number
from ..validators import AMPERE_CHOICES, clean_amperes, clean_choice, clean_int, clean_text, clean_unit_label
from .access import (building_required, get_building_or_404, has_perm, has_role, load_building, perm_required,
                     role_required)
from .people_service import admins_left

bp = Blueprint("buildings", __name__)
bp.before_app_request(load_building)


def role_name(key, building=None):
    building = building or g.get("building")
    role = building.role(key) if building else None
    if role:
        return role.label(current_language())
    return t("role." + key) if t("role." + key) != "role." + key else key


@bp.app_context_processor
def inject_building():
    return {"has_role": has_role, "has_perm": has_perm, "current_building": g.get("building"),
            "my_buildings": g.get("my_buildings", []), "role_name": role_name, "pretty_phone": pretty,
            "wa_number": wa_number}


def floor_name(floor):
    if floor is None:
        return t("units.no_floor")
    if floor == 0:
        return t("units.ground")
    if floor < 0:
        return t("units.basement").replace("{n}", str(-floor))
    return t("units.floor").replace("{n}", str(floor))


def units_by_floor(units):
    """[(floor, [units])] from the top floor down; units without a floor last."""
    floors = {}
    for unit in units:
        floors.setdefault(unit.floor, []).append(unit)
    order = sorted((f for f in floors if f is not None), reverse=True) + ([None] if None in floors else [])
    return [(f, sorted(floors[f], key=lambda u: u.label)) for f in order]


@bp.app_template_global()
def floors_of(units):
    return units_by_floor(units)


@bp.app_template_global()
def floor_label(floor):
    return floor_name(floor)


# ---------------------------------------------------------------- my buildings

def _recently_deleted():
    """Buildings this user was an admin of, deleted less than KEEP_DELETED_DAYS days ago."""
    since = now() - timedelta(days=KEEP_DELETED_DAYS)
    rows = (Building.query.join(Membership, Membership.building_id == Building.id)
            .filter(Membership.user_id == g.user.id, Membership.role == "admin",
                    Building.deleted_at.isnot(None), Building.deleted_at > since)
            .order_by(Building.deleted_at.desc()).all())
    return list(dict.fromkeys(rows))


@bp.route("/buildings")
@login_required
def my_buildings():
    purge_deleted()
    admin_of = {m.building_id for m in Membership.query.filter_by(user_id=g.user.id, role="admin")}
    return render_template("buildings/list.html", deleted=_recently_deleted(), admin_of=admin_of,
                           keep_days=KEEP_DELETED_DAYS)


def purge_deleted():
    """Buildings deleted more than KEEP_DELETED_DAYS days ago are removed for good."""
    cutoff = now() - timedelta(days=KEEP_DELETED_DAYS)
    for building in Building.query.filter(Building.deleted_at.isnot(None), Building.deleted_at < cutoff).all():
        bid = building.id
        for model in (Payment, Charge, FeeTemplate, Announcement, Invite, JoinRequest, Notice):
            model.query.filter_by(building_id=bid).delete()
        db.session.delete(building)
    db.session.commit()


@bp.route("/buildings/new", methods=["GET", "POST"])
@login_required
def new_building():
    form = {"name": "", "address": ""}
    picked = ["owner", "tenant", "treasurer", "committee"]
    custom = []
    errors = {}
    if request.method == "POST":
        form = {k: request.form.get(k, "") for k in form}
        name, errors["name"] = clean_text(form["name"], 100)
        address, errors["address"] = clean_text(form["address"], 200, required=False)
        known = {r["key"] for r in SUGGESTED_ROLES}
        if request.form.get("roles_form"):          # the form's role chips; without them, the classic five
            picked = [k for k in request.form.getlist("roles") if k in known and k != "admin"]
        custom = []
        for raw in request.form.getlist("custom_role")[:10]:
            value, error = clean_text(raw, 40, required=False)
            if error:
                errors["roles"] = error
            elif value and value.lower() not in [c.lower() for c in custom]:
                custom.append(value)
        errors = {k: v for k, v in errors.items() if v}
        if not errors:
            building = Building(name=name, address=address, code=new_code(name))
            db.session.add(building)
            add_default_roles(building, ["admin"] + picked)
            for value in custom:
                building.roles.append(_custom_role(building, value))
            db.session.flush()
            # Whoever creates the building is its first admin.
            db.session.add(Membership(user_id=g.user.id, building_id=building.id, role="admin"))
            db.session.commit()
            session["building_id"] = building.id
            session["just_created"] = building.id
            return redirect(url_for("buildings.overview"))
    return render_template("buildings/new.html", form=form, errors=errors, suggestions=SUGGESTED_ROLES,
                           picked=picked, custom=custom), (400 if errors else 200)


def _custom_role(building, name):
    from .people import unique_key
    role = Role(building=building, key=unique_key(building, name), name=name, lives_in_unit=False)
    role.perms = []
    return role


@bp.post("/buildings/<int:building_id>/switch")
@login_required
def switch(building_id):
    building = get_building_or_404(building_id)
    if building.deleted_at or not Membership.query.filter_by(user_id=g.user.id, building_id=building.id).first():
        abort(403)                      # can't switch to a building you don't belong to
    session["building_id"] = building.id
    return redirect(url_for("buildings.overview"))


# ---------------------------------------------------------------- the building page

@bp.route("/building")
@building_required
def overview():
    building = g.building
    members = (Membership.query.filter_by(building_id=building.id)
               .join(User).order_by(User.name).all())
    my_unit_ids = {m.unit_id for m in members if m.user_id == g.user.id and m.role == "owner"}
    invites = [i for i in Invite.query.filter_by(building_id=building.id, used_at=None, cancelled_at=None)
               .order_by(Invite.created_at.desc()).all() if i.open] if has_perm("books", "people") else []
    just_created = session.pop("just_created", None) == building.id
    return render_template(
        "buildings/overview.html",
        building=building, members=_group_members(members), invites=invites, my_owned_unit_ids=my_unit_ids,
        unit_kinds=UNIT_KINDS, ampere_choices=AMPERE_CHOICES, just_created=just_created,
        is_admin=has_role("admin"), sees_members=has_perm("books", "people"),
        custom_roles=len(building.roles) != 5 or any(r.key not in {"admin", "owner", "tenant", "treasurer", "committee"}
                                                     for r in building.roles),
    )


def _group_members(memberships):
    """One row per person: their roles and their apartment."""
    people = {}
    for m in memberships:
        row = people.setdefault(m.user_id, {"user": m.user, "roles": [], "units": [], "ids": []})
        if m.role not in row["roles"]:
            row["roles"].append(m.role)
        if m.unit and m.unit not in row["units"]:
            row["units"].append(m.unit)
        row["ids"].append(m.id)
    return list(people.values())


@bp.route("/building/poster")
@building_required
def poster():
    """A4 poster for the lobby notice board."""
    return render_template("buildings/poster.html", building=g.building)


@bp.post("/building/units")
@perm_required("people")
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
    back = request.form.get("back")
    return redirect((url_for("people.page") + "#p-apt") if back == "people" else (url_for("buildings.overview") + "#units"))


@bp.post("/building/units/<int:unit_id>/amperes")
@perm_required("fees")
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


@bp.post("/building/members/<int:membership_id>/remove")
@perm_required("people")
def remove_member(membership_id):
    membership = db.session.get(Membership, membership_id)
    if membership is None or membership.building_id != g.building.id:
        abort(404)
    if membership.role == "admin" and admins_left(g.building, without=membership) == 0:
        flash(t("buildings.last_admin"), "error")       # never leave a building without an admin
    else:
        db.session.delete(membership)
        db.session.commit()
        flash(t("buildings.member_removed"), "success")
    return redirect(request.referrer if request.form.get("back") == "people" else url_for("buildings.overview") + "#members")


# ---------------------------------------------------------------- edit, delete, restore, leave

@bp.post("/building/edit")
@role_required("admin")
def edit():
    return _edit(g.building)


@bp.post("/buildings/<int:building_id>/edit")
@login_required
def edit_building(building_id):
    """The same, from a card on My buildings (admins of that building only)."""
    building = get_building_or_404(building_id)
    if building.deleted_at or not Membership.query.filter_by(user_id=g.user.id, building_id=building.id,
                                                              role="admin").first():
        abort(403)
    return _edit(building)


def _edit(building):
    name, e1 = clean_text(request.form.get("name"), 100)
    address, e2 = clean_text(request.form.get("address"), 200, required=False)
    if e1 or e2:
        flash(t(e1 or e2), "error")
    else:
        building.name, building.address = name, address
        db.session.commit()
        flash(t("manage.saved"), "success")
    return redirect(request.referrer or url_for("buildings.overview"))


@bp.post("/buildings/<int:building_id>/delete")
@login_required
def delete(building_id):
    """Admins only, and only after retyping the building code. Kept KEEP_DELETED_DAYS days."""
    building = get_building_or_404(building_id)
    if building.deleted_at or not Membership.query.filter_by(user_id=g.user.id, building_id=building.id,
                                                              role="admin").first():
        abort(403)
    typed = (request.form.get("code") or "").strip().upper()
    if typed != (building.code or ""):
        flash(t("manage.code_mismatch"), "error")
        return redirect(request.referrer or url_for("buildings.my_buildings"))
    building.deleted_at = now()
    if session.get("building_id") == building.id:
        session.pop("building_id")
    db.session.commit()
    flash(t("manage.deleted").replace("{name}", building.name).replace("{days}", str(KEEP_DELETED_DAYS)), "success")
    return redirect(url_for("buildings.my_buildings"))


@bp.post("/buildings/<int:building_id>/restore")
@login_required
def restore(building_id):
    building = get_building_or_404(building_id)
    if building not in _recently_deleted():
        abort(403)
    building.deleted_at = None
    db.session.commit()
    flash(t("manage.restored").replace("{name}", building.name), "success")
    return redirect(url_for("buildings.my_buildings"))


@bp.post("/buildings/<int:building_id>/leave")
@login_required
def leave(building_id):
    """"Not you? Leave": take yourself out of a building you were added to."""
    building = get_building_or_404(building_id)
    mine = Membership.query.filter_by(user_id=g.user.id, building_id=building.id).all()
    if not mine:
        abort(404)
    if any(m.role == "admin" for m in mine) and admins_left(building) - sum(m.role == "admin" for m in mine) == 0:
        flash(t("buildings.last_admin"), "error")
        return redirect(url_for("buildings.my_buildings"))
    for m in mine:
        db.session.delete(m)
    Notice.query.filter_by(user_id=g.user.id, building_id=building.id, seen_at=None).update({"seen_at": now()})
    if session.get("building_id") == building.id:
        session.pop("building_id")
    db.session.commit()
    flash(t("notices.left").replace("{name}", building.name), "success")
    return redirect(url_for("buildings.my_buildings"))


def _unit_in_building(unit_id):
    unit = db.session.get(Unit, unit_id)
    if unit is None or unit.building_id != g.building.id:
        abort(404)
    return unit

