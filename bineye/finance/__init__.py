"""Money: fees and charges (fees.py), payments and balances (payments.py).

Both files add routes to the same blueprint, so the URLs stay together.
"""
from flask import Blueprint

bp = Blueprint("finance", __name__)

from . import fees, payments  # noqa: E402,F401
