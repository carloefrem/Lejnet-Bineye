"""Announcements: committee posts, everyone reads, pinned first, HTML escaped."""
from bineye.models import Announcement
from conftest import add_member, building_with_units, login, logout, register


def post(client, title="Water cut", body="No water on Friday\\nfrom 9 to 12.", pinned=""):
    return client.post("/announcements", data={"title": title, "body": body, "pinned": pinned})


def test_admin_posts_and_home_shows_it(client):
    building_with_units(client)
    assert post(client).status_code == 302
    assert "Water cut" in client.get("/").get_data(as_text=True)


def test_pinned_comes_first(client):
    building_with_units(client)
    post(client, title="Old pinned", pinned="1")
    post(client, title="Newer")
    titles = [a.title for a in Announcement.latest(Announcement.query.first().building_id)]
    assert titles == ["Old pinned", "Newer"]


def test_html_is_escaped(client):
    building_with_units(client)
    post(client, title="Hello", body="<script>alert(1)</script>")
    page = client.get("/announcements").get_data(as_text=True)
    assert "<script>alert(1)</script>" not in page and "&lt;script&gt;" in page


def test_empty_message_is_refused(client):
    building_with_units(client)
    assert post(client, body="   ").status_code == 400
    assert Announcement.query.count() == 0


def test_owner_reads_but_cannot_post(client):
    units = building_with_units(client)
    post(client)
    logout(client)
    register(client, name="Karim Saad", phone="71111222")
    logout(client)
    login(client)
    add_member(client, "71111222", "owner", units["1A"].id)
    logout(client)
    login(client, "71111222")
    assert "Water cut" in client.get("/announcements").get_data(as_text=True)
    assert post(client, title="Spam").status_code == 403
    item = Announcement.query.one()
    assert client.post(f"/announcements/{item.id}/delete").status_code == 403
