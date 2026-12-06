"""Numbers for the building statement. No Flask here, so it is easy to test."""
from decimal import Decimal

from ..finance.billing import due_date_for
from ..finance.balances import unit_totals
from ..models import Charge, Payment, Unit
from ..models.payment import PAYMENT_METHODS


def month_bounds(period):
    return due_date_for(period, 1), due_date_for(period, 31)


def building_statement(building_id, period, per_unit=False):
    first, last = month_bounds(period)
    charges = Charge.query.filter_by(building_id=building_id).filter(
        (Charge.period == period) | (Charge.period.is_(None) & Charge.due_date.between(first, last))).all()
    payments = Payment.query.filter_by(building_id=building_id).filter(Payment.paid_on.between(first, last)).all()
    charged = sum((Decimal(c.amount_usd) for c in charges), Decimal("0"))
    collected = sum((Decimal(p.amount_usd) for p in payments), Decimal("0"))

    units = Unit.query.filter_by(building_id=building_id).order_by(Unit.label).all()
    balances = {u.id: unit_totals(u.id)["balance"] for u in units}
    outstanding = sum((b for b in balances.values() if b > 0), Decimal("0"))

    by_method = {m: Decimal("0") for m in PAYMENT_METHODS}
    for p in payments:
        by_method[p.method] += Decimal(p.amount_usd)

    result = {
        "period": period,
        "charged": f"{charged:.2f}",
        "collected": f"{collected:.2f}",
        "outstanding": f"{outstanding:.2f}",
        "collection_rate": round(float(collected / charged * 100)) if charged else None,
        "units_behind": sum(1 for b in balances.values() if b > 0),
        "unit_count": len(units),
        "by_method": [{"method": m, "usd": f"{v:.2f}"} for m, v in by_method.items()],
    }
    if per_unit:
        charged_by_unit = {}
        for c in charges:
            charged_by_unit[c.unit_id] = charged_by_unit.get(c.unit_id, Decimal("0")) + Decimal(c.amount_usd)
        paid_by_unit = {}
        for p in payments:
            paid_by_unit[p.unit_id] = paid_by_unit.get(p.unit_id, Decimal("0")) + Decimal(p.amount_usd)
        result["units"] = [{
            "unit": u.label,
            "charged": f"{charged_by_unit.get(u.id, 0):.2f}",
            "paid": f"{paid_by_unit.get(u.id, 0):.2f}",
            "balance": f"{balances[u.id]:.2f}",
        } for u in units]
    return result
