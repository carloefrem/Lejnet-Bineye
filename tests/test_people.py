"""Neighbours & roles, invites, joining by code, phone codes, deleting and restoring a building."""
import re

from bineye.models import Building, Invite, JoinRequest, Membership, Notice, Role, Unit, User
from conftest import add_member, add_unit, create_building, login, logout, register


def setup_admin(client):
    register(client)                       # Rita, 03123456, admin of Bineyet Al Arz
    create_building(client)
    add_unit(client, "1A", floor="1")
    add_unit(client, "2B", floor="2")
    return Building.query.one()


# ---------------------------------------------------------------- every new page renders

def test_pages_render_for_admin(client):
    building = setup_admin(client)
    for url in ("/building", "/building/people", "/buildings", "/buildings/new", "/building/poster", "/join"):
        response = client.get(url)
        assert response.status_code == 200, url
    page = client.get("/building/people").get_data(as_text=True)
    assert building.code in page and "Ringing the bell" in page


def test_new_building_gets_code_and_picked_roles(client):
    register(client)
    client.post("/buildings/new", data={"name": "Haddad Building", "address": "Mar Mikhael", "roles_form": "1",
                                        "roles": ["owner", "natour"], "custom_role": ["Garden keeper"]})
    building = Building.query.one()
    assert re.match(r"^[A-Z]{3}-\d{3}$", building.code)
    keys = {r.key for r in building.roles}
    assert keys == {"admin", "owner", "natour", "garden-keeper"}
    assert "Haddad Building" in client.get("/building").get_data(as_text=True)


# ---------------------------------------------------------------- invites

def test_invite_for_new_number_then_sign_up_with_link(client):
    setup_admin(client)
    unit = Unit.query.filter_by(label="2B").one()
    client.post("/building/members", data={"phone": "70 444 555", "name": "Maya Khoury", "role": "owner",
                                           "unit_id": unit.id})
    invite = Invite.query.one()
    assert invite.phone == "+96170444555" and invite.open
    page = client.get("/building/people").get_data(as_text=True)
    link = re.search(r'http://localhost/invite/[\w-]+', page).group(0)
    logout(client)
    token = link.rsplit("/", 1)[1]
    response = client.get(f"/invite/{token}")
    assert response.status_code == 302 and "/register" in response.headers["Location"]
    register(client, name="Maya Khoury", phone="70444555")
    maya = User.query.filter_by(phone="+96170444555").one()
    membership = Membership.query.filter_by(user_id=maya.id).one()
    assert membership.role == "owner" and membership.unit_id == unit.id
    assert Invite.query.one().used_at is not None
    assert client.get(f"/invite/{token}").status_code == 410            # works once


def test_existing_user_is_added_directly_with_a_notice(client):
    setup_admin(client)
    logout(client)
    register(client, name="Karim Saad", phone="71111222")
    logout(client)
    login(client)
    unit = Unit.query.filter_by(label="1A").one()
    add_member(client, "71111222", "tenant", unit.id)
    karim = User.query.filter_by(phone="+96171111222").one()
    assert Membership.query.filter_by(user_id=karim.id, role="tenant").one().unit_id == unit.id
    assert Notice.query.filter_by(user_id=karim.id, kind="added").count() == 1
    logout(client)
    login(client, "71111222")
    assert "Got it" in client.get("/buildings").get_data(as_text=True)    # the one-time card


def test_cancel_and_resend_invite(client):
    setup_admin(client)
    client.post("/building/members", data={"phone": "03999888", "role": "treasurer"})
    invite = Invite.query.one()
    old_hash = invite.token_hash
    client.post(f"/building/invites/{invite.id}/resend")
    assert Invite.query.one().token_hash != old_hash
    client.post(f"/building/invites/{invite.id}/cancel")
    assert Invite.query.one().cancelled_at is not None


# ---------------------------------------------------------------- joining by code

def test_join_request_then_approve(client):
    building = setup_admin(client)
    code = building.code
    logout(client)
    register(client, name="Sara Haddad", phone="81222444")
    found = client.get(f"/join/lookup?code={code}").get_json()
    assert found["ok"] and found["name"] == "Bineyet Al Arz" and len(found["units"]) == 2
    assert client.get("/join/lookup?code=ZZZ-999").status_code == 404
    unit = Unit.query.filter_by(label="1A").one()
    client.post("/join", data={"code": code, "unit_id": unit.id, "role": "owner"})
    req = JoinRequest.query.one()
    assert req.status == "pending"
    assert "rang" in client.get("/join").get_data(as_text=True).lower()
    logout(client)
    login(client)
    assert "Sara Haddad" in client.get("/building/people").get_data(as_text=True)
    client.post(f"/building/requests/{req.id}/approve", data={"role": "owner", "unit_id": unit.id})
    sara = User.query.filter_by(phone="+96181222444").one()
    assert Membership.query.filter_by(user_id=sara.id, role="owner").one().unit_id == unit.id
    assert JoinRequest.query.one().status == "approved"


def test_declined_request_waits(client):
    building = setup_admin(client)
    logout(client)
    register(client, name="Sara Haddad", phone="81222444")
    unit = Unit.query.first()
    client.post("/join", data={"code": building.code, "unit_id": unit.id, "role": "owner"})
    logout(client)
    login(client)
    client.post(f"/building/requests/{JoinRequest.query.one().id}/decline")
    logout(client)
    login(client, "81222444")
    client.post("/join", data={"code": building.code, "unit_id": unit.id, "role": "owner"})
    assert JoinRequest.query.count() == 1                   # no second request within 24 hours


