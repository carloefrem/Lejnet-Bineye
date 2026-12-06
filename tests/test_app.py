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


def test_home_page_shows_three_cards(client):
    response = client.get("/")
    assert response.get_data(as_text=True).count('class="card"') == 3


def test_health_reports_database(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.get_json() == {"app": "ok", "database": "ok"}
