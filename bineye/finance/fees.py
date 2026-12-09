"""The building's bills, monthly charge generation and one-off charges (treasurer/admin)."""
import re
from datetime import date

import click
from flask import abort, flash, g, redirect, render_template, request, url_for

from ..buildings.access import has_perm, perm_required
from ..extensions import db
from ..i18n import t
from ..models import Building, Charge, FeeTemplate, FeeTier, Unit
from ..models.billing import CHARGE_KINDS, CORE_BILLS, OPTIONAL_BILLS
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


def _natural(label):
    """Sort "2A" before "10A"."""
    return [int(part) if part.isdigit() else part.lower() for part in re.split(r"(\d+)", label)]


def _bills(building):
    """The building's fees, sorted into what the fees page shows.

    generator: the generator fee (priced per subscription size) · named: {category: fee} for the
    bills split equally (maintenance, water, ...) · others: bills the committee named itself ·
    older: fees set up the old way (fixed per unit, per ampere), which can still be paused.
    """
    out = {"generator": None, "named": {}, "others": [], "older": []}
    for fee in FeeTemplate.query.filter_by(building_id=building.id).order_by(FeeTemplate.id):
        if fee.split == "tier" and out["generator"] is None:
            out["generator"] = fee
        elif fee.split == "equal" and fee.category == "other":
            out["others"].append(fee)
        elif fee.split == "equal" and fee.category in CORE_BILLS + OPTIONAL_BILLS and fee.category not in out["named"]:
            out["named"][fee.category] = fee
        else:
            out["older"].append(fee)
    return out


def _money_str(value):
    return f"{value:.2f}" if value is not None else ""


