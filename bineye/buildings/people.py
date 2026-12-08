"""Neighbours & roles (the admin's page), finding your building by its code, invites, and notices.

/building/people        requests, apartments & households, residents and roles, invites, the code, roles
/join                   step 2 after sign-up: type the building code, pick your apartment, ring the committee
/invite/<token>         the WhatsApp link: sign up (or log in) and you're in your apartment
"""
import re
import time
import unicodedata

from flask import Blueprint, abort, flash, g, jsonify, redirect, render_template, request, session, url_for

from ..auth.decorators import login_required
from ..extensions import db
from ..i18n import current_language, t
from ..models import Building, Invite, JoinRequest, Membership, Notice, Role, Unit, User
from ..models.building import PERMS, SUGGESTED_ROLES, aware, new_code, now
from ..phone import is_verified, pretty
from ..validators import clean_email, clean_name, clean_phone, clean_text, clean_unit_label
from .access import household_keys, perm_required
from .people_service import accept_invite, add_member, admins_left, close_invites, find_user, in_building, notify

bp = Blueprint("people", __name__)

CODE_RE = re.compile(r"^[A-Z]{3}-\d{3}$")
CODE_TRIES_PER_HOUR = 10
DECLINED_WAIT_HOURS = 24


def unique_key(building, name):
    base = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    base = re.sub(r"[^a-z0-9]+", "-", base).strip("-")[:30] or "role"
    key, n = base, 2
    while building.role(key) is not None:
        key, n = f"{base}-{n}", n + 1
    return key


def _unit(unit_id, building=None):
    building = building or g.building
    if not unit_id:
        return None
    try:
        unit = db.session.get(Unit, int(unit_id))
    except (TypeError, ValueError):
        return None
    return unit if unit and unit.building_id == building.id else None


def _back(anchor=""):
    return redirect(url_for("people.page") + anchor)


# ---------------------------------------------------------------- the page

@bp.route("/building/people")
@perm_required("people", "roles")
def page():
    building = g.building
    members = Membership.query.filter_by(building_id=building.id).all()
    people = {}
    for m in members:
        row = people.setdefault(m.user_id, {"user": m.user, "memberships": [], "roles": [], "unit": None})
        row["memberships"].append(m)
        if m.role not in row["roles"]:
            row["roles"].append(m.role)
        if m.unit and row["unit"] is None:
            row["unit"] = m.unit
    people = sorted(people.values(), key=lambda p: (p["user"].id != g.user.id, p["user"].name.lower()))
    requests = (JoinRequest.query.filter_by(building_id=building.id, status="pending")
                .order_by(JoinRequest.created_at.desc()).all())
    invites = [i for i in Invite.query.filter_by(building_id=building.id, used_at=None, cancelled_at=None)
               .order_by(Invite.created_at.desc()).all() if i.open]
    invite_phones = {i.phone: i for i in invites}
    role_use = {}
    for m in members:
        role_use.setdefault(m.role, set()).add(m.user_id)
    household = household_keys(building)
    occupants = {}
    for row in people:
        for m in row["memberships"]:
            if m.unit_id and m.role in household and row not in occupants.setdefault(m.unit_id, []):
                occupants[m.unit_id].append(row)
    lang = current_language()
    data = {
        "units": [{"id": u.id, "label": u.label, "floor": u.floor} for u in building.units],
        "roles": [{"key": r.key, "name": r.label(lang), "apt": r.lives_in_unit} for r in building.roles],
        "people": [{"id": p["user"].id, "name": p["user"].name, "unit": p["unit"].id if p["unit"] else None,
                    "roles": p["roles"]} for p in people],
        "info": {r.key: role_summary(r) for r in building.roles},
    }
    return render_template(
        "buildings/people.html", building=building, people=people, requests=requests, invites=invites,
        invite_phones=invite_phones, role_count={k: len(v) for k, v in role_use.items()},
        data=data, perms=PERMS, suggestions=[s for s in SUGGESTED_ROLES if building.role(s["key"]) is None],
        household=household, occupants=occupants,
        admins=len({m.user_id for m in members if m.role == "admin"}),
        added=session.pop("people_added", None), open_role=request.args.get("role"),
        pick_unit=request.args.get("apt", type=int),
    )


