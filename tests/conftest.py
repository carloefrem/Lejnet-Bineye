"""Shared test fixtures: a fresh in-memory database for every test."""
import pytest

from bineye import create_app
from bineye.extensions import db
from config import TestConfig


@pytest.fixture
def app():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


def register(client, name="Rita Haddad", phone="03123456", password="secret123", email=""):
    return client.post("/register", data={
        "name": name, "phone": phone, "email": email,
        "password": password, "confirm": password,
    })


def login(client, identifier="03123456", password="secret123"):
    return client.post("/login", data={"identifier": identifier, "password": password})


def logout(client):
    return client.post("/logout")


def create_building(client, name="Bineyet Al Arz"):
    return client.post("/buildings/new", data={"name": name, "address": "Achrafieh, Beirut"})


def add_unit(client, label="1A", floor="1", kind="apartment", amperes="5"):
    return client.post("/building/units", data={"label": label, "floor": floor, "kind": kind, "amperes": amperes})


def add_member(client, identifier, role, unit_id=""):
    return client.post("/building/members", data={"identifier": identifier, "role": role, "unit_id": unit_id})


def building_with_units(client, units=(("1A", "5"), ("1B", "10"), ("2A", "0"))):
    """Rita registers, creates a building and adds units. Returns the units by label."""
    from bineye.models import Unit
    register(client)
    create_building(client)
    for label, amperes in units:
        add_unit(client, label, amperes=amperes)
    return {u.label: u for u in Unit.query.all()}


def save_bills(client, lived=None, **fields):
    """Save the bills page. The page always sends which units are lived in: all of them unless `lived` says."""
    from bineye.models import Unit
    ids = lived if lived is not None else [u.id for u in Unit.query.all()]
    return client.post("/fees", data={"due_day": "10", "lived": [str(i) for i in ids], **fields})


def add_fee(client):
    """Generator: a 5A subscription costs $20 a month, 10A costs $40."""
    return save_bills(client, gen_5="20", gen_10="40")
