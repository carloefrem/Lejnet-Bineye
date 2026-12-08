"""Accounts: register, log in, log out, validation and CSRF."""
from bineye.models import User
from bineye.validators import check_password, clean_email, clean_name, clean_phone
from conftest import login, logout, register


def test_phone_is_normalised():
    assert clean_phone("03 123 456") == ("+9613123456", None)
    assert clean_phone("+961 71-123-456") == ("+96171123456", None)
    assert clean_phone("00961 81123456") == ("+96181123456", None)
    assert clean_phone("12")[1] == "validation.phone"
    assert clean_phone("<script>")[1] == "validation.phone"


def test_other_validators():
    assert clean_name("  Rita   Haddad ") == ("Rita Haddad", None)
    assert clean_name("ريتا حداد")[1] is None
    assert clean_name("R2D2")[1] == "validation.name"
    assert clean_email("")[1] is None
    assert clean_email("not-an-email")[1] == "validation.email"
    assert check_password("short1")[1] == "validation.password"
    assert check_password("longenough")[1] == "validation.password"   # no digit
    assert check_password("longenough1")[1] is None


def test_register_creates_user_and_logs_in(client):
    response = register(client)
    assert response.status_code == 302
    user = User.query.one()
    assert user.phone == "+9613123456"
    assert user.password_hash != "secret123"          # stored hashed
    assert "Rita Haddad" in client.get("/").get_data(as_text=True)


def test_register_rejects_bad_input(client):
    response = client.post("/register", data={
        "name": "1", "phone": "abc", "email": "x", "password": "123", "confirm": "456"})
    assert response.status_code == 400
    assert User.query.count() == 0


def test_duplicate_phone_is_refused(client):
    register(client)
    logout(client)
    response = register(client, name="Other Person")
    assert response.status_code == 400
    assert User.query.count() == 1


def test_login_with_phone_or_email(client):
    register(client, email="rita@example.com")
    logout(client)
    assert login(client, "+961 3 123 456").status_code == 302
    logout(client)
    assert login(client, "RITA@example.com").status_code == 302


def test_wrong_password_is_refused(client):
    register(client)
    logout(client)
    response = login(client, password="wrongpass1")
    assert response.status_code == 401
    assert "Rita Haddad" not in response.get_data(as_text=True)


def test_login_does_not_redirect_to_other_sites(client):
    register(client)
    logout(client)
    response = client.post("/login?next=//evil.example", data={"identifier": "03123456", "password": "secret123"})
    location = response.headers["Location"]
    assert "evil" not in location and location.startswith("/") and not location.startswith("//")


def test_post_without_csrf_token_is_refused(app):
    app.config["CSRF_ENABLED"] = True
    client = app.test_client()
    assert register(client).status_code == 400
    assert User.query.count() == 0
