"""Server-side validation (never trust the browser).

Each function returns (clean_value, error_key). error_key is a translation key,
or None when the value is valid.
"""
import re

NAME_RE = re.compile(r"^[^\W\d_][^\d_<>{}]{1,79}$", re.UNICODE)   # letters, spaces, - ' .
EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
# Lebanese numbers: optional +961 / 00961 / 961, optional leading 0, then 7-8 digits.
PHONE_RE = re.compile(r"^(?:\+961|00961|961)?0?([1-9]\d{6,7})$")


def clean_name(value):
    value = " ".join((value or "").split())
    if not NAME_RE.match(value):
        return value, "validation.name"
    return value, None


def clean_phone(value):
    digits = re.sub(r"[\s\-().]", "", value or "")
    match = PHONE_RE.match(digits)
    if not match:
        return value, "validation.phone"
    return "+961" + match.group(1), None


def clean_email(value, required=False):
    value = (value or "").strip().lower()
    if not value:
        return None, ("validation.email" if required else None)
    if len(value) > 120 or not EMAIL_RE.match(value):
        return value, "validation.email"
    return value, None


def check_password(value):
    value = value or ""
    if len(value) < 8 or len(value) > 128:
        return value, "validation.password"
    if not re.search(r"[A-Za-z]", value) or not re.search(r"\d", value):
        return value, "validation.password"
    return value, None
