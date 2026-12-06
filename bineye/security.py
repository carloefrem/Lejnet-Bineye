"""Small CSRF protection for every form (no extra library needed).

Each session gets a random token. Forms include it as a hidden field:
    <input type="hidden" name="csrf_token" value="{{ csrf_token() }}">
Every POST without the right token is refused with 400.
"""
import secrets

from flask import abort, request, session


def csrf_token():
    if "csrf_token" not in session:
        session["csrf_token"] = secrets.token_hex(16)
    return session["csrf_token"]


def init_security(app):
    @app.before_request
    def check_csrf():
        if not app.config.get("CSRF_ENABLED", True):
            return
        if request.method == "POST":
            sent = request.form.get("csrf_token") or request.headers.get("X-CSRF-Token")
            if not sent or sent != session.get("csrf_token"):
                abort(400)

    app.jinja_env.globals["csrf_token"] = csrf_token