def role_summary(role):
    if role.locked:
        return t("roles.admin_summary")
    perms = [t("perm." + p) for p in PERMS if p in role.perms]
    text = " · ".join(perms) if perms else t("roles.nothing_yet")
    if role.lives_in_unit:
        text += " " + t("roles.household_note")
    return text


# ---------------------------------------------------------------- add a neighbour (the one place to add people)

@bp.post("/building/members")
@perm_required("people")
def add():
    building = g.building
    identifier = (request.form.get("phone") or request.form.get("identifier") or "").strip()
    name_raw = (request.form.get("name") or "").strip()
    role_key = request.form.get("role")
    role = building.role(role_key)
    unit = _unit(request.form.get("unit_id"))

    def fail(key):
        flash(t(key), "error")
        return _back("#p-new")

    if role is None:
        return fail("validation.choice")
    if role.locked and "admin" not in g.roles:
        abort(403)
    if role.lives_in_unit and unit is None:
        return fail("buildings.unit_needed")
    name = None
    if name_raw:
        name, error = clean_name(name_raw)
        if error:
            return fail(error)
    if "@" in identifier:                       # an account found by email (it must exist)
        email, error = clean_email(identifier, required=True)
        if error:
            return fail(error)
        user = User.query.filter_by(email=email).first()
        if user is None:
            return fail("buildings.user_not_found")
        phone = user.phone
    else:
        phone, error = clean_phone(identifier)
        if error:
            return fail("people.phone_needed")
        user = find_user(phone)

    if user is not None and in_building(building, user.id):
        held = Membership.query.filter_by(user_id=user.id, building_id=building.id, role=role.key).first()
        if held:
            return fail("people.already_in")
        add_member(user, building, role.key, unit)
        db.session.commit()
        flash(t("people.role_added").replace("{name}", user.name).replace("{role}", role.label(current_language())),
              "success")
        return _back("#p-mem")

    if user is not None and is_verified(user):
        # They already use binaCom with this (confirmed) number: they're in now, and get told.
        add_member(user, building, role.key, unit)
        close_invites(building, phone, user)
        notify(user.id, building, "added", role=role.key, apt=unit.label if unit else "", by=g.user.name)
        db.session.commit()
        session["people_added"] = {"name": user.name, "in": True, "role": role.key,
                                   "apt": unit.label if unit else ""}
        return _back("#p-new")

    # Not on binaCom yet (or their number isn't confirmed): an invite link to send on WhatsApp.
    for old in Invite.open_for_phone(phone, building.id):
        old.cancelled_at = now()
    invite = Invite(building_id=building.id, phone=phone, name=name or (user.name if user else None),
                    unit_id=unit.id if (unit and role.lives_in_unit) else None, role=role.key,
                    created_by_id=g.user.id, token_hash="")
    token = invite.new_token()
    db.session.add(invite)
    db.session.commit()
    session["people_added"] = {"name": invite.name or "", "in": False, "role": role.key,
                               "apt": unit.label if unit else "", "phone": phone,
                               "link": url_for("people.invite", token=token, _external=True)}
    return _back("#p-new")


# ---------------------------------------------------------------- join requests

def _request(request_id):
    req = db.session.get(JoinRequest, request_id)
    if req is None or req.building_id != g.building.id or req.status != "pending":
        abort(404)
    return req


@bp.post("/building/requests/<int:request_id>/approve")
@perm_required("people")
def approve(request_id):
    req = _request(request_id)
    building = g.building
    role = building.role(request.form.get("role") or req.role)
    if role is None:
        flash(t("validation.choice"), "error")
        return _back("#p-req")
    if role.locked and "admin" not in g.roles:
        abort(403)
    unit = _unit(request.form.get("unit_id")) if request.form.get("unit_id") else req.unit
    if role.lives_in_unit and unit is None:
        flash(t("buildings.unit_needed"), "error")
        return _back("#p-req")
    corrected = role.lives_in_unit and req.unit_id is not None and unit.id != req.unit_id
    add_member(req.user, building, role.key, unit)
    close_invites(building, req.user.phone, req.user)
    req.status, req.decided_by_id, req.decided_at = "approved", g.user.id, now()
    notify(req.user_id, building, "approved", role=role.key, apt=unit.label if (unit and role.lives_in_unit) else "",
           corrected=bool(corrected))
    db.session.commit()
    msg = t("people.let_in").replace("{name}", req.user.name).replace("{role}", role.label(current_language()))
    if unit and role.lives_in_unit:
        msg += " " + t("people.of_apt").replace("{apt}", unit.label)
    if corrected:
        msg += " " + t("people.corrected")
    flash(msg, "success")
    return _back("#p-mem")


