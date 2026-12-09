"""Fee templates, monthly charge generation and one-off charges (treasurer/admin)."""
from datetime import date

import click
from flask import abort, flash, g, jsonify, redirect, render_template, request, url_for

from ..buildings.access import has_perm, perm_required
from ..extensions import db
from ..i18n import t
from ..models import Building, Charge, FeeTemplate, Unit
from ..models.billing import CHARGE_KINDS, FEE_CATEGORIES, SPLIT_METHODS
from ..validators import clean_choice, clean_date, clean_int, clean_money, clean_period, clean_text
from . import bp
from .billing import due_date_for, generate_month, split_amounts
from ..rooms import month_calendar

MANAGERS = ("fees",)          # the permission that sets fees and records payments


def this_month():
    return date.today().strftime("%Y-%m")


def month_bounds(period):
    first = due_date_for(period, 1)
    return first, due_date_for(period, 31)


@bp.route("/fees", methods=["GET", "POST"])
@perm_required(*MANAGERS)
def fees():
    errors = {}
    form = {"name": "", "category": "generator", "split": "equal", "amount_usd": "", "due_day": "10"}
    if request.method == "POST":
        form = {k: request.form.get(k, "") for k in form}
        name, errors["name"] = clean_text(form["name"], 80)
        category, errors["category"] = clean_choice(form["category"], FEE_CATEGORIES)
        split, errors["split"] = clean_choice(form["split"], SPLIT_METHODS)
        amount, errors["amount_usd"] = clean_money(form["amount_usd"], 100_000)
        due_day, errors["due_day"] = clean_int(form["due_day"], 1, 28, required=True)
        errors = {k: v for k, v in errors.items() if v}
        if not errors:
            db.session.add(FeeTemplate(building_id=g.building.id, name=name, category=category,
                                       split=split, amount_usd=amount, due_day=due_day))
            db.session.commit()
            flash(t("fees.created"), "success")
            return redirect(url_for("finance.fees"))
    templates = FeeTemplate.query.filter_by(building_id=g.building.id).order_by(FeeTemplate.name).all()
    return render_template("finance/fees.html", templates=templates, form=form, errors=errors,
                           categories=FEE_CATEGORIES, splits=SPLIT_METHODS,
                           unit_count=len(g.building.units)), (400 if errors else 200)


@bp.post("/fees/<int:fee_id>/toggle")
@perm_required(*MANAGERS)
def toggle_fee(fee_id):
    fee = db.session.get(FeeTemplate, fee_id)
    if fee is None or fee.building_id != g.building.id:
        abort(404)
    fee.active = not fee.active
    db.session.commit()
    return redirect(url_for("finance.fees"))


@bp.get("/fees/preview")
@perm_required(*MANAGERS)
def fee_preview():
    """JSON used by fees.js: what each unit would pay for a fee before it is saved."""
    split, e1 = clean_choice(request.args.get("split"), SPLIT_METHODS)
    amount, e2 = clean_money(request.args.get("amount"), 100_000)
    if e1 or e2:
        return jsonify({"error": t(e1 or e2)}), 400
    fee = FeeTemplate(split=split, amount_usd=amount)
    units = Unit.query.filter_by(building_id=g.building.id).order_by(Unit.label).all()
    shares = split_amounts(fee, units)
    rows = [{"unit": u.label, "amperes": u.amperes, "amount": f"{shares.get(u.id, 0):.2f}"} for u in units]
    total = sum(shares.values())
    return jsonify({"rows": rows, "total": f"{total:.2f}"})


@bp.route("/charges")
@perm_required("fees", "books")
def charges():
    period, error = clean_period(request.args.get("period") or this_month())
    if error:
        period = this_month()
    first, last = month_bounds(period)
    # Monthly charges of that month, plus one-off charges due in that month.
    rows = (Charge.query.filter_by(building_id=g.building.id)
            .filter((Charge.period == period)
                    | (Charge.period.is_(None) & Charge.due_date.between(first, last)))
            .join(Unit).order_by(Unit.label, Charge.id).all())
    total = sum((c.amount_usd for c in rows), 0)
    shown = date(int(period[:4]), int(period[5:7]), 1)
    return render_template("finance/charges.html", charges=rows, period=period, total=total,
                           cal=month_calendar(shown), kinds=[k for k in CHARGE_KINDS if k != "monthly"],
                           can_manage=has_perm(*MANAGERS), today=date.today().isoformat())


@bp.post("/charges/generate")
@perm_required(*MANAGERS)
def generate():
    period, error = clean_period(request.form.get("period"))
    if error:
        flash(t(error), "error")
        return redirect(url_for("finance.charges"))
    created = generate_month(g.building.id, period)
    flash(t("charges.generated").replace("{n}", str(created)), "success")
    return redirect(url_for("finance.charges", period=period))


@bp.post("/charges/one-off")
@perm_required(*MANAGERS)
def one_off():
    """A single charge for one unit or every unit: repairs, opening balances (old arrears)."""
    kind, error = clean_choice(request.form.get("kind"), ["one_off", "opening"])
    description, e2 = clean_text(request.form.get("description"), 120)
    amount, e3 = clean_money(request.form.get("amount_usd"), 100_000)
    due, e4 = clean_date(request.form.get("due_date"))
    error = error or e2 or e3 or e4
    target = request.form.get("unit_id", "")
    if target == "all":
        units = g.building.units
    else:
        unit_id, e5 = clean_int(target, 1, 10**9, required=True)
        unit = db.session.get(Unit, unit_id) if not e5 else None
        if unit is None or unit.building_id != g.building.id:
            error = error or "validation.choice"
        units = [unit] if unit else []
    if error:
        flash(t(error), "error")
    else:
        for unit in units:
            db.session.add(Charge(building_id=g.building.id, unit_id=unit.id, kind=kind,
                                  description=description, amount_usd=amount, due_date=due))
        db.session.commit()
        flash(t("charges.added"), "success")
    return redirect(url_for("finance.charges"))


@bp.post("/charges/<int:charge_id>/delete")
@perm_required(*MANAGERS)
def delete_charge(charge_id):
    charge = db.session.get(Charge, charge_id)
    if charge is None or charge.building_id != g.building.id:
        abort(404)
    period = charge.period
    db.session.delete(charge)
    db.session.commit()
    flash(t("charges.deleted"), "success")
    return redirect(url_for("finance.charges", period=period))


@bp.cli.command("generate-charges")
@click.option("--period", default=None, help="Month as YYYY-MM (default: this month)")
def generate_charges_command(period):
    """Create the month's charges for every building.

    Run by hand or from a Render Cron Job on the 1st of each month:
        flask --app app finance generate-charges
    """
    period = period or this_month()
    if clean_period(period)[1]:
        raise click.BadParameter("use YYYY-MM", param_hint="--period")
    for building in Building.query.all():
        created = generate_month(building.id, period)
        click.echo(f"{building.name}: {created} charges for {period}")
