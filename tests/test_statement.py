"""Building statement: totals, per-unit detail for the committee, and who may see what."""
from bineye.extensions import db
from bineye.models import Unit
from conftest import add_fee, add_member, building_with_units, login, logout, register
from test_payments import pay


def setup(client):
    units = building_with_units(client)
    add_fee(client)                                    # 1A owes 20, 1B owes 40
    client.post("/charges/generate", data={"period": "2026-12"})
    pay(client, units["1A"].id, amount="20", paid_on="2026-12-03")
    pay(client, units["1B"].id, amount="1,790,000", currency="LBP", method="cash_lbp",
        rate="89500", paid_on="2026-12-05")           # $20
    return units


def resident(client, units, role="owner", unit="1B"):
    logout(client)
    register(client, name="Karim Saad", phone="71111222")
    logout(client)
    login(client)
    add_member(client, "71111222", role, units[unit].id)
    logout(client)
    login(client, "71111222")


def test_committee_gets_totals_and_units(client):
    setup(client)
    data = client.get("/api/statement?period=2026-12").get_json()
    assert data["charged"] == "60.00" and data["collected"] == "40.00"
    assert data["outstanding"] == "20.00" and data["collection_rate"] == 67
    assert data["units_behind"] == 1
    assert {r["unit"]: r["balance"] for r in data["units"]}["1B"] == "20.00"
    methods = {m["method"]: m["usd"] for m in data["by_method"]}
    assert methods["cash_lbp"] == "20.00"


def test_owner_sees_totals_but_not_units(client):
    units = setup(client)
    resident(client, units, "owner")
    data = client.get("/api/statement?period=2026-12").get_json()
    assert "units" not in data and data["charged"] == "60.00"
    assert client.get("/statement.csv?period=2026-12").status_code == 403


def test_tenant_needs_owner_permission(client):
    units = setup(client)
    resident(client, units, "tenant")
    assert client.get("/statement").status_code == 403
    Unit.query.filter_by(label="1B").one().tenant_can_view_books = True
    db.session.commit()
    assert client.get("/api/statement?period=2026-12").status_code == 200


def test_csv_export_and_bad_period(client):
    setup(client)
    response = client.get("/statement.csv?period=2026-12")
    assert response.mimetype == "text/csv"
    assert "TOTAL,60.00,40.00,20.00" in response.get_data(as_text=True)
    assert client.get("/api/statement?period=december").status_code == 400
