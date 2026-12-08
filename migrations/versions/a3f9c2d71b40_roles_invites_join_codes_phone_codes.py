"""roles per building, building codes, invites, join requests, notices, phone codes

Every existing building gets the five roles it always had (Admin, Owner, Tenant, Treasurer, Committee)
and a building code, so nothing changes for people who already use it. Existing accounts start with an
unconfirmed number and are asked to confirm it once after logging in.

Revision ID: a3f9c2d71b40
Revises: e6aa6c639124
Create Date: 2026-12-08 10:00:00.000000

"""
import secrets
import unicodedata
from datetime import datetime, timezone

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'a3f9c2d71b40'
down_revision = 'e6aa6c639124'
branch_labels = None
depends_on = None

DEFAULT_ROLES = [
    # key, name, Arabic name, lives in an apartment, permissions, locked
    ("admin", "Admin", "مسؤول", False, "people,roles,fees,books,post", True),
    ("owner", "Owner", "مالك", True, "bills", False),
    ("tenant", "Tenant", "مستأجر", True, "bills", False),
    ("treasurer", "Treasurer", "أمين الصندوق", False, "fees,books,post", False),
    ("committee", "Committee", "لجنة البناية", False, "books,post", False),
]


def _code(name, taken):
    letters = unicodedata.normalize("NFKD", name or "").encode("ascii", "ignore").decode().upper()
    letters = "".join(c for c in letters if c.isalpha())
    consonants = "".join(c for c in letters if c not in "AEIOUY")
    start = ((consonants if len(consonants) >= 3 else letters) + "BCM")[:3]
    while True:
        code = f"{start}-{secrets.randbelow(900) + 100}"
        if code not in taken:
            taken.add(code)
            return code


