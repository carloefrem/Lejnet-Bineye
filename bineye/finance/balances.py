"""Balances: what a unit was charged minus what it paid (all in USD)."""
from decimal import Decimal

from sqlalchemy import func

from ..extensions import db
from ..models import Charge, Payment


def unit_totals(unit_id):
    charged = db.session.query(func.coalesce(func.sum(Charge.amount_usd), 0)).filter_by(unit_id=unit_id).scalar()
    paid = db.session.query(func.coalesce(func.sum(Payment.amount_usd), 0)).filter_by(unit_id=unit_id).scalar()
    charged, paid = Decimal(charged), Decimal(paid)
    return {"charged": charged, "paid": paid, "balance": charged - paid}   # balance > 0 means the unit owes


def unit_history(unit_id):
    """Charges and payments of one unit, newest first, with a running balance."""
    items = [{"date": c.due_date, "kind": "charge", "label": c.description, "amount": Decimal(c.amount_usd), "obj": c}
             for c in Charge.query.filter_by(unit_id=unit_id)]
    items += [{"date": p.paid_on, "kind": "payment", "label": f"#{p.receipt_no}", "amount": -Decimal(p.amount_usd), "obj": p}
              for p in Payment.query.filter_by(unit_id=unit_id)]
    items.sort(key=lambda i: (i["date"], 0 if i["kind"] == "charge" else 1))
    running = Decimal("0")
    for item in items:
        running += item["amount"]
        item["running"] = running
    return list(reversed(items))
