"""Fee templates (what the building charges every month) and charges (what each unit owes)."""
from datetime import datetime, timezone

from ..extensions import db

FEE_CATEGORIES = ["generator", "water", "elevator", "concierge", "cleaning", "maintenance", "other"]
# The bills the fees page offers. Generator and maintenance are there for every building;
# the others are added with one click when the building has them.
CORE_BILLS = ["maintenance"]
OPTIONAL_BILLS = ["water", "elevator", "cleaning", "concierge"]
# How a monthly fee is shared between the units that are lived in:
#   equal  - the total amount is divided equally
#   tier   - generator: each unit pays the price of its subscription size (5A, 10A, ...)
#   fixed  - every unit pays the same fixed amount (older fees)
#   ampere - each unit pays (rate per ampere x its generator amperes) (older fees)
SPLIT_METHODS = ["equal", "tier", "fixed", "ampere"]
CHARGE_KINDS = ["monthly", "one_off", "opening"]


class FeeTemplate(db.Model):
    __tablename__ = "fee_templates"

    id = db.Column(db.Integer, primary_key=True)
    building_id = db.Column(db.Integer, db.ForeignKey("buildings.id"), nullable=False, index=True)
    name = db.Column(db.String(80), nullable=False)
    category = db.Column(db.String(20), nullable=False)
    split = db.Column(db.String(10), nullable=False)
    # equal: total for the building · fixed: per unit · ampere: per ampere. Always USD.
    amount_usd = db.Column(db.Numeric(12, 2), nullable=False)
    due_day = db.Column(db.Integer, nullable=False, default=10)     # day of the month the charge is due
    active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    tiers = db.relationship("FeeTier", back_populates="fee", cascade="all, delete-orphan",
                            order_by="FeeTier.amperes")

    def tier_prices(self):
        """{amperes: price} for a generator fee."""
        return {tier.amperes: tier.amount_usd for tier in self.tiers}


class FeeTier(db.Model):
    """Generator: the monthly price of one subscription size, e.g. 5A = $25."""
    __tablename__ = "fee_tiers"
    __table_args__ = (db.UniqueConstraint("fee_template_id", "amperes", name="uq_fee_tier"),)

    id = db.Column(db.Integer, primary_key=True)
    fee_template_id = db.Column(db.Integer, db.ForeignKey("fee_templates.id"), nullable=False, index=True)
    amperes = db.Column(db.Integer, nullable=False)
    amount_usd = db.Column(db.Numeric(12, 2), nullable=False)

    fee = db.relationship("FeeTemplate", back_populates="tiers")


class Charge(db.Model):
    __tablename__ = "charges"
    __table_args__ = (
        # A monthly fee can only be charged once per unit per month.
        db.UniqueConstraint("fee_template_id", "unit_id", "period", name="uq_charge_once_per_month"),
    )

    id = db.Column(db.Integer, primary_key=True)
    building_id = db.Column(db.Integer, db.ForeignKey("buildings.id"), nullable=False, index=True)
    unit_id = db.Column(db.Integer, db.ForeignKey("units.id"), nullable=False, index=True)
    fee_template_id = db.Column(db.Integer, db.ForeignKey("fee_templates.id"), nullable=True)
    kind = db.Column(db.String(10), nullable=False, default="monthly")
    description = db.Column(db.String(120), nullable=False)
    period = db.Column(db.String(7), nullable=True)                 # "2026-12" for monthly charges
    amount_usd = db.Column(db.Numeric(12, 2), nullable=False)
    due_date = db.Column(db.Date, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    unit = db.relationship("Unit")
    fee_template = db.relationship("FeeTemplate")
