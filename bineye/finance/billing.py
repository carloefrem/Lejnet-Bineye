"""Turning fee templates into charges. No Flask here, so it is easy to test."""
import calendar
from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from ..extensions import db
from ..models import Charge, FeeTemplate, Unit

CENT = Decimal("0.01")


def money(value):
    return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


def lived_in(units):
    """The units that share the bills: empty units are left out."""
    return [u for u in units if u.occupied is not False]


def split_amounts(fee, units):
    """Return {unit_id: amount} for one fee template and a list of units.

    Only units that are lived in pay. equal: the total is divided between them; leftover
    cents go to the first units so the shares always add up to the exact total.
    tier: each unit pays the price of its generator subscription size (no size, no charge).
    """
    units = lived_in(units)
    if fee.split == "tier":
        prices = fee.tier_prices()
        return {u.id: money(prices[u.amperes]) for u in units if u.amperes > 0 and u.amperes in prices}
    amount = Decimal(fee.amount_usd)
    if fee.split == "fixed":
        return {u.id: money(amount) for u in units}
    if fee.split == "ampere":
        return {u.id: money(amount * u.amperes) for u in units if u.amperes > 0}
    if not units:
        return {}
    cents = int(money(amount) * 100)
    base, extra = divmod(cents, len(units))
    return {u.id: Decimal(base + (1 if i < extra else 0)) / 100 for i, u in enumerate(units)}


def due_date_for(period, due_day):
    year, month = (int(x) for x in period.split("-"))
    last_day = calendar.monthrange(year, month)[1]
    return date(year, month, min(due_day, last_day))


def generate_month(building_id, period):
    """Create this month's charges for every active fee. Safe to run twice:
    a unit already charged for a fee this month is skipped. Returns the count created."""
    units = Unit.query.filter_by(building_id=building_id).order_by(Unit.label).all()
    fees = FeeTemplate.query.filter_by(building_id=building_id, active=True).all()
    created = 0
    for fee in fees:
        already = {c.unit_id for c in Charge.query.filter_by(fee_template_id=fee.id, period=period)}
        for unit_id, amount in split_amounts(fee, units).items():
            if unit_id in already or amount <= 0:
                continue
            db.session.add(Charge(
                building_id=building_id, unit_id=unit_id, fee_template_id=fee.id, kind="monthly",
                description=fee.name, period=period, amount_usd=amount,
                due_date=due_date_for(period, fee.due_day),
            ))
            created += 1
    db.session.commit()
    return created