@bp.post("/building/requests/<int:request_id>/decline")
@perm_required("people")
def decline(request_id):
    req = _request(request_id)
    req.status, req.decided_by_id, req.decided_at = "declined", g.user.id, now()
    notify(req.user_id, g.building, "declined")
    db.session.commit()
    flash(t("people.declined").replace("{name}", req.user.name), "success")
    return _back("#p-req")


# ---------------------------------------------------------------- residents: apartment, roles, remove

def _person(user_id):
    rows = Membership.query.filter_by(building_id=g.building.id, user_id=user_id).all()
    if not rows:
        abort(404)
    return rows


@bp.post("/building/people/<int:user_id>/move")
@perm_required("people")
def move(user_id):
    rows = _person(user_id)
    unit = _unit(request.form.get("unit_id"))
    if unit is None:
        flash(t("buildings.unit_needed"), "error")
        return _back("#p-mem")
    household = household_keys()
    moved = [m for m in rows if m.role in household]
    if not moved:
        abort(400)
    before = moved[0].unit.label if moved[0].unit else ""
    for m in moved:
        clash = Membership.query.filter_by(user_id=user_id, building_id=g.building.id, unit_id=unit.id,
                                           role=m.role).first()
        if clash and clash is not m:
            db.session.delete(m)
        else:
            m.unit_id = unit.id
    user = rows[0].user
    if before != unit.label:
        notify(user.id, g.building, "moved", apt=unit.label, before=before, by=g.user.name)
    db.session.commit()
    flash(t("people.moved").replace("{name}", user.name).replace("{apt}", unit.label), "success")
    return _back("#p-mem")


@bp.post("/building/people/<int:user_id>/roles")
@perm_required("roles")
def give_role(user_id):
    rows = _person(user_id)
    role = g.building.role(request.form.get("role"))
    if role is None:
        abort(400)
    if role.locked and "admin" not in g.roles:
        abort(403)
    unit = None
    if role.lives_in_unit:
        unit = _unit(request.form.get("unit_id")) or next((m.unit for m in rows if m.unit), None)
        if unit is None:
            flash(t("buildings.unit_needed"), "error")
            return _back("#p-mem")
    add_member(rows[0].user, g.building, role.key, unit)
    db.session.commit()
    flash(t("people.role_added").replace("{name}", rows[0].user.name)
          .replace("{role}", role.label(current_language())), "success")
    return _back("#p-mem")


@bp.post("/building/people/<int:user_id>/roles/<role_key>/remove")
@perm_required("roles")
def take_role(user_id, role_key):
    rows = _person(user_id)
    gone = [m for m in rows if m.role == role_key]
    if not gone:
        abort(404)
    if role_key == "admin" and "admin" not in g.roles:
        abort(403)
    if len({m.role for m in rows}) == 1:
        flash(t("people.needs_a_role").replace("{name}", rows[0].user.name), "error")
    elif role_key == "admin" and admins_left(g.building) - len(gone) <= 0:
        flash(t("buildings.last_admin"), "error")
    else:
        for m in gone:
            db.session.delete(m)
        db.session.commit()
        flash(t("people.role_removed").replace("{name}", rows[0].user.name)
              .replace("{role}", g.building.role(role_key).label(current_language()) if g.building.role(role_key)
                       else role_key), "success")
    return _back("#p-mem")


@bp.post("/building/people/<int:user_id>/remove")
@perm_required("people")
def remove_person(user_id):
    rows = _person(user_id)
    if any(m.role == "admin" for m in rows):
        if "admin" not in g.roles:
            abort(403)
        if admins_left(g.building) - sum(m.role == "admin" for m in rows) <= 0:
            flash(t("buildings.last_admin"), "error")
            return _back("#p-mem")
    name = rows[0].user.name
    for m in rows:
        db.session.delete(m)
    db.session.commit()
    flash(t("people.removed").replace("{name}", name), "success")
    return _back("#p-mem")


# ---------------------------------------------------------------- invites