def test_code_turned_off_finds_nothing(client):
    building = setup_admin(client)
    client.post("/building/code/toggle", data={"on": "0"})
    assert client.get(f"/join/lookup?code={building.code}").status_code == 404


# ---------------------------------------------------------------- roles

def test_roles_create_edit_delete(client):
    setup_admin(client)
    client.post("/building/roles", data={"suggestion": "natour"})
    assert Building.query.one().role("natour") is not None
    client.post("/building/roles/natour", data={"name": "Concierge", "perms": ["post"]})
    role = Building.query.one().role("natour")
    assert role.name == "Concierge" and set(role.perms) == {"post"}
    client.post("/building/roles/admin", data={"name": "Boss"})            # admin is locked
    assert Building.query.one().role("admin").name != "Boss"
    client.post("/building/roles/natour/delete")
    assert Building.query.one().role("natour") is None


def test_role_in_use_cannot_be_deleted(client):
    setup_admin(client)
    client.post("/building/members", data={"phone": "03999888", "role": "treasurer"})
    client.post("/building/roles/treasurer/delete")
    assert Building.query.one().role("treasurer") is not None


def test_last_admin_keeps_admin_role(client):
    setup_admin(client)
    rita = User.query.one()
    unit = Unit.query.first()
    add_member(client, "03123456", "owner", unit.id)
    client.post(f"/building/people/{rita.id}/roles/admin/remove")
    assert Membership.query.filter_by(user_id=rita.id, role="admin").count() == 1


def test_owner_cannot_open_people_page(client):
    setup_admin(client)
    unit = Unit.query.first()
    logout(client)
    register(client, name="Karim Saad", phone="71111222")
    logout(client)
    login(client)
    add_member(client, "71111222", "owner", unit.id)
    logout(client)
    login(client, "71111222")
    assert client.get("/building/people").status_code == 403


# ---------------------------------------------------------------- delete and restore

def test_delete_needs_code_then_restore(client):
    building = setup_admin(client)
    client.post(f"/buildings/{building.id}/delete", data={"code": "XXX-000"})
    assert Building.query.one().deleted_at is None
    client.post(f"/buildings/{building.id}/delete", data={"code": building.code.lower()})
    assert Building.query.one().deleted_at is not None
    page = client.get("/buildings").get_data(as_text=True)
    assert "Recently deleted" in page
    assert client.get("/building").status_code == 302          # no building chosen any more
    client.post(f"/buildings/{building.id}/restore")
    assert Building.query.one().deleted_at is None


def test_edit_building_details(client):
    building = setup_admin(client)
    client.post(f"/buildings/{building.id}/edit", data={"name": "Arz Building", "address": "Achrafieh"})
    assert Building.query.one().name == "Arz Building"


# ---------------------------------------------------------------- phone codes

def test_sign_up_with_phone_code(client, app):
    app.config["PHONE_VERIFICATION"] = True
    response = client.post("/register", data={"name": "Rami Nassar", "phone": "03456789", "email": "",
                                              "password": "secret123", "confirm": "secret123"})
    assert response.status_code == 302 and "/register/verify" in response.headers["Location"]
    assert User.query.count() == 0                               # nothing yet: the number isn't confirmed
    sent = client.post("/phone/send", json={"purpose": "signup", "phone": "03456789"}).get_json()
    assert sent["ok"] is False                                   # a code was sent seconds ago: wait
    page = client.get("/register/verify").get_data(as_text=True)
    code = re.search(r'<b dir="ltr">(\d{6})</b>', page).group(1)  # dev mode shows the code
    assert client.post("/register/verify", data={"code": "000000" if code != "000000" else "111111"}).status_code in (200, 400)
    client.post("/register/verify", data={"code": code})
    user = User.query.one()
    assert user.phone == "+96103456789" or user.phone.endswith("3456789")
    assert user.phone_verified_at is not None


def test_wrong_codes_run_out(client, app):
    app.config["PHONE_VERIFICATION"] = True
    sent = client.post("/phone/send", json={"purpose": "signup", "phone": "76555666"}).get_json()
    assert sent["ok"] and sent["dev_code"]
    wrong = "000000" if sent["dev_code"] != "000000" else "111111"
    for _ in range(5):
        client.post("/phone/check", json={"purpose": "signup", "phone": "76555666", "code": wrong})
    answer = client.post("/phone/check", json={"purpose": "signup", "phone": "76555666", "code": sent["dev_code"]})
    assert answer.status_code == 400                             # five wrong tries: the code is dead


def test_invites_wait_for_a_confirmed_number(client, app):
    setup_admin(client)
    logout(client)
    register(client, name="Karim Saad", phone="71111222")       # made while checks were off
    karim = User.query.filter_by(phone="+96171111222").one()
    karim.phone_verified_at = None
    from bineye.extensions import db
    db.session.commit()
    app.config["PHONE_VERIFICATION"] = True
    logout(client)
    login(client)
    client.post("/building/members", data={"phone": "71111222", "role": "owner",
                                           "unit_id": Unit.query.first().id})
    assert Membership.query.filter_by(user_id=karim.id).count() == 0       # not added directly
    assert Invite.query.filter_by(phone=karim.phone).count() == 1
    logout(client)
    login(client, "71111222")
    page = client.get("/buildings").get_data(as_text=True)
    assert "Confirm your number" in page and "invited to" not in page
