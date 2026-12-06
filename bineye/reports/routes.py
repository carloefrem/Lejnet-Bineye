"""Building statement: monthly totals for residents, per-unit detail for the committee."""
import csv
import io
from datetime import date

from flask import Blueprint, Response, abort, g, jsonify, render_template, request

from ..buildings.access import building_required, my_units
from ..models.building import COMMITTEE_ROLES
from ..validators import clean_period
from .statement import building_statement

bp = Blueprint("reports", __name__)


def can_see_books():
    """Committee and owners always; a tenant only if the owner of their unit allowed it."""
    if g.roles & (COMMITTEE_ROLES | {"owner"}):
        return True
    return "tenant" in g.roles and any(u.tenant_can_view_books for u in my_units())


def sees_units():
    # Residents never see other units' balances: only the committee does.
    return bool(g.roles & COMMITTEE_ROLES)


def _period():
    period, error = clean_period(request.args.get("period") or date.today().strftime("%Y-%m"))
    if error:
        abort(400)
    return period


@bp.route("/statement")
@building_required
def statement():
    if not can_see_books():
        abort(403)
    return render_template("reports/statement.html", period=_period(), sees_units=sees_units())


@bp.get("/api/statement")
@building_required
def statement_json():
    if not can_see_books():
        abort(403)
    return jsonify(building_statement(g.building.id, _period(), per_unit=sees_units()))


@bp.get("/statement.csv")
@building_required
def statement_csv():
    if not sees_units():
        abort(403)
    period = _period()
    data = building_statement(g.building.id, period, per_unit=True)
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["unit", f"charged_{period}_usd", f"paid_{period}_usd", "balance_usd"])
    for row in data["units"]:
        writer.writerow([row["unit"], row["charged"], row["paid"], row["balance"]])
    writer.writerow(["TOTAL", data["charged"], data["collected"], data["outstanding"]])
    return Response("﻿" + out.getvalue(), mimetype="text/csv",     # BOM so Excel reads Arabic correctly
                    headers={"Content-Disposition": f"attachment; filename=statement-{period}.csv"})
