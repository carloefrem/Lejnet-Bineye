"""The building's bills: splitting, the bills page, monthly generation and one-off charges."""
from decimal import Decimal

from bineye.finance.billing import split_amounts
from bineye.models import Charge, FeeTemplate, FeeTier
from bineye.models.building import Unit
from bineye.validators import clean_money, clean_period
from conftest import add_fee, building_with_units, save_bills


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


def test_equal_split_leaves_out_empty_units():
    units = [Unit(id=1, amperes=0), Unit(id=2, amperes=0, occupied=False), Unit(id=3, amperes=0)]
    shares = split_amounts(FeeTemplate(split="equal", amount_usd=Decimal("100")), units)
    assert shares == {1: Decimal("50.00"), 3: Decimal("50.00")}


def test_generator_goes_by_subscription_size():
    fee = FeeTemplate(split="tier", amount_usd=0,
                      tiers=[FeeTier(amperes=5, amount_usd=Decimal("25")), FeeTier(amperes=10, amount_usd=Decimal("45"))])
    units = [Unit(id=1, amperes=5), Unit(id=2, amperes=10), Unit(id=3, amperes=0), Unit(id=4, amperes=5, occupied=False)]
    assert split_amounts(fee, units) == {1: Decimal("25.00"), 2: Decimal("45.00")}


def test_older_ampere_split_still_works():
    units = [Unit(id=1, amperes=5), Unit(id=2, amperes=10), Unit(id=3, amperes=0)]
    shares = split_amounts(FeeTemplate(split="ampere", amount_usd=Decimal("4")), units)
    assert shares == {1: Decimal("20.00"), 2: Decimal("40.00")}


def test_bills_page_shows_the_steps(client):
    building_with_units(client)
    page = client.get("/fees").get_data(as_text=True)
    assert "Who pays" in page and "Your building&#39;s bills" in page and "What each apartment pays" in page
    assert 'name="gen_5"' in page and 'name="gen_10"' in page      # one price per size in the building
    assert 'name="bill_maintenance"' in page and 'name="bill_concierge"' in page


def test_generate_month_is_safe_to_run_twice(client):
    building_with_units(client)
    save_bills(client, gen_5="20", gen_10="40", bill_concierge="45")
    client.post("/charges/generate", data={"period": "2026-12"})
    client.post("/charges/generate", data={"period": "2026-12"})
    # 2 units with a generator + 3 units sharing the natour
    assert Charge.query.count() == 5
    assert sum(c.amount_usd for c in Charge.query) == Decimal("105.00")
    assert Charge.query.first().due_date.isoformat() == "2026-12-10"
    assert {c.description for c in Charge.query} == {"Generator", "Natour"}


def test_empty_apartment_does_not_pay(client):
    units = building_with_units(client)
    save_bills(client, lived=[units["1A"].id, units["1B"].id], bill_maintenance="100", gen_5="20", gen_10="40")
    assert Unit.query.filter_by(label="2A").one().occupied is False
    client.post("/charges/generate", data={"period": "2026-12"})
    owed = {c.unit.label: c.amount_usd for c in Charge.query.filter_by(description="Maintenance")}
    assert owed == {"1A": Decimal("50.00"), "1B": Decimal("50.00")}


def test_emptied_bill_is_not_charged(client):
    building_with_units(client)
    add_fee(client)
    save_bills(client)                                   # generator prices cleared
    assert FeeTemplate.query.one().active is False
    client.post("/charges/generate", data={"period": "2026-12"})
    assert Charge.query.count() == 0


def test_add_a_size_and_remove_a_bill(client):
    building_with_units(client)
    save_bills(client, gen_5="20", new_amp="15", new_amp_price="60", bill_water="30")
    generator = FeeTemplate.query.filter_by(category="generator").one()
    assert generator.tier_prices() == {5: Decimal("20.00"), 15: Decimal("60.00")}
    save_bills(client, gen_5="20", gen_15="60", bill_water="30", remove="water")
    assert FeeTemplate.query.filter_by(category="water").one().active is False
    page = client.get("/fees").get_data(as_text=True)
    assert 'name="gen_15"' in page                       # the new size stays on the page


def test_bill_with_its_own_name(client):
    building_with_units(client)
    save_bills(client, new_other_name="Insurance", new_other_amount="30")
    fee = FeeTemplate.query.filter_by(category="other").one()
    assert (fee.name, fee.split, fee.amount_usd) == ("Insurance", "equal", Decimal("30.00"))
    client.post("/charges/generate", data={"period": "2026-12"})
    assert [c.amount_usd for c in Charge.query] == [Decimal("10.00")] * 3


def test_invalid_amount_is_refused(client):
    building_with_units(client)
    response = save_bills(client, bill_water="abc")
    assert response.status_code == 400
    assert "Some amounts need a second look" in response.get_data(as_text=True)
    assert FeeTemplate.query.count() == 0
    assert save_bills(client, new_other_name="Insurance").status_code == 400    # a name needs an amount


def test_older_fees_can_be_paused(client, app):
    building_with_units(client)
    from bineye.extensions import db
    from bineye.models import Building
    db.session.add(FeeTemplate(building_id=Building.query.one().id, name="Old natour", category="concierge",
                               split="fixed", amount_usd=Decimal("15")))
    db.session.commit()
    assert "Older fees" in client.get("/fees").get_data(as_text=True)
    client.post(f"/fees/{FeeTemplate.query.one().id}/toggle")
    client.post("/charges/generate", data={"period": "2026-12"})
    assert Charge.query.count() == 0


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
    save_bills(client, bill_water="30")
    result = app.test_cli_runner().invoke(args=["finance", "generate-charges", "--period", "2027-01"])
    assert "3 charges" in result.output