def _invite_here(invite_id):
    invite = db.session.get(Invite, invite_id)
    if invite is None or invite.building_id != g.building.id:
        abort(404)
    return invite


@bp.post("/building/invites/<int:invite_id>/cancel")
@perm_required("people")
def cancel_invite(invite_id):
    _invite_here(invite_id).cancelled_at = now()
    db.session.commit()
    flash(t("people.invite_cancelled"), "success")
    return _back("#p-inv")


@bp.post("/building/invites/<int:invite_id>/resend")
@perm_required("people")
def resend_invite(invite_id):
    """A fresh link for another 7 days (the old one stops working)."""
    invite = _invite_here(invite_id)
    if not invite.open:
        abort(404)
    token = invite.new_token()
    db.session.commit()
    session["people_added"] = {"name": invite.name or "", "in": False, "role": invite.role,
                               "apt": invite.unit.label if invite.unit else "", "phone": invite.phone,
                               "link": url_for("people.invite", token=token, _external=True), "resent": True}
    return _back("#p-new")


# ---------------------------------------------------------------- the building code

@bp.post("/building/code/new")
@perm_required("people")
def new_building_code():
    g.building.code = new_code(g.building.name)
    db.session.commit()
    flash(t("people.code_changed").replace("{code}", g.building.code), "success")
    return _back("#p-code")


@bp.post("/building/code/toggle")
@perm_required("people")
def toggle_code():
    g.building.join_by_code = request.form.get("on") == "1"
    db.session.commit()
    flash(t("people.code_on" if g.building.join_by_code else "people.code_off"), "success")
    return _back("#p-code")


# ---------------------------------------------------------------- roles

@bp.post("/building/roles")
@perm_required("roles")
def create_role():
    building = g.building
    key = request.form.get("suggestion")
    if key:
        if building.role(key) is not None or key not in {s["key"] for s in SUGGESTED_ROLES}:
            abort(400)
        role = Role.from_suggestion(building, key)
        building.roles.append(role)
        db.session.commit()
        flash(t("roles.added").replace("{role}", role.label(current_language())), "success")
        return redirect(url_for("people.page") + "#p-roles")
    base, n = t("roles.new_name"), 2
    name = base
    while any(r.name.lower() == name.lower() for r in building.roles):
        name, n = f"{base} {n}", n + 1
    role = Role(building=building, key=unique_key(building, name), name=name, lives_in_unit=False)
    role.perms = []
    building.roles.append(role)
    db.session.commit()
    return redirect(url_for("people.page", role=role.key) + "#p-roles")


@bp.post("/building/roles/<role_key>")
@perm_required("roles")
def edit_role(role_key):
    building = g.building
    role = building.role(role_key)
    if role is None:
        abort(404)
    if role.locked:
        abort(400)
    name, error = clean_text(request.form.get("name"), 40)
    name_ar, error_ar = clean_text(request.form.get("name_ar"), 40, required=False)
    if error or error_ar:
        flash(t(error or error_ar), "error")
        return redirect(url_for("people.page", role=role.key) + "#p-roles")
    if any(r is not role and r.name.lower() == name.lower() for r in building.roles):
        flash(t("roles.name_taken").replace("{role}", name), "error")
        return redirect(url_for("people.page", role=role.key) + "#p-roles")
    apt = request.form.get("lives_in_unit") == "1"
    if role.lives_in_unit and not apt and Membership.query.filter(
            Membership.building_id == building.id, Membership.role == role.key, Membership.unit_id.isnot(None)).first():
        flash(t("roles.still_in_apartments"), "error")
        return redirect(url_for("people.page", role=role.key) + "#p-roles")
    role.name, role.name_ar, role.lives_in_unit = name, name_ar, apt
    role.perms = [p for p in request.form.getlist("perms") if p in PERMS]
    db.session.commit()
    flash(t("roles.saved").replace("{role}", name), "success")
    return redirect(url_for("people.page") + "#p-roles")


