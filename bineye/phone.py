"""Confirming that a phone number really belongs to the person typing it.

We send a 6-digit code and the person types it back. Invites, join requests and WhatsApp messages
all find people by phone, so a number only counts once it is confirmed.

How codes are sent (PHONE_SENDER in the settings):
  "log"     development: the code is written to the server log and shown on screen
  "twilio"  SMS or WhatsApp through Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM,
            and TWILIO_CONTENT_SID for an approved WhatsApp authentication template)

Limits: a code lasts 10 minutes and allows 5 tries; one new code per number every 30 seconds,
at most 5 per number and 15 per IP address per hour. Only a hash of each code is stored.
"""
import base64
import hashlib
import hmac
import json
import secrets
import urllib.parse
import urllib.request
from datetime import timedelta

from flask import Blueprint, current_app, g, jsonify, request, session

from .extensions import db
from .i18n import t
from .models import PhoneCode, User
from .models.building import aware, now
from .models.people import CODE_MINUTES, CODE_TRIES
from .validators import clean_phone

bp = Blueprint("phone", __name__)

RESEND_SECONDS = 30
PER_PHONE_HOUR = 5
PER_IP_HOUR = 15


def verification_on():
    return current_app.config.get("PHONE_VERIFICATION", True)


def is_verified(user):
    """True if this account's number is confirmed (always true when verification is switched off)."""
    return bool(user) and (not verification_on() or user.phone_verified_at is not None)


def pretty(phone):
    """+96103123456 -> +961 3 123 456 (for showing, never for storing)."""
    digits = (phone or "").replace("+961", "")
    if len(digits) == 7:
        return f"+961 {digits[0]} {digits[1:4]} {digits[4:]}"
    if len(digits) == 8:
        return f"+961 {digits[:2]} {digits[2:5]} {digits[5:]}"
    return phone or ""


def wa_number(phone):
    """The digits wa.me wants: 9613123456."""
    return (phone or "").lstrip("+")


def _hash(phone, code):
    key = current_app.config["SECRET_KEY"].encode()
    return hmac.new(key, f"{phone}:{code}".encode(), hashlib.sha256).hexdigest()


def _client_ip():
    return (request.headers.get("X-Forwarded-For", "").split(",")[0].strip() or request.remote_addr or "")[:45]


def send_code(phone, purpose):
    """Make and send a new code. Returns (error_key or None, extra) where extra may hold the code
    itself (development only) and how many seconds until another can be sent."""
    hour_ago = now() - timedelta(hours=1)
    recent = PhoneCode.query.filter(PhoneCode.phone == phone, PhoneCode.created_at > hour_ago) \
        .order_by(PhoneCode.created_at.desc()).all()
    if recent:
        wait = RESEND_SECONDS - int((now() - aware(recent[0].created_at)).total_seconds())
        if wait > 0:
            return "phone.wait", {"wait": wait}
    if len(recent) >= PER_PHONE_HOUR:
        return "phone.too_many", {}
    ip = _client_ip()
    if ip and PhoneCode.query.filter(PhoneCode.ip == ip, PhoneCode.created_at > hour_ago).count() >= PER_IP_HOUR:
        return "phone.too_many", {}

    code = f"{secrets.randbelow(1_000_000):06d}"
    # Older codes for this number stop working.
    for old in PhoneCode.query.filter_by(phone=phone, used_at=None).all():
        old.used_at = now()
    db.session.add(PhoneCode(phone=phone, code_hash=_hash(phone, code), purpose=purpose, ip=ip,
                             expires_at=now() + timedelta(minutes=CODE_MINUTES)))
    db.session.commit()

    extra = {"wait": RESEND_SECONDS}
    sender = current_app.config.get("PHONE_SENDER", "log")
    if sender == "twilio":
        try:
            _send_twilio(phone, code)
        except Exception as exc:          # the provider is down or refused: say so, don't crash
            current_app.logger.error("Could not send the code to %s: %s", phone, exc)
            return "phone.send_failed", {}
    else:
        current_app.logger.warning("binaCom code for %s: %s", phone, code)
        extra["dev_code"] = code          # no SMS service in development: show it on screen
    return None, extra


