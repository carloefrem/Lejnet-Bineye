"""Payments recorded by the treasurer. LBP payments keep the day's exchange rate,
so an old receipt never changes when the rate moves."""
from datetime import datetime, timezone

from ..extensions import db

PAYMENT_METHODS = ["cash_usd", "cash_lbp", "whish_omt", "bank"]
CURRENCIES = ["USD", "LBP"]


class Payment(db.Model):
    __tablename__ = "payments"
    __table_args__ = (db.UniqueConstraint("building_id", "receipt_no", name="uq_receipt_no"),)

    id = db.Column(db.Integer, primary_key=True)
    building_id = db.Column(db.Integer, db.ForeignKey("buildings.id"), nullable=False, index=True)
    unit_id = db.Column(db.Integer, db.ForeignKey("units.id"), nullable=False, index=True)
    receipt_no = db.Column(db.Integer, nullable=False)          # 1, 2, 3 ... per building
    amount = db.Column(db.Numeric(16, 2), nullable=False)       # in the currency paid
    currency = db.Column(db.String(3), nullable=False)
    rate_lbp = db.Column(db.Numeric(12, 2), nullable=True)      # LBP per 1 USD, only for LBP payments
    amount_usd = db.Column(db.Numeric(12, 2), nullable=False)   # what this payment is worth in USD
    method = db.Column(db.String(12), nullable=False)
    reference = db.Column(db.String(60), nullable=True)         # Whish/OMT code, bank reference ...
    note = db.Column(db.String(200), nullable=True)
    paid_on = db.Column(db.Date, nullable=False)
    recorded_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Proof of payment (photo or PDF). Kept in the database because Render's
    # free disk is wiped on every deploy.
    proof_data = db.Column(db.LargeBinary, nullable=True)
    proof_mimetype = db.Column(db.String(40), nullable=True)

    unit = db.relationship("Unit")
    recorded_by = db.relationship("User")
