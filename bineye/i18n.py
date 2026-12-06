"""Very small translation helper (Arabic / English).

Strings live in bineye/translations/<lang>.json.
Templates call t("nav.home"); a missing key falls back to English, then to the key itself.
The chosen language is kept in the session.
"""
import json
import os

from flask import Blueprint, current_app, redirect, request, session, url_for

_translations = {}

bp = Blueprint("i18n", __name__)


def _load(app):
    folder = os.path.join(app.root_path, "translations")
    for lang in app.config["LANGUAGES"]:
        path = os.path.join(folder, f"{lang}.json")
        with open(path, encoding="utf-8") as f:
            _translations[lang] = json.load(f)


def current_language():
    lang = session.get("lang")
    if lang in current_app.config["LANGUAGES"]:
        return lang
    return current_app.config["LANGUAGES"][0]


def t(key):
    lang = current_language()
    return _translations.get(lang, {}).get(key) or _translations.get("en", {}).get(key) or key


@bp.route("/lang/<code>")
def set_language(code):
    # Allow-list: only accept languages we support.
    if code in current_app.config["LANGUAGES"]:
        session["lang"] = code
    target = request.referrer or url_for("main.home")
    # Only redirect back inside our own site.
    if not target.startswith(request.host_url):
        target = url_for("main.home")
    return redirect(target)


def init_i18n(app):
    _load(app)
    app.register_blueprint(bp)

    @app.context_processor
    def inject_i18n():
        lang = current_language()
        return {
            "t": t,
            "lang": lang,
            "text_dir": "rtl" if lang in app.config["RTL_LANGUAGES"] else "ltr",
        }
