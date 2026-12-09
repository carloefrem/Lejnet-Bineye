"""Recording payments (USD or LBP), receipts, proof files and each resident's balance."""
from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from flask import Response, abort, flash, g, redirect, render_template, request, url_for
from sqlalchemy import func

from ..buildings.access import building_required, has_perm, my_units, perm_required
from ..extensions import db
from ..i18n import t
from ..models import Membership, Payment, Unit
from ..models.payment import PAYMENT_METHODS
from ..validators import (check_proof, clean_choice, clean_date, clean_int, clean_money, clean_rate,
                          clean_text)
from . import bp
from .balances import unit_history, unit_totals
from ..rooms import month_calendar, open_charges

MANAGERS = ("fees",)
CURRENCY_FOR_METHOD = {"cash_usd": "USD", "cash_lbp": "LBP"}


def to_usd(amount, currency, rate):
    if currency == "USD":
        return amount
    return (amount / rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


@bp.route("/payments", methods=["GET", "POST"])
@perm_required(*MANAGERS)
def payments():
    form = {"unit_id": "", "currency": "USD", "amount": "", "rate_lbp": "", "method": "cash_usd",
            "reference": "", "note": "", "paid_on": date.today().isoformat()}
    errors = {}
    if request.method == "GET" and request.args.get("unit"):
        # Coming from the statement's "See unpaid bills": open the form on that apartment.
        picked, error = clean_int(request.args.get("unit"), 1, 10**9, required=True)
        unit = db.session.get(Unit, picked) if not error else None
        if unit is not None and unit.building_id == g.building.id:
            form["unit_id"] = str(unit.id)
            owed = unit_totals(unit.id)["balance"]
            if owed > 0:
                form["amount"] = f"{owed:.2f}"
    if request.method == "POST":
        form = {k: request.form.get(k, "") for k in form}
        unit_id, errors["unit_id"] = clean_int(form["unit_id"], 1, 10**9, required=True)
        unit = db.session.get(Unit, unit_id) if not errors["unit_id"] else None
        if not errors["unit_id"] and (unit is None or unit.building_id != g.building.id):
            errors["unit_id"] = "validation.choice"
        currency, errors["currency"] = clean_choice(form["currency"], ["USD", "LBP"])
        method, errors["method"] = clean_choice(form["method"], PAYMENT_METHODS)
        if not errors["method"] and CURRENCY_FOR_METHOD.get(method, currency) != currency:
            errors["method"] = "payments.method_currency"
        amount, errors["amount"] = clean_money(form["amount"], 100_000_000_000 if currency == "LBP" else 1_000_000)
        rate = None
        if currency == "LBP":
            rate, errors["rate_lbp"] = clean_rate(form["rate_lbp"])
        paid_on, errors["paid_on"] = clean_date(form["paid_on"])
        if not errors["paid_on"] and paid_on > date.today():
            errors["paid_on"] = "payments.future_date"
        reference, errors["reference"] = clean_text(form["reference"], 60, required=False)
        note, errors["note"] = clean_text(form["note"], 200, required=False)
        proof, mimetype, errors["proof"] = check_proof(request.files.get("proof"))
        errors = {k: v for k, v in errors.items() if v}
        if not errors:
            next_no = (db.session.query(func.coalesce(func.max(Payment.receipt_no), 0))
                       .filter_by(building_id=g.building.id).scalar() + 1)
            payment = Payment(
                building_id=g.building.id, unit_id=unit.id, receipt_no=next_no,
                amount=amount, currency=currency, rate_lbp=rate, amount_usd=to_usd(amount, currency, rate),
                method=method, reference=reference, note=note, paid_on=paid_on,
                recorded_by_id=g.user.id, proof_data=proof, proof_mimetype=mimetype,
            )
            db.session.add(payment)
            db.session.commit()
            flash(t("payments.saved").replace("{n}", str(next_no)), "success")
            return redirect(url_for("finance.receipt", payment_id=payment.id))
    recent = (Payment.query.filter_by(building_id=g.building.id)
              .order_by(Payment.receipt_no.desc()).limit(50).all())
    balances = {u.id: unit_totals(u.id)["balance"] for u in g.building.units}
    dues = {}
    for u in g.building.units:
        rows, credit = open_charges(u.id)
        dues[u.id] = {"credit": f"{credit:.2f}", "charges": [
            {"label": r["charge"].description, "due": r["charge"].due_date.isoformat(), "amount": f"{r['amount']:.2f}",
             "paid": f"{r['paid']:.2f}", "left": f"{r['left']:.2f}", "pct": r["pct"], "receipts": r["receipts"]}
            for r in rows]}
    # The recent receipts, so a tap on "Receipt" can open that receipt on the receipt book.
    receipts = {p.id: {"no": f"{p.receipt_no:04d}", "unit": p.unit.label, "date": p.paid_on.isoformat(),
                       "sum": (f"{p.amount:,.0f} LBP" if p.currency == "LBP" else f"${p.amount:.2f}"),
                       "usd": f"{p.amount_usd:.2f}", "rate": (f"{p.rate_lbp:,.0f}" if p.rate_lbp else ""),
                       "method": t("method." + p.method), "ref": p.reference or "", "note": p.note or "",
                       "by": p.recorded_by.name if p.recorded_by else ""} for p in recent}
    method_labels = {m: t("method." + m) for m in PAYMENT_METHODS}
    return render_template("finance/payments.html", form=form, errors=errors, recent=recent,
                           methods=PAYMENT_METHODS, balances=balances, dues=dues, receipts=receipts,
                           method_labels=method_labels), (400 if errors else 200)


def _payment_for_viewer(payment_id):
    """Managers see every payment; owners/tenants only their own unit's."""
    payment = db.session.get(Payment, payment_id)
    if payment is None or payment.building_id != g.building.id:
        abort(404)
    if has_perm(*MANAGERS):
        return payment
    if not Membership.query.filter_by(user_id=g.user.id, unit_id=payment.unit_id).first():
        abort(403)
    return payment


@bp.route("/payments/<int:payment_id>/receipt")
@building_required
def receipt(payment_id):
    payment = _payment_for_viewer(payment_id)
    return render_template("finance/receipt.html", p=payment, totals=unit_totals(payment.unit_id))


@bp.route("/payments/<int:payment_id>/proof")
@building_required
def proof(payment_id):
    payment = _payment_for_viewer(payment_id)
    if not payment.proof_data:
        abort(404)
    return Response(payment.proof_data, mimetype=payment.proof_mimetype,
                    headers={"Content-Disposition": f"inline; filename=proof-{payment.receipt_no}",
                             "X-Content-Type-Options": "nosniff"})


@bp.route("/balance")
@building_required
def my_balance():
    """A resident's own units only. Other units' balances are never shown here."""
    units = [{"unit": u, "totals": unit_totals(u.id), "history": unit_history(u.id),
              "last_payment": Payment.query.filter_by(unit_id=u.id).order_by(Payment.paid_on.desc(), Payment.receipt_no.desc()).first()}
             for u in my_units()]
    # The calendar on the fridge: this month, with the first unit's due dates and payment days marked.
    today = date.today()
    marks = {}
    if units:
        for row in units[0]["history"]:
            if row["date"].year == today.year and row["date"].month == today.month:
                marks[row["date"].day] = "paid" if row["kind"] == "payment" else marks.get(row["date"].day, "due")
    return render_template("finance/balance.html", units=units, today=today, cal=month_calendar(today, marks))


@bp.app_errorhandler(413)
def too_large(error):
    flash(t("validation.file_size"), "error")
    return redirect(request.referrer or url_for("main.home"))
