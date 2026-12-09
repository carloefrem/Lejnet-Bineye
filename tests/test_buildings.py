"""Buildings, units, members, roles and the building switcher."""
from bineye.models import Building, Membership, Unit
from conftest import add_member, add_unit, create_building, login, logout, register


def setup_admin(client):
    register(client)                       # Rita, 03123456
    create_building(client)
    return Building.query.one()


def test_creator_becomes_admin(client):
    building = setup_admin(client)
    membership = Membership.query.one()
    assert membership.role == "admin" and membership.building_id == building.id
    assert "Bineyet Al Arz" in client.get("/building").get_data(as_text=True)


def test_building_pages_need_login(client):
    response = client.get("/building")
    assert response.status_code == 302 and "/login" in response.headers["Location"]


def test_admin_adds_units_with_validation(client):
    setup_admin(client)
    add_unit(client, "1A")
    add_unit(client, "1A")                 # duplicate, refused
    add_unit(client, "<b>", amperes="7")   # bad label and ampere tier, refused
    assert Unit.query.count() == 1
    assert Unit.query.one().amperes == 5


def test_add_member_and_roles(client):
    setup_admin(client)
    add_unit(client, "2B")
    unit = Unit.query.one()
    logout(client)
    register(client, name="Karim Saad", phone="71111222")
    logout(client)
    login(client)
    add_member(client, "71 111 222", "owner")                 # no unit: refused
    assert Membership.query.count() == 1
    add_member(client, "71 111 222", "owner", unit.id)
    add_member(client, "+96171111222", "treasurer")
    roles = sorted(m.role for m in Membership.query.filter(Membership.role != "admin"))
    assert roles == ["owner", "treasurer"]


def test_regular_owner_cannot_manage(client):
    setup_admin(client)
    add_unit(client, "2B")
    unit = Unit.query.one()
    logout(client)
    register(client, name="Karim Saad", phone="71111222")
    logout(client)
    login(client)
    add_member(client, "71111222", "owner", unit.id)
    logout(client)
    login(client, "71111222")
    assert add_unit(client, "9Z").status_code == 403
    page = client.get("/building").get_data(as_text=True)
    assert "Members" not in page                              # owners don't see the member list


def test_owner_controls_tenant_books(client):
    setup_admin(client)
    add_unit(client, "2B")
    unit = Unit.query.one()
    add_member(client, "03123456", "owner", unit.id)          # Rita owns 2B too
    client.post(f"/building/units/{unit.id}/tenant-books", data={"allow": "1"})
    assert Unit.query.one().tenant_can_view_books is True
    assert "tenant-books" not in client.get("/building").get_data(as_text=True)   # no "Change" on the unit cards


def test_switcher_only_to_own_buildings(client):
    setup_admin(client)
    create_building(client, "Second Building")
    first, second = Building.query.order_by(Building.id).all()
    client.post(f"/buildings/{first.id}/switch")
    assert first.name in client.get("/building").get_data(as_text=True)
    logout(client)
    register(client, name="Stranger Person", phone="76000000")
    assert client.post(f"/buildings/{first.id}/switch").status_code == 403


def test_last_admin_cannot_be_removed(client):
    setup_admin(client)
    membership = Membership.query.one()
    client.post(f"/building/members/{membership.id}/remove")
    assert Membership.query.count() == 1
