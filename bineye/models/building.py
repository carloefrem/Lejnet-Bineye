"""Buildings, their units, their roles, and who belongs to them with which role."""
import secrets
import unicodedata
from datetime import datetime, timedelta, timezone

from ..extensions import db

UNIT_KINDS = ["apartment", "shop"]

# What a role can be allowed to do. Each building makes its own roles from this fixed list.
#   people  add neighbours, approve join requests, move people, remove members, the building code, apartments
#   roles   make roles and give them out
#   fees    set fees, record payments, generator amperes
#   books   see the residents, every apartment's balance and charges, the per-apartment statement
#   post    write announcements
#   bills   see their own apartment's bills (household roles)
PERMS = ["people", "roles", "fees", "books", "post", "bills"]

# Ready-made roles. The first five are what every building had before custom roles,
# so the migration (and every new building) starts with them.
SUGGESTED_ROLES = [
    {"key": "admin", "name": "Admin", "name_ar": "مسؤول", "apt": False, "perms": PERMS[:5], "locked": True},
    {"key": "owner", "name": "Owner", "name_ar": "مالك", "apt": True, "perms": ["bills"]},
    {"key": "tenant", "name": "Tenant", "name_ar": "مستأجر", "apt": True, "perms": ["bills"]},
    {"key": "treasurer", "name": "Treasurer", "name_ar": "أمين الصندوق", "apt": False, "perms": ["fees", "books", "post"]},
    {"key": "committee", "name": "Committee", "name_ar": "لجنة البناية", "apt": False, "perms": ["books", "post"]},
    {"key": "natour", "name": "Natour (concierge)", "name_ar": "ناطور", "apt": False, "perms": ["post"]},
    {"key": "family", "name": "Family member", "name_ar": "فرد من العائلة", "apt": True, "perms": ["bills"]},
    {"key": "manager", "name": "Building manager", "name_ar": "مدير البناية", "apt": False,
     "perms": ["people", "fees", "books", "post"]},
]
DEFAULT_ROLE_KEYS = ["admin", "owner", "tenant", "treasurer", "committee"]
CODE_LETTERS = "ABCDEFGHJKLMNPRSTUVWXYZ"
KEEP_DELETED_DAYS = 30


def now():
    return datetime.now(timezone.utc)


def aware(value):
    """SQLite gives back naive datetimes: treat them as UTC."""
    if value is not None and value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


class Building(db.Model):
    __tablename__ = "buildings"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    address = db.Column(db.String(200), nullable=True)
    created_at = db.Column(db.DateTime, default=now, nullable=False)
    # The code neighbours type on /join (for the lobby notice board), e.g. "HDD-482".
    code = db.Column(db.String(7), unique=True, nullable=True)
    join_by_code = db.Column(db.Boolean, nullable=False, default=True)
    # Deleted buildings are kept KEEP_DELETED_DAYS days so an admin can restore them.
    deleted_at = db.Column(db.DateTime, nullable=True)

    units = db.relationship("Unit", back_populates="building", order_by="Unit.label",
                            cascade="all, delete-orphan")
    memberships = db.relationship("Membership", back_populates="building", cascade="all, delete-orphan")
    roles = db.relationship("Role", back_populates="building", order_by="Role.id",
                            cascade="all, delete-orphan")

    @property
    def restorable_until(self):
        return aware(self.deleted_at) + timedelta(days=KEEP_DELETED_DAYS) if self.deleted_at else None

    @property
    def days_left(self):
        """Days left to restore a deleted building."""
        until = self.restorable_until
        return max(0, (until - now()).days) if until else None

    def role(self, key):
        return next((r for r in self.roles if r.key == key), None)

    def admins(self):
        return [m for m in self.memberships if m.role == "admin"]


