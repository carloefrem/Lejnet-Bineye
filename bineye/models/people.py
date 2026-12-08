"""Getting people into a building: invites (sent by the committee), join requests (from the
building code), one-time notices, and the codes that confirm a phone number."""
import hashlib
import json
import secrets
from datetime import timedelta

from ..extensions import db
from .building import aware, now

INVITE_DAYS = 7
CODE_MINUTES = 10
CODE_TRIES = 5


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


class Invite(db.Model):
    """A place in a building waiting for one phone number. The link works once, for INVITE_DAYS days."""
    __tablename__ = "invites"

    id = db.Column(db.Integer, primary_key=True)
    building_id = db.Column(db.Integer, db.ForeignKey("buildings.id"), nullable=False, index=True)
    phone = db.Column(db.String(20), nullable=False, index=True)      # +961XXXXXXXX
    name = db.Column(db.String(80), nullable=True)
    unit_id = db.Column(db.Integer, db.ForeignKey("units.id"), nullable=True)
    role = db.Column(db.String(40), nullable=False)
    token_hash = db.Column(db.String(64), unique=True, nullable=False)
    created_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    created_at = db.Column(db.DateTime, default=now, nullable=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    used_at = db.Column(db.DateTime, nullable=True)
    used_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    cancelled_at = db.Column(db.DateTime, nullable=True)

    building = db.relationship("Building")
    unit = db.relationship("Unit")
    created_by = db.relationship("User", foreign_keys=[created_by_id])

    def new_token(self):
        """A fresh link (also used to resend): the old link stops working."""
        token = secrets.token_urlsafe(18)
        self.token_hash = token_hash(token)
        self.expires_at = now() + timedelta(days=INVITE_DAYS)
        return token

    @property
    def open(self):
        return self.used_at is None and self.cancelled_at is None and aware(self.expires_at) > now()

    @classmethod
    def by_token(cls, token):
        return cls.query.filter_by(token_hash=token_hash(token or "")).first()

    @classmethod
    def open_for_phone(cls, phone, building_id=None):
        q = cls.query.filter(cls.phone == phone, cls.used_at.is_(None), cls.cancelled_at.is_(None),
                             cls.expires_at > now())
        if building_id:
            q = q.filter(cls.building_id == building_id)
        return [i for i in q.order_by(cls.created_at.desc()).all() if i.building.deleted_at is None]


class JoinRequest(db.Model):
    """Someone typed the building code and picked an apartment: the committee lets them in or declines."""
    __tablename__ = "join_requests"

    id = db.Column(db.Integer, primary_key=True)
    building_id = db.Column(db.Integer, db.ForeignKey("buildings.id"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    unit_id = db.Column(db.Integer, db.ForeignKey("units.id"), nullable=True)
    unit_label = db.Column(db.String(20), nullable=True)      # typed, when the building has no apartments listed
    role = db.Column(db.String(40), nullable=False)
    status = db.Column(db.String(10), nullable=False, default="pending")   # pending / approved / declined / cancelled
    decided_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    decided_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=now, nullable=False)

    building = db.relationship("Building")
    user = db.relationship("User", foreign_keys=[user_id])
    unit = db.relationship("Unit")

    @property
    def apt(self):
        return self.unit.label if self.unit else (self.unit_label or "")


class Notice(db.Model):
    """A one-time message shown after login: "You were added to …", "Your apartment was changed to 2B"."""
    __tablename__ = "notices"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    building_id = db.Column(db.Integer, db.ForeignKey("buildings.id"), nullable=True)
    kind = db.Column(db.String(20), nullable=False)          # added / moved / approved / declined
    data = db.Column(db.Text, nullable=False, default="{}")
    created_at = db.Column(db.DateTime, default=now, nullable=False)
    seen_at = db.Column(db.DateTime, nullable=True)

    building = db.relationship("Building")

    @property
    def params(self):
        try:
            return json.loads(self.data or "{}")
        except ValueError:
            return {}

    @classmethod
    def send(cls, user_id, building_id, kind, **params):
        db.session.add(cls(user_id=user_id, building_id=building_id, kind=kind,
                           data=json.dumps(params, ensure_ascii=False)))


class PhoneCode(db.Model):
    """A 6-digit code sent to a phone number. Only its hash is kept."""
    __tablename__ = "phone_codes"

    id = db.Column(db.Integer, primary_key=True)
    phone = db.Column(db.String(20), nullable=False, index=True)
    code_hash = db.Column(db.String(64), nullable=False)
    purpose = db.Column(db.String(10), nullable=False)        # signup / verify
    attempts = db.Column(db.Integer, nullable=False, default=0)
    ip = db.Column(db.String(45), nullable=True)
    created_at = db.Column(db.DateTime, default=now, nullable=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    used_at = db.Column(db.DateTime, nullable=True)