@bp.post("/building/roles/<role_key>/delete")
@perm_required("roles")
def delete_role(role_key):
    building = g.building
    role = building.role(role_key)
    if role is None:
        abort(404)
    if role.locked:
        abort(400)
    used = Membership.query.filter_by(building_id=building.id, role=role.key).count()
    used += len([i for i in Invite.query.filter_by(building_id=building.id, role=role.key, used_at=None,
                                                   cancelled_at=None).all() if i.open])
    if used:
        flash(t("roles.in_use").replace("{n}", str(used)).replace("{role}", role.name), "error")
        return redirect(url_for("people.page", role=role.key) + "#p-roles")
    db.session.delete(role)
    db.session.commit()
    flash(t("roles.deleted").replace("{role}", role.name), "success")
    return redirect(url_for("people.page") + "#p-roles")


# ---------------------------------------------------------------- /join: find your building by its code

def _join_household_roles(building):
    roles = [r for r in building.roles if r.lives_in_unit]
    return roles


def _code_tries_left():
    """At most CODE_TRIES_PER_HOUR wrong building codes per hour (kept in the session)."""
    cutoff = time.time() - 3600
    tries = [x for x in session.get("code_tries", []) if x > cutoff]
    session["code_tries"] = tries
    return CODE_TRIES_PER_HOUR - len(tries)


def _lookup(code):
    code = (code or "").strip().upper()
    if not CODE_RE.match(code):
        return None, "join.bad_format"
    if _code_tries_left() <= 0:
        return None, "join.too_many"
    building = Building.query.filter_by(code=code, deleted_at=None).first()
    if building is None or not building.join_by_code:
        session["code_tries"] = session.get("code_tries", []) + [time.time()]
        return None, "join.no_building"
    return building, None


@bp.route("/join")
@login_required
def join():
    pending = (JoinRequest.query.filter_by(user_id=g.user.id, status="pending")
               .order_by(JoinRequest.created_at.desc()).first())
    welcome = session.pop("welcome_invite", None)
    welcome_invite = db.session.get(Invite, welcome) if welcome else None
    building, error, code = None, None, request.args.get("code", "")
    if code and not pending:
        building, error = _lookup(code)
    return render_template("buildings/join.html", pending=pending, building=building, error=error, code=code.upper(),
                           roles=_join_household_roles(building) if building else [], welcome=welcome_invite,
                           fresh=request.args.get("welcome") == "1" or session.pop("fresh_account", False),
                           verified=is_verified(g.user))


@bp.get("/join/lookup")
@login_required
def lookup():
    building, error = _lookup(request.args.get("code"))
    if error:
        msg = t(error).replace("{code}", (request.args.get("code") or "").upper())
        return jsonify(ok=False, error=msg), 404 if error == "join.no_building" else 400
    lang = current_language()
    admin = next((m.user.name for m in building.memberships if m.role == "admin"), "")
    return jsonify(ok=True, code=building.code, name=building.name, address=building.address or "",
                   admin=admin.split(" ")[0] if admin else "",
                   units=[{"id": u.id, "label": u.label, "shop": u.kind == "shop"} for u in building.units],
                   roles=[{"key": r.key, "name": r.label(lang)} for r in _join_household_roles(building)])


@bp.post("/join")
@login_required
def send_request():
    if not is_verified(g.user):
        flash(t("join.verify_first"), "error")
        return redirect(url_for("people.join"))
    building, error = _lookup(request.form.get("code"))
    if error:
        flash(t(error).replace("{code}", (request.form.get("code") or "").upper()), "error")
        return redirect(url_for("people.join"))
    if in_building(building, g.user.id):
        session["building_id"] = building.id
        flash(t("join.already_in").replace("{name}", building.name), "success")
        return redirect(url_for("buildings.overview"))
    # Invited already? Then the invite is used: one person, one place, nothing to wait for.
    invites = Invite.open_for_phone(g.user.phone, building.id)
    if invites:
        accept_invite(invites[0], g.user)
        db.session.commit()
        session["building_id"] = building.id
        session["welcome_invite"] = invites[0].id
        return redirect(url_for("people.join"))
    recent = JoinRequest.query.filter_by(building_id=building.id, user_id=g.user.id, status="declined") \
        .order_by(JoinRequest.decided_at.desc()).first()
    if recent and recent.decided_at and (now() - aware(recent.decided_at)).total_seconds() < DECLINED_WAIT_HOURS * 3600:
        flash(t("join.declined_wait"), "error")
        return redirect(url_for("people.join"))
    roles = _join_household_roles(building)
    role = next((r for r in roles if r.key == request.form.get("role")), None)
    if role is None:
        flash(t("validation.choice"), "error")
        return redirect(url_for("people.join", code=building.code))
    unit, label = None, None
    if building.units:
        unit = _unit(request.form.get("unit_id"), building)
        if unit is None:
            flash(t("join.pick_apartment"), "error")
            return redirect(url_for("people.join", code=building.code))
    else:
        label, error = clean_unit_label(request.form.get("unit_label"))
        if error:
            flash(t(error), "error")
            return redirect(url_for("people.join", code=building.code))
    for old in JoinRequest.query.filter_by(user_id=g.user.id, status="pending").all():
        old.status = "cancelled"
    db.session.add(JoinRequest(building_id=building.id, user_id=g.user.id, unit_id=unit.id if unit else None,
                               unit_label=label, role=role.key))
    db.session.commit()
    return redirect(url_for("people.join"))


