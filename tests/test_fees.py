"""Fee templates, splitting, monthly generation and one-off charges."""
from decimal import Decimal

from bineye.finance.billing import split_amounts
from bineye.models import Charge, FeeTemplate
from bineye.models.building import Unit
from bineye.validators import clean_money, clean_period
from conftest import add_fee, building_with_units


def test_money_and_period_validators():
    assert clean_money("1,250.50") == (Decimal("1250.50"), None)
    assert clean_money("0")[1] == "validation.money"
    assert clean_money("-5")[1] == "validation.money"
    assert clean_money("1.234")[1] == "validation.money"
    assert clean_period("2026-12") == ("2026-12", None)
    assert clean_period("2026-13")[1] == "validation.period"


def test_equal_split_adds_up_to_the_total():
    units = [Unit(id=i, amperes=0) for i in (1, 2, 3)]
    shares = split_amounts(FeeTemplate(split="equal", amount_usd=Decimal("100")), units)
    assert sum(shares.values()) == Decimal("100.00")
    assert sorted(shares.values()) == [Decimal("33.33"), Decimal("33.33"), Decimal("33.34")]


def test_ampere_split_skips_units_without_generator():
    units = [Unit(id=1, amperes=5), Unit(id=2, amperes=10), Unit(id=3, amperes=0)]
    shares = split_amounts(FeeTemplate(split="ampere", amount_usd=Decimal("4")), units)
    assert shares == {1: Decimal("20.00"), 2: Decimal("40.00")}


def test_generate_month_is_safe_to_run_twice(client):
    building_with_units(client)
    add_fee(client)                                      # moteur $4 per ampere
    add_fee(client, name="Natour", split="fixed", amount="15", category="concierge")
    client.post("/charges/generate", data={"period": "2026-12"})
    client.post("/charges/generate", data={"period": "2026-12"})
    # 2 units with a generator + 3 units for the concierge
    assert Charge.query.count() == 5
    assert sum(c.amount_usd for c in Charge.query) == Decimal("105.00")
    assert Charge.query.first().due_date.isoformat() == "2026-12-10"


def test_paused_fee_is_not_charged(client):
    building_with_units(client)
    add_fee(client)
    client.post(f"/fees/{FeeTemplate.query.one().id}/toggle")
    client.post("/charges/generate", data={"period": "2026-12"})
    assert Charge.query.count() == 0


def test_invalid_fee_is_refused(client):
    building_with_units(client)
    response = add_fee(client, split="by-size", amount="abc")
    assert response.status_code == 400
    assert FeeTemplate.query.count() == 0


def test_preview_returns_json(client):
    building_with_units(client)
    data = client.get("/fees/preview?split=equal&amount=90").get_json()
    assert data["total"] == "90.00"
    assert [r["amount"] for r in data["rows"]] == ["30.00", "30.00", "30.00"]
    assert client.get("/fees/preview?split=equal&amount=x").status_code == 400


def test_opening_balance_for_all_units(client):
    building_with_units(client)
    client.post("/charges/one-off", data={"unit_id": "all", "kind": "opening",
                                         "description": "Arrears 2024", "amount_usd": "50",
                                         "due_date": "2026-12-01"})
    assert Charge.query.filter_by(kind="opening").count() == 3
    page = client.get("/charges?period=2026-12").get_data(as_text=True)
    assert "Arrears 2024" in page


def test_cli_generates_for_every_building(app, client):
    building_with_units(client)
    add_fee(client, split="fixed", amount="10", category="water", name="Water")
    result = app.test_cli_runner().invoke(args=["finance", "generate-charges", "--period", "2027-01"])
    assert "3 charges" in result.output