@bp.route("/fees", methods=["GET", "POST"])
@perm_required(*MANAGERS)
def fees():
    building = g.building
    units = sorted(building.units, key=lambda u: _natural(u.label))
    bills = _bills(building)
    generator = bills["generator"]
    prices = generator.tier_prices() if generator and generator.active else {}
    sizes = sorted({u.amperes for u in units if u.amperes > 0} | set(prices))
    active = [f for f in FeeTemplate.query.filter_by(building_id=building.id, active=True)]
    due_day = active[0].due_day if active else 10

    # What the form shows: the saved values, or what was just typed if it had a mistake.
    values = {"due_day": str(due_day), "lived": {str(u.id) for u in units if u.occupied is not False}}
    for amps in sizes:
        values[f"gen_{amps}"] = _money_str(prices.get(amps))
    for cat in CORE_BILLS + OPTIONAL_BILLS:
        fee = bills["named"].get(cat)
        values[f"bill_{cat}"] = _money_str(fee.amount_usd) if fee and fee.active else ""
    for fee in bills["others"]:
        values[f"other_{fee.id}"] = _money_str(fee.amount_usd) if fee.active else ""
        values[f"other_name_{fee.id}"] = fee.name
    errors = {}

    if request.method == "POST":
        form = request.form
        values = {k: form.get(k, "").strip() for k in values if k != "lived"}
        values["lived"] = set(form.getlist("lived"))
        for k in ("new_amp", "new_amp_price", "new_other_name", "new_other_amount"):
            values[k] = form.get(k, "").strip()
        remove = form.get("remove", "")

        def amount(key):
            if not values.get(key):
                return None
            value, error = clean_money(values[key], 100_000)
            if error:
                errors[key] = error
            return None if error else value

        due, error = clean_int(values["due_day"], 1, 28, required=True)
        if error:
            errors["due_day"] = error
        new_prices = {amps: amount(f"gen_{amps}") for amps in sizes}
        if values["new_amp"] or values["new_amp_price"]:
            amps, error = clean_int(values["new_amp"], 1, 100, required=True)
            price = amount("new_amp_price")
            if error:
                errors["new_amp"] = error
            elif price is None and "new_amp_price" not in errors:
                errors["new_amp_price"] = "validation.money"
            else:
                new_prices[amps] = price
        named = {cat: (None if remove == cat else amount(f"bill_{cat}")) for cat in CORE_BILLS + OPTIONAL_BILLS}
        others = {}
        for fee in bills["others"]:
            name, error = clean_text(values.get(f"other_name_{fee.id}") or fee.name, 80)
            if error:
                errors[f"other_name_{fee.id}"] = error
            others[fee] = (name, None if remove == f"other_{fee.id}" else amount(f"other_{fee.id}"))
        new_other = None
        if values["new_other_name"] or values["new_other_amount"]:
            name, error = clean_text(values["new_other_name"], 80)
            if error:
                errors["new_other_name"] = error
            price = amount("new_other_amount")
            if price is None and "new_other_amount" not in errors:
                errors["new_other_amount"] = "validation.money"
            new_other = (name, price)

        if not errors:
            for unit in units:
                unit.occupied = str(unit.id) in values["lived"]
            # Generator: one price per subscription size.
            new_prices = {a: p for a, p in new_prices.items() if p is not None}
            if new_prices and generator is None:
                generator = FeeTemplate(building_id=building.id, name=t("bills.cat.generator"), category="generator",
                                        split="tier", amount_usd=0, due_day=due)
                db.session.add(generator)
            if generator is not None:
                for tier in list(generator.tiers):
                    if tier.amperes not in new_prices:
                        generator.tiers.remove(tier)
                    else:
                        tier.amount_usd = new_prices.pop(tier.amperes)
                for amps, price in new_prices.items():
                    generator.tiers.append(FeeTier(amperes=amps, amount_usd=price))
                generator.active = bool(generator.tiers)
                generator.due_day = due
            # Bills split equally between the apartments that are lived in.
            for cat, price in named.items():
                fee = bills["named"].get(cat)
                if price is not None and fee is None:
                    db.session.add(FeeTemplate(building_id=building.id, name=t(f"bills.cat.{cat}"), category=cat,
                                               split="equal", amount_usd=price, due_day=due))
                elif fee is not None:
                    fee.active = price is not None
                    fee.amount_usd = price if price is not None else fee.amount_usd
                    fee.due_day = due
            for fee, (name, price) in others.items():
                fee.name, fee.active, fee.due_day = name, price is not None, due
                fee.amount_usd = price if price is not None else fee.amount_usd
            if new_other:
                db.session.add(FeeTemplate(building_id=building.id, name=new_other[0], category="other",
                                           split="equal", amount_usd=new_other[1], due_day=due))
            db.session.commit()
            flash(t("bills.saved"), "success")
            return redirect(url_for("finance.fees"))

    # What each apartment pays with the bills as they are saved now (the page updates it live while typing).
    table = {u.id: {} for u in units}
    shown = ([generator] if generator and generator.active else []) \
        + [bills["named"][c] for c in CORE_BILLS + OPTIONAL_BILLS if c in bills["named"] and bills["named"][c].active] \
        + [f for f in bills["others"] if f.active] + [f for f in bills["older"] if f.active]
    for fee in shown:
        for unit_id, share in split_amounts(fee, units).items():
            table[unit_id][fee.id] = share
    page_data = {
        "units": [{"id": u.id, "label": u.label, "amps": u.amperes} for u in units],
        "older": [{"id": f.id, "name": f.name, "split": f.split, "amount": str(f.amount_usd)}
                  for f in bills["older"] if f.active],
        "text": {k: t("bills." + k) for k in ("empty", "total", "apartment", "split_one", "split_many", "no_one",
                                               "cat.generator", "other")},
    }
    return render_template("finance/fees.html", units=units, sizes=sizes, bills=bills, values=values,
                           errors=errors, core=CORE_BILLS, optional=OPTIONAL_BILLS, shown=shown, table=table,
                           page_data=page_data), (400 if errors else 200)


@bp.post("/fees/<int:fee_id>/toggle")
@perm_required(*MANAGERS)
def toggle_fee(fee_id):
    """Pause or resume a fee set up the old way (fixed per unit, per ampere)."""
    fee = db.session.get(FeeTemplate, fee_id)
    if fee is None or fee.building_id != g.building.id:
        abort(404)
    fee.active = not fee.active
    db.session.commit()
    return redirect(url_for("finance.fees"))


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