def upgrade():
    op.create_table('roles',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('building_id', sa.Integer(), nullable=False),
    sa.Column('key', sa.String(length=40), nullable=False),
    sa.Column('name', sa.String(length=40), nullable=False),
    sa.Column('name_ar', sa.String(length=40), nullable=True),
    sa.Column('lives_in_unit', sa.Boolean(), nullable=False),
    sa.Column('permissions', sa.String(length=200), nullable=False),
    sa.Column('locked', sa.Boolean(), nullable=False),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.ForeignKeyConstraint(['building_id'], ['buildings.id'], ),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('building_id', 'key', name='uq_role_key')
    )
    with op.batch_alter_table('roles', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_roles_building_id'), ['building_id'], unique=False)

    op.create_table('invites',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('building_id', sa.Integer(), nullable=False),
    sa.Column('phone', sa.String(length=20), nullable=False),
    sa.Column('name', sa.String(length=80), nullable=True),
    sa.Column('unit_id', sa.Integer(), nullable=True),
    sa.Column('role', sa.String(length=40), nullable=False),
    sa.Column('token_hash', sa.String(length=64), nullable=False),
    sa.Column('created_by_id', sa.Integer(), nullable=False),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.Column('expires_at', sa.DateTime(), nullable=False),
    sa.Column('used_at', sa.DateTime(), nullable=True),
    sa.Column('used_by_id', sa.Integer(), nullable=True),
    sa.Column('cancelled_at', sa.DateTime(), nullable=True),
    sa.ForeignKeyConstraint(['building_id'], ['buildings.id'], ),
    sa.ForeignKeyConstraint(['unit_id'], ['units.id'], ),
    sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ),
    sa.ForeignKeyConstraint(['used_by_id'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('token_hash')
    )
    with op.batch_alter_table('invites', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_invites_building_id'), ['building_id'], unique=False)
        batch_op.create_index(batch_op.f('ix_invites_phone'), ['phone'], unique=False)

    op.create_table('join_requests',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('building_id', sa.Integer(), nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('unit_id', sa.Integer(), nullable=True),
    sa.Column('unit_label', sa.String(length=20), nullable=True),
    sa.Column('role', sa.String(length=40), nullable=False),
    sa.Column('status', sa.String(length=10), nullable=False),
    sa.Column('decided_by_id', sa.Integer(), nullable=True),
    sa.Column('decided_at', sa.DateTime(), nullable=True),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.ForeignKeyConstraint(['building_id'], ['buildings.id'], ),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
    sa.ForeignKeyConstraint(['unit_id'], ['units.id'], ),
    sa.ForeignKeyConstraint(['decided_by_id'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    with op.batch_alter_table('join_requests', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_join_requests_building_id'), ['building_id'], unique=False)
        batch_op.create_index(batch_op.f('ix_join_requests_user_id'), ['user_id'], unique=False)

    op.create_table('notices',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('building_id', sa.Integer(), nullable=True),
    sa.Column('kind', sa.String(length=20), nullable=False),
    sa.Column('data', sa.Text(), nullable=False),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.Column('seen_at', sa.DateTime(), nullable=True),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
    sa.ForeignKeyConstraint(['building_id'], ['buildings.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    with op.batch_alter_table('notices', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_notices_user_id'), ['user_id'], unique=False)

    op.create_table('phone_codes',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('phone', sa.String(length=20), nullable=False),
    sa.Column('code_hash', sa.String(length=64), nullable=False),
    sa.Column('purpose', sa.String(length=10), nullable=False),
    sa.Column('attempts', sa.Integer(), nullable=False),
    sa.Column('ip', sa.String(length=45), nullable=True),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.Column('expires_at', sa.DateTime(), nullable=False),
    sa.Column('used_at', sa.DateTime(), nullable=True),
    sa.PrimaryKeyConstraint('id')
    )
    with op.batch_alter_table('phone_codes', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_phone_codes_phone'), ['phone'], unique=False)

    with op.batch_alter_table('buildings', schema=None) as batch_op:
        batch_op.add_column(sa.Column('code', sa.String(length=7), nullable=True))
        batch_op.add_column(sa.Column('join_by_code', sa.Boolean(), nullable=False, server_default=sa.true()))
        batch_op.add_column(sa.Column('deleted_at', sa.DateTime(), nullable=True))
        batch_op.create_unique_constraint('uq_building_code', ['code'])

    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.add_column(sa.Column('phone_verified_at', sa.DateTime(), nullable=True))

    with op.batch_alter_table('memberships', schema=None) as batch_op:
        batch_op.alter_column('role', existing_type=sa.String(length=20), type_=sa.String(length=40),
                              existing_nullable=False)

    # Data: the five roles and a code for every building that already exists.
    conn = op.get_bind()
    stamp = datetime.now(timezone.utc).replace(tzinfo=None)
    roles = sa.table('roles', sa.column('building_id'), sa.column('key'), sa.column('name'), sa.column('name_ar'),
                     sa.column('lives_in_unit'), sa.column('permissions'), sa.column('locked'),
                     sa.column('created_at'))
    taken = set()
    for building_id, name in conn.execute(sa.text("SELECT id, name FROM buildings")).fetchall():
        conn.execute(roles.insert(), [
            {"building_id": building_id, "key": k, "name": n, "name_ar": ar, "lives_in_unit": apt,
             "permissions": perms, "locked": locked, "created_at": stamp}
            for k, n, ar, apt, perms, locked in DEFAULT_ROLES])
        conn.execute(sa.text("UPDATE buildings SET code = :c WHERE id = :i"), {"c": _code(name, taken), "i": building_id})


def downgrade():
    with op.batch_alter_table('memberships', schema=None) as batch_op:
        batch_op.alter_column('role', existing_type=sa.String(length=40), type_=sa.String(length=20),
                              existing_nullable=False)
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.drop_column('phone_verified_at')
    with op.batch_alter_table('buildings', schema=None) as batch_op:
        batch_op.drop_constraint('uq_building_code', type_='unique')
        batch_op.drop_column('deleted_at')
        batch_op.drop_column('join_by_code')
        batch_op.drop_column('code')
    for table, indexes in (('phone_codes', ['ix_phone_codes_phone']), ('notices', ['ix_notices_user_id']),
                           ('join_requests', ['ix_join_requests_user_id', 'ix_join_requests_building_id']),
                           ('invites', ['ix_invites_phone', 'ix_invites_building_id']),
                           ('roles', ['ix_roles_building_id'])):
        with op.batch_alter_table(table, schema=None) as batch_op:
            for index in indexes:
                batch_op.drop_index(index)
        op.drop_table(table)
