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


# ---------- Buildings and units (Step 2, Carlo) ----------

UNIT_LABEL_RE = re.compile(r"^[\w\- ]{1,20}$", re.UNICODE)
AMPERE_CHOICES = [0, 3, 5, 10, 15, 20, 25, 30]    # allow-list of generator tiers


def clean_text(value, max_len, required=True):
    value = " ".join((value or "").split())
    if required and not value:
        return value, "validation.required"
    if len(value) > max_len or re.search(r"[<>{}]", value):
        return value, "validation.text"
    return value or None, None


def clean_unit_label(value):
    value = " ".join((value or "").split())
    if not UNIT_LABEL_RE.match(value):
        return value, "validation.unit_label"
    return value, None


def clean_int(value, low, high, required=False):
    value = (value or "").strip()
    if not value:
        return None, ("validation.number" if required else None)
    if not re.fullmatch(r"-?\d{1,9}", value) or not low <= int(value) <= high:
        return value, "validation.number"
    return int(value), None


def clean_choice(value, choices, error="validation.choice"):
    """Allow-list: the value must be one of the given choices."""
    if value not in choices:
        return value, error
    return value, None


def clean_amperes(value):
    number, error = clean_int(value, 0, 100)
    number = number or 0
    if error or number not in AMPERE_CHOICES:
        return value, "validation.amperes"
    return number, None


# ---------- Money and dates (Step 3, Carlo) ----------

from datetime import date as _date  # noqa: E402
from decimal import Decimal  # noqa: E402

MONEY_RE = re.compile(r"^\d{1,12}(?:\.\d{1,2})?$")
PERIOD_RE = re.compile(r"^(20\d{2})-(0[1-9]|1[0-2])$")


def clean_money(value, max_value=1_000_000):
    """A positive amount with at most 2 decimals. Commas as thousand separators are allowed."""
    value = (value or "").strip().replace(",", "")
    if not MONEY_RE.match(value):
        return value, "validation.money"
    amount = Decimal(value)
    if amount <= 0 or amount > max_value:
        return value, "validation.money"
    return amount, None


def clean_period(value):
    """A month written as YYYY-MM, e.g. 2026-12."""
    value = (value or "").strip()
    if not PERIOD_RE.match(value):
        return value, "validation.period"
    return value, None


def clean_date(value):
    """A date from <input type="date">, written as YYYY-MM-DD."""
    try:
        return _date.fromisoformat((value or "").strip()), None
    except ValueError:
        return value, "validation.date"


# ---------- Payments and uploads (Step 3, Gaelle) ----------

RATE_MIN, RATE_MAX = 1_000, 500_000          # LBP per 1 USD, sanity limits
MAX_PROOF_BYTES = 2 * 1024 * 1024             # 2 MB

# Allow-list by the file's first bytes, not by its name (a name can lie).
FILE_SIGNATURES = {
    b"\x89PNG\r\n\x1a\n": "image/png",
    b"\xff\xd8\xff": "image/jpeg",
    b"%PDF-": "application/pdf",
}


def clean_rate(value):
    rate, error = clean_money(value, RATE_MAX)
    if error or rate < RATE_MIN:
        return value, "validation.rate"
    return rate, None


def check_proof(file_storage):
    """Return (bytes, mimetype, error_key). No file is fine: (None, None, None)."""
    if file_storage is None or not file_storage.filename:
        return None, None, None
    data = file_storage.read(MAX_PROOF_BYTES + 1)
    if len(data) > MAX_PROOF_BYTES:
        return None, None, "validation.file_size"
    for signature, mimetype in FILE_SIGNATURES.items():
        if data.startswith(signature):
            return data, mimetype, None
    return None, None, "validation.file_type"
