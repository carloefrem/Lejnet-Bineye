"""App settings, read from environment variables (or a local .env file)."""
import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))


def _database_url():
    """Return a SQLAlchemy-ready database URL.

    - Locally, with no DATABASE_URL set, use a SQLite file so you can start
      without installing PostgreSQL.
    - On Render, DATABASE_URL points to PostgreSQL. Render may give it as
      postgres://..., which SQLAlchemy no longer accepts, so we switch it to
      postgresql+psycopg://... (the psycopg 3 driver).
    """
    url = os.environ.get("DATABASE_URL", "").strip()
    if not url:
        return "sqlite:///" + os.path.join(BASE_DIR, "local.db")
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://"):]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-change-me")
    SQLALCHEMY_DATABASE_URI = _database_url()
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    # Languages the interface supports; the first one is the default.
    LANGUAGES = ["en", "ar"]
    RTL_LANGUAGES = {"ar"}

    # Forms must send the CSRF token (see bineye/security.py).
    CSRF_ENABLED = True
    # Session cookie: not readable by JavaScript, only sent from our own site.
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    # Refuse uploads bigger than 3 MB (proof of payment files are limited to 2 MB).
    MAX_CONTENT_LENGTH = 3 * 1024 * 1024

    # Phone numbers are confirmed with a 6-digit code (see bineye/phone.py).
    PHONE_VERIFICATION = os.environ.get("PHONE_VERIFICATION", "1") != "0"
    # "log": development, the code is printed in the log and shown on screen. "twilio": really sent.
    PHONE_SENDER = os.environ.get("PHONE_SENDER", "log")
    TWILIO_ACCOUNT_SID = os.environ.get("TWILIO_ACCOUNT_SID", "")
    TWILIO_AUTH_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN", "")
    TWILIO_FROM = os.environ.get("TWILIO_FROM", "")              # "+1..." for SMS, "whatsapp:+1..." for WhatsApp
    TWILIO_CONTENT_SID = os.environ.get("TWILIO_CONTENT_SID", "")  # approved WhatsApp code template


class TestConfig(Config):
    TESTING = True
    SECRET_KEY = "test"
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    CSRF_ENABLED = False   # tests post forms directly; test_auth.py checks CSRF itself
    PHONE_VERIFICATION = False   # most tests skip the code step; test_people.py switches it on
    PHONE_SENDER = "log"
