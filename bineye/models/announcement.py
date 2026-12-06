"""Committee news for everyone in a building."""
from datetime import datetime, timezone

from ..extensions import db


class Announcement(db.Model):
    __tablename__ = "announcements"

    id = db.Column(db.Integer, primary_key=True)
    building_id = db.Column(db.Integer, db.ForeignKey("buildings.id"), nullable=False, index=True)
    title = db.Column(db.String(120), nullable=False)
    body = db.Column(db.Text, nullable=False)
    pinned = db.Column(db.Boolean, nullable=False, default=False)
    created_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    created_by = db.relationship("User")

    @classmethod
    def latest(cls, building_id, limit=None):
        query = cls.query.filter_by(building_id=building_id).order_by(cls.pinned.desc(), cls.created_at.desc(), cls.id.desc())
        return query.limit(limit).all() if limit else query.all()
