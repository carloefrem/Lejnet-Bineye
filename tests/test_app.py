"""Basic checks that the app starts and its pages respond.

Run with:  python -m pytest
"""
import pytest

from bineye import create_app
from config import TestConfig


@pytest.fixture
def client():
    app = create_app(TestConfig)
    with app.test_client() as client:
        yield client


def test_home_page_loads(client):
    response = client.get("/")
    assert response.status_code == 200
    assert b"Lejnet Bineye" in response.data


def test_home_page_has_five_rooms(client):
    page = client.get("/").get_data(as_text=True)
    assert page.count('class="room"') == 5
    assert page.count('class="spot"') == 5


def test_switch_to_arabic_sets_rtl(client):
    client.get("/lang/ar")
    response = client.get("/")
    assert 'dir="rtl"' in response.get_data(as_text=True)


def test_unknown_language_is_ignored(client):
    client.get("/lang/xx")
    response = client.get("/")
    assert 'lang="en"' in response.get_data(as_text=True)


def test_missing_page_returns_404(client):
    response = client.get("/does-not-exist")
    assert response.status_code == 404


def test_health_reports_database(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.get_json() == {"app": "ok", "database": "ok"}
