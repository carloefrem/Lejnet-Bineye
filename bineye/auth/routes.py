"""Register, log in and log out (phone or email + password, Flask session)."""
from flask import Blueprint, flash, g, redirect, render_template, request, session, url_for

from ..extensions import db
from ..i18n import t
from ..models import User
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
    return url_for("main.home")


@bp.route("/register", methods=["GET", "POST"])
def register():
    if g.user:
        return redirect(url_for("main.home"))
    form = {"name": "", "phone": "", "email": ""}
    errors = {}
    if request.method == "POST":
        form = {k: request.form.get(k, "") for k in form}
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
            user = User(name=name, phone=phone, email=email)
            user.set_password(password)
            db.session.add(user)
            db.session.commit()
            session.clear()
            session["user_id"] = user.id
            flash(t("auth.welcome"), "success")
            return redirect(url_for("main.home"))
    return render_template("auth/register.html", form=form, errors=errors), (400 if errors else 200)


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
            lang = session.get("lang")
            session.clear()             # new session on login
            session["user_id"] = user.id
            if lang:
                session["lang"] = lang
            return redirect(_safe_next(request.args.get("next")))
        # Same message whether the account exists or not.
        flash(t("auth.bad_login"), "error")
        return render_template("auth/login.html", identifier=identifier), 401
    return render_template("auth/login.html", identifier=identifier)


@bp.post("/logout")
def logout():
    lang = session.get("lang")
    session.clear()
    if lang:
        session["lang"] = lang
    flash(t("auth.logged_out"), "success")
    return redirect(url_for("main.home"))
