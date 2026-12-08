"""Register, log in and log out (phone or email + password, Flask session).

Sign-up confirms the phone number first (a 6-digit code, see bineye/phone.py). With JavaScript the code
step is a small window over the form; without it, /register/verify asks for the code on its own page.
"""
from flask import Blueprint, flash, g, redirect, render_template, request, session, url_for
from werkzeug.security import generate_password_hash

from ..extensions import db
from ..i18n import t
from ..models import Invite, Membership, User
from ..models.building import now
from ..phone import check_code, pretty, send_code, verification_on
from ..validators import check_password, clean_email, clean_name, clean_phone

bp = Blueprint("auth", __name__)


@bp.before_app_request
def load_user():
    """Make the signed-in user available as g.user on every request."""
    user_id = session.get("user_id")
    g.user = db.session.get(User, user_id) if user_id else None


def _safe_next(target):
    # Only follow local paths like /buildings, never another site.
    if target and target.startswith("/") and not target.startswith("//"):
        return target
    return None


def _pending_invite():
    """The invite whose WhatsApp link brought this visitor here, if it still works."""
    token = session.get("invite_token")
    invite = Invite.by_token(token) if token else None
    if invite is None or not invite.open or invite.building.deleted_at:
        session.pop("invite_token", None)
        return None
    return invite


def _sign_in(user, lang=None):
    lang = lang or session.get("lang")
    token = session.get("invite_token")
    session.clear()                 # new session on login
    session["user_id"] = user.id
    if lang:
        session["lang"] = lang
    if token:
        session["invite_token"] = token


def _create_account(name, phone, email, password_hash, verified):
    user = User(name=name, phone=phone, email=email, password_hash=password_hash,
                phone_verified_at=now() if verified else None)
    db.session.add(user)
    db.session.flush()
    invite = _pending_invite()
    if invite is not None and invite.phone == phone:
        from ..buildings.people_service import accept_invite
        accept_invite(invite, user)
    db.session.commit()
    _sign_in(user)
    session.pop("invite_token", None)
    if invite is not None and invite.phone == phone:
        session["building_id"] = invite.building_id
        session["welcome_invite"] = invite.id
        return redirect(url_for("people.join"))
    flash(t("auth.welcome"), "success")
    session["fresh_account"] = True
    return redirect(url_for("people.join", welcome=1))       # step 2: find your building


@bp.route("/register", methods=["GET", "POST"])
def register():
    if g.user:
        return redirect(url_for("main.home"))
    invite = _pending_invite()
    form = {"name": (invite.name or "") if invite else "", "phone": invite.phone if invite else "", "email": ""}
    errors = {}
    if request.method == "POST":
        form = {k: request.form.get(k, "") for k in form}
        if invite:
            form["phone"] = invite.phone            # the invite's number can't be changed
        name, errors["name"] = clean_name(form["name"])
        phone, errors["phone"] = clean_phone(form["phone"])
        email, errors["email"] = clean_email(form["email"])
        password, errors["password"] = check_password(request.form.get("password"))
        if not errors["password"] and password != request.form.get("confirm"):
            errors["confirm"] = "validation.confirm"
        if not errors["phone"] and User.query.filter_by(phone=phone).first():
            errors["phone"] = "auth.phone_taken"
        if email and not errors["email"] and User.query.filter_by(email=email).first():
            errors["email"] = "auth.email_taken"
        errors = {k: v for k, v in errors.items() if v}
        if not errors:
            if not verification_on() or session.get("verified_phone") == phone:
                session.pop("verified_phone", None)
                return _create_account(name, phone, email, generate_password_hash(password),
                                       verified=verification_on())
            # Without JavaScript: keep the form (password hashed) and ask for the code on its own page.
            session["pending_signup"] = {"name": name, "phone": phone, "email": email,
                                         "password_hash": generate_password_hash(password)}
            error, extra = send_code(phone, "signup")
            if error and error != "phone.wait":
                flash(t(error), "error")
            if extra.get("dev_code"):
                session["dev_code"] = extra["dev_code"]
            return redirect(url_for("auth.verify_signup"))
    return render_template("auth/register.html", form=form, errors=errors, invite=invite), (400 if errors else 200)


@bp.route("/register/verify", methods=["GET", "POST"])
def verify_signup():
    pending = session.get("pending_signup")
    if not pending or g.user:
        return redirect(url_for("auth.register"))
    error = None
    if request.method == "POST":
        if request.form.get("resend"):
            error, extra = send_code(pending["phone"], "signup")
            if extra.get("dev_code"):
                session["dev_code"] = extra["dev_code"]
            if not error:
                flash(t("phone.sent_again"), "success")
            error = t(error).replace("{s}", str(extra.get("wait", ""))) if error else None
        else:
            ok, key, left = check_code(pending["phone"], request.form.get("code"))
            if ok:
                if User.query.filter_by(phone=pending["phone"]).first():
                    session.pop("pending_signup", None)
                    flash(t("auth.phone_taken"), "error")
                    return redirect(url_for("auth.register"))
                session.pop("pending_signup", None)
                session.pop("dev_code", None)
                return _create_account(pending["name"], pending["phone"], pending["email"],
                                       pending["password_hash"], verified=True)
            error = t(key).replace("{n}", str(left))
    return render_template("auth/verify.html", phone=pretty(pending["phone"]), error=error,
                           dev_code=session.get("dev_code")), (400 if error else 200)


@bp.route("/login", methods=["GET", "POST"])
def login():
    if g.user:
        return redirect(url_for("main.home"))
    identifier = ""
    if request.method == "POST":
        identifier = request.form.get("identifier", "").strip()
        user = None
        if "@" in identifier:
            email, error = clean_email(identifier)
            if not error:
                user = User.query.filter_by(email=email).first()
        else:
            phone, error = clean_phone(identifier)
            if not error:
                user = User.query.filter_by(phone=phone).first()
        if user and user.check_password(request.form.get("password", "")):
            invite = _pending_invite()
            token = session.get("invite_token")
            _sign_in(user)
            session.pop("invite_token", None)
            target = _safe_next(request.args.get("next"))
            if target is None and invite is not None:
                target = url_for("people.invite", token=token)     # take the place you were invited to
            if target is None:
                in_a_building = Membership.query.filter_by(user_id=user.id).first() is not None
                target = url_for("buildings.overview") if in_a_building else url_for("buildings.my_buildings")
            session["after_login"] = target       # for the walk through the door (door.js goes to /continue)
            return redirect(target)
        # Same message whether the account exists or not.
        flash(t("auth.bad_login"), "error")
        return render_template("auth/login.html", identifier=identifier, invite=_pending_invite()), 401
    return render_template("auth/login.html", identifier=identifier, invite=_pending_invite())


@bp.get("/continue")
def continue_():
    """Where the door walk ends: the page the login decided on (or your building)."""
    target = _safe_next(session.pop("after_login", None))
    if target is None:
        target = url_for("buildings.overview") if g.user and g.get("building") else url_for("buildings.my_buildings")
    return redirect(target)


@bp.post("/logout")
def logout():
    lang = session.get("lang")
    session.clear()
    if lang:
        session["lang"] = lang
    flash(t("auth.logged_out"), "success")
    return redirect(url_for("main.home"))
