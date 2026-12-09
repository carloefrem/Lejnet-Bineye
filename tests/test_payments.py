"""Payments in USD and LBP, receipts, proof uploads and balances."""
import io
from decimal import Decimal

from bineye.models import Payment
from bineye.validators import clean_rate
from conftest import add_fee, add_member, building_with_units, login, logout, register

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 100


def pay(client, unit_id, amount="20", currency="USD", method="cash_usd", rate="", paid_on="2026-12-01", **extra):
    data = {"unit_id": str(unit_id), "amount": amount, "currency": currency, "method": method,
            "rate_lbp": rate, "paid_on": paid_on, "reference": "", "note": ""}
    data.update(extra)
    return client.post("/payments", data=data, content_type="multipart/form-data")


def setup_billed(client):
    units = building_with_units(client)
    add_fee(client)                                   # generator 5A = $20, 10A = $40 -> 1A owes 20, 1B owes 40
    client.post("/charges/generate", data={"period": "2026-12"})
    return units


def test_rate_validator():
    assert clean_rate("89,500") == (Decimal("89500"), None)
    assert clean_rate("5")[1] == "validation.rate"


def test_usd_payment_and_receipt(client):
    units = setup_billed(client)
    response = pay(client, units["1A"].id)
    assert response.status_code == 302
    payment = Payment.query.one()
    assert payment.receipt_no == 1 and payment.amount_usd == Decimal("20.00")
    page = client.get(f"/payments/{payment.id}/receipt").get_data(as_text=True)
    assert "Receipt #1" in page and "Nothing owed" in page


def test_lbp_payment_keeps_the_rate(client):
    units = setup_billed(client)
    pay(client, units["1B"].id, amount="1,790,000", currency="LBP", method="cash_lbp", rate="89500")
    payment = Payment.query.one()
    assert payment.rate_lbp == Decimal("89500")
    assert payment.amount_usd == Decimal("20.00")
    assert pay(client, units["1B"].id, currency="LBP", method="cash_lbp").status_code == 400   # rate missing


def test_bad_payments_are_refused(client):
    units = setup_billed(client)
    assert pay(client, units["1A"].id, method="cash_lbp").status_code == 400          # LBP method, USD currency
    assert pay(client, units["1A"].id, paid_on="2999-01-01").status_code == 400
    assert pay(client, 99999).status_code == 400
    assert pay(client, units["1A"].id, proof=(io.BytesIO(b"MZ fake exe"), "x.png")).status_code == 400
    assert Payment.query.count() == 0


def test_proof_upload_is_served_back(client):
    units = setup_billed(client)
    pay(client, units["1A"].id, proof=(io.BytesIO(PNG), "proof.png"))
    payment = Payment.query.one()
    response = client.get(f"/payments/{payment.id}/proof")
    assert response.mimetype == "image/png" and response.data == PNG


def test_resident_sees_only_own_balance(client):
    units = setup_billed(client)
    pay(client, units["1B"].id, amount="15")
    logout(client)
    register(client, name="Karim Saad", phone="71111222")
    logout(client)
    login(client)
    add_member(client, "71111222", "owner", units["1B"].id)
    logout(client)
    login(client, "71111222")
    page = client.get("/balance").get_data(as_text=True)
    assert "1B" in page and "25.00" in page              # 40 charged - 15 paid
    assert "Unit 1A" not in page
    assert pay(client, units["1B"].id).status_code == 403      # residents can't record payments
    first_payment = Payment.query.one()
    assert client.get(f"/payments/{first_payment.id}/receipt").status_code == 200


def test_receipt_of_another_unit_is_forbidden(client):
    units = setup_billed(client)
    pay(client, units["1A"].id)
    payment = Payment.query.one()
    logout(client)
    register(client, name="Karim Saad", phone="71111222")
    logout(client)
    login(client)
    add_member(client, "71111222", "tenant", units["1B"].id)
    logout(client)
    login(client, "71111222")
    assert client.get(f"/payments/{payment.id}/receipt").status_code == 403