def new_code(name):
    """Three letters from the name (its consonants first) and three digits, e.g. Haddad -> HDD-482."""
    letters = unicodedata.normalize("NFKD", name or "").encode("ascii", "ignore").decode().upper()
    letters = "".join(c for c in letters if c.isalpha())
    consonants = "".join(c for c in letters if c not in "AEIOUY")
    start = ((consonants if len(consonants) >= 3 else letters) + "BCM")[:3]
    for attempt in range(40):
        if attempt >= 20:       # the name's letters are taken: random letters instead
            start = "".join(secrets.choice(CODE_LETTERS) for _ in range(3))
        code = f"{start}-{secrets.randbelow(900) + 100}"
        if not Building.query.filter_by(code=code).first():
            return code
    raise RuntimeError("no free building code")


class Role(db.Model):
    """A role in one building. `key` is what memberships store; Admin is locked and always there."""
    __tablename__ = "roles"
    __table_args__ = (db.UniqueConstraint("building_id", "key", name="uq_role_key"),)

    id = db.Column(db.Integer, primary_key=True)
    building_id = db.Column(db.Integer, db.ForeignKey("buildings.id"), nullable=False, index=True)
    key = db.Column(db.String(40), nullable=False)
    name = db.Column(db.String(40), nullable=False)
    name_ar = db.Column(db.String(40), nullable=True)
    lives_in_unit = db.Column(db.Boolean, nullable=False, default=False)
    perms_text = db.Column("permissions", db.String(200), nullable=False, default="")
    locked = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, default=now, nullable=False)

    building = db.relationship("Building", back_populates="roles")

    @property
    def perms(self):
        if self.locked:
            return set(PERMS) - {"bills"}
        return {p for p in (self.perms_text or "").split(",") if p in PERMS}

    @perms.setter
    def perms(self, values):
        self.perms_text = ",".join(p for p in PERMS if p in set(values))

    def label(self, lang="en"):
        return (self.name_ar if lang == "ar" and self.name_ar else self.name)

    @classmethod
    def from_suggestion(cls, building, key):
        s = next(r for r in SUGGESTED_ROLES if r["key"] == key)
        role = cls(building=building, key=s["key"], name=s["name"], name_ar=s["name_ar"],
                   lives_in_unit=s["apt"], locked=s.get("locked", False))
        role.perms = s["perms"]
        return role


def add_default_roles(building, keys=None):
    keys = list(keys or DEFAULT_ROLE_KEYS)
    if "admin" not in keys:
        keys.insert(0, "admin")
    for key in keys:
        if building.role(key) is None:
            building.roles.append(Role.from_suggestion(building, key))


class Unit(db.Model):
    __tablename__ = "units"
    __table_args__ = (db.UniqueConstraint("building_id", "label", name="uq_unit_label"),)

    id = db.Column(db.Integer, primary_key=True)
    building_id = db.Column(db.Integer, db.ForeignKey("buildings.id"), nullable=False, index=True)
    label = db.Column(db.String(20), nullable=False)          # e.g. "3B" or "Shop 1"
    floor = db.Column(db.Integer, nullable=True)
    kind = db.Column(db.String(20), nullable=False, default="apartment")
    amperes = db.Column(db.Integer, nullable=False, default=0)   # generator subscription (5A, 10A, ...)
    # Set by the unit's owner: may the tenant see the building's books?
    tenant_can_view_books = db.Column(db.Boolean, nullable=False, default=False)
    # Is someone living there? Empty units are left out when the monthly bills are split.
    occupied = db.Column(db.Boolean, nullable=False, default=True, server_default=db.true())

    building = db.relationship("Building", back_populates="units")
    memberships = db.relationship("Membership", back_populates="unit")


class Membership(db.Model):
    """One role of one person in one building. `role` is a Role.key of that building."""
    __tablename__ = "memberships"
    __table_args__ = (db.UniqueConstraint("user_id", "building_id", "unit_id", "role", name="uq_membership"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    building_id = db.Column(db.Integer, db.ForeignKey("buildings.id"), nullable=False, index=True)
    unit_id = db.Column(db.Integer, db.ForeignKey("units.id"), nullable=True)
    role = db.Column(db.String(40), nullable=False)

    user = db.relationship("User")
    building = db.relationship("Building", back_populates="memberships")
    unit = db.relationship("Unit", back_populates="memberships")
