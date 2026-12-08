"""The rules for getting people into a building, shared by invites, join requests and "Add a neighbour"."""
from ..extensions import db
from ..models import Invite, JoinRequest, Membership, Notice, User
from ..models.building import now


def admins_left(building, without=None):
    """How many admin memberships remain if `without` (a membership) is removed."""
    return len([m for m in building.memberships if m.role == "admin" and m is not without])


def household_role(building, key):
    role = building.role(key)
    return role is not None and role.lives_in_unit


def add_member(user, building, role_key, unit=None):
    """Give `user` this role in `building` (with the unit for household roles). Returns the membership."""
    unit_id = unit.id if (unit is not None and household_role(building, role_key)) else None
    existing = Membership.query.filter_by(user_id=user.id, building_id=building.id,
                                          unit_id=unit_id, role=role_key).first()
    if existing:
        return existing
    membership = Membership(user_id=user.id, building_id=building.id, unit_id=unit_id, role=role_key)
    db.session.add(membership)
    building.memberships.append(membership)
    return membership


def close_invites(building, phone, user):
    """Once someone is in, any invite still waiting for their number is used up: one person, one place."""
    for invite in Invite.open_for_phone(phone, building.id):
        invite.used_at = now()
        invite.used_by_id = user.id


def accept_invite(invite, user):
    """The invited person (signed in, number confirmed) takes their place."""
    add_member(user, invite.building, invite.role, invite.unit)
    invite.used_at = now()
    invite.used_by_id = user.id
    close_invites(invite.building, user.phone, user)
    # A request they also sent by code is no longer needed.
    for req in JoinRequest.query.filter_by(building_id=invite.building_id, user_id=user.id, status="pending"):
        req.status = "cancelled"


def in_building(building, user_id):
    return any(m.user_id == user_id for m in building.memberships)


def find_user(phone):
    return User.query.filter_by(phone=phone).first()


def notify(user_id, building, kind, **params):
    Notice.send(user_id, building.id, kind, building=building.name, **params)