@bp.post("/join/cancel")
@login_required
def cancel_request():
    for req in JoinRequest.query.filter_by(user_id=g.user.id, status="pending").all():
        req.status = "cancelled"
    db.session.commit()
    return redirect(url_for("people.join"))


# ---------------------------------------------------------------- /invite/<token>: the WhatsApp link

@bp.route("/invite/<token>")
def invite(token):
    inv = Invite.by_token(token)
    if inv is None or not inv.open or inv.building.deleted_at:
        return render_template("buildings/invite_gone.html", invite=inv), 410
    if not g.user:
        # The register page with the phone filled in and locked.
        session["invite_token"] = token
        return redirect(url_for("auth.register"))
    mine = g.user.phone == inv.phone
    return render_template("buildings/invite.html", invite=inv, token=token, mine=mine,
                           verified=is_verified(g.user))


@bp.post("/invite/<token>/accept")
@login_required
def accept(token):
    inv = Invite.by_token(token)
    if inv is None or not inv.open or inv.building.deleted_at:
        abort(410)
    if g.user.phone != inv.phone or not is_verified(g.user):
        abort(403)
    accept_invite(inv, g.user)
    db.session.commit()
    session["building_id"] = inv.building_id
    session["welcome_invite"] = inv.id
    return redirect(url_for("people.join"))


# ---------------------------------------------------------------- the invite inbox (no link needed)

@bp.post("/invites/<int:invite_id>/join")
@login_required
def inbox_join(invite_id):
    inv = db.session.get(Invite, invite_id)
    if inv is None or not inv.open or inv.phone != g.user.phone or not is_verified(g.user):
        abort(404)
    accept_invite(inv, g.user)
    db.session.commit()
    session["building_id"] = inv.building_id
    flash(t("inbox.joined").replace("{name}", inv.building.name), "success")
    return redirect(url_for("buildings.overview"))


@bp.post("/invites/<int:invite_id>/not-me")
@login_required
def inbox_not_me(invite_id):
    inv = db.session.get(Invite, invite_id)
    if inv is None or inv.phone != g.user.phone:
        abort(404)
    inv.cancelled_at = now()
    db.session.commit()
    flash(t("inbox.left_it"), "success")
    return redirect(request.referrer or url_for("buildings.my_buildings"))


# ---------------------------------------------------------------- one-time notices

@bp.post("/notices/<int:notice_id>/seen")
@login_required
def notice_seen(notice_id):
    notice = db.session.get(Notice, notice_id)
    if notice is None or notice.user_id != g.user.id:
        abort(404)
    notice.seen_at = now()
    db.session.commit()
    return redirect(request.referrer or url_for("main.home"))


@bp.app_context_processor
def inject_people():
    """For the layout: notices to show once, the invite inbox and the 'confirm your number' card."""
    user = g.get("user")
    if not user or request.endpoint in ("auth.login", "auth.register", "static"):
        return {}
    notices = Notice.query.filter_by(user_id=user.id, seen_at=None).order_by(Notice.created_at).all()
    show_cards = request.endpoint in ("main.home", "buildings.my_buildings", "buildings.overview", "people.join")
    verified = is_verified(user)
    inbox = []
    if show_cards and verified:
        inbox = [i for i in Invite.open_for_phone(user.phone) if not in_building(i.building, user.id)]
    return {"notices": notices, "invite_inbox": inbox[:1], "verify_nudge": show_cards and not verified,
            "phone_pretty": pretty(user.phone)}