def _send_twilio(phone, code):
    cfg = current_app.config
    sid, token, sender = cfg["TWILIO_ACCOUNT_SID"], cfg["TWILIO_AUTH_TOKEN"], cfg["TWILIO_FROM"]
    to = ("whatsapp:" + phone) if sender.startswith("whatsapp:") else phone
    data = {"From": sender, "To": to}
    if cfg.get("TWILIO_CONTENT_SID"):          # approved WhatsApp authentication template
        data["ContentSid"] = cfg["TWILIO_CONTENT_SID"]
        data["ContentVariables"] = json.dumps({"1": code})
    else:
        data["Body"] = f"{code} is your binaCom code. It works for {CODE_MINUTES} minutes."
    req = urllib.request.Request(
        f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json",
        data=urllib.parse.urlencode(data).encode(),
        headers={"Authorization": "Basic " + base64.b64encode(f"{sid}:{token}".encode()).decode()})
    with urllib.request.urlopen(req, timeout=10) as resp:
        if resp.status >= 300:
            raise RuntimeError(f"Twilio answered {resp.status}")


def check_code(phone, code):
    """Returns (ok, error_key, tries_left)."""
    row = PhoneCode.query.filter_by(phone=phone, used_at=None).order_by(PhoneCode.created_at.desc()).first()
    if row is None or aware(row.expires_at) <= now():
        return False, "phone.expired", 0
    if row.attempts >= CODE_TRIES:
        return False, "phone.no_tries", 0
    if not hmac.compare_digest(row.code_hash, _hash(phone, (code or "").strip())):
        row.attempts += 1
        db.session.commit()
        left = CODE_TRIES - row.attempts
        return False, ("phone.wrong" if left else "phone.no_tries"), left
    row.used_at = now()
    db.session.commit()
    return True, None, CODE_TRIES - row.attempts


def _which_phone(purpose):
    """Sign-up: the number typed in the form (must be free). Verify: the signed-in account's number."""
    if purpose == "verify":
        if not g.get("user"):
            return None, "phone.sign_in"
        return g.user.phone, None
    phone, error = clean_phone((request.get_json(silent=True) or {}).get("phone") or request.form.get("phone"))
    if error:
        return None, error
    if User.query.filter_by(phone=phone).first():
        return None, "auth.phone_taken"
    return phone, None


def _purpose():
    data = request.get_json(silent=True) or {}
    purpose = data.get("purpose") or request.form.get("purpose")
    return purpose if purpose in ("signup", "verify") else "signup"


@bp.post("/phone/send")
def send():
    purpose = _purpose()
    phone, error = _which_phone(purpose)
    if error:
        return jsonify(ok=False, error=t(error)), 400
    error, extra = send_code(phone, purpose)
    if error:
        msg = t(error).replace("{s}", str(extra.get("wait", "")))
        return jsonify(ok=False, error=msg, wait=extra.get("wait")), 429 if error != "phone.send_failed" else 502
    return jsonify(ok=True, phone=pretty(phone), wait=extra["wait"], dev_code=extra.get("dev_code"))


@bp.post("/phone/check")
def check():
    purpose = _purpose()
    phone, error = _which_phone(purpose)
    if error:
        return jsonify(ok=False, error=t(error)), 400
    data = request.get_json(silent=True) or {}
    ok, error, left = check_code(phone, data.get("code") or request.form.get("code"))
    if not ok:
        return jsonify(ok=False, error=t(error).replace("{n}", str(left)), left=left), 400
    if purpose == "verify":
        g.user.phone_verified_at = now()
        db.session.commit()
    else:
        session["verified_phone"] = phone      # the register form may now create this account
    return jsonify(ok=True)
