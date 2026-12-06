"""Buildings, their units, and who belongs to them with which role."""
from datetime import datetime, timezone

from ..extensions import db

# Roles, from most to least power. A person can hold several roles in one
# building (for example owner of unit 3 AND treasurer).
ROLES = ["admin", "treasurer", "committee", "owner", "tenant"]
COMMITTEE_ROLES = {"admin", "treasurer", "committee"}
UNIT_ROLES = {"owner", "tenant"}            # these roles must be linked to a unit
UNIT_KINDS = ["apartment", "shop"]


class Building(db.Model):
    __tablename__ = "buildings"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    address = db.Column(db.String(200), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    units = db.relationship("Unit", back_populates="building", order_by="Unit.label",
                            cascade="all, delete-orphan")
    memberships = db.relationship("Membership", back_populates="building", cascade="all, delete-orphan")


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

    building = db.relationship("Building", back_populates="units")
    memberships = db.relationship("Membership", back_populates="unit")


class Membership(db.Model):
    __tablename__ = "memberships"
    __table_args__ = (db.UniqueConstraint("user_id", "building_id", "unit_id", "role", name="uq_membership"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    building_id = db.Column(db.Integer, db.ForeignKey("buildings.id"), nullable=False, index=True)
    unit_id = db.Column(db.Integer, db.ForeignKey("units.id"), nullable=True)
    role = db.Column(db.String(20), nullable=False)

    user = db.relationship("User")
    building = db.relationship("Building", back_populates="memberships")
    unit = db.relationship("Unit", back_populates="memberships")
