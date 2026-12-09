"""bills: generator prices per subscription size, and which units are lived in

Every existing unit starts as lived in, so nothing changes for buildings that already use binaCom.

Revision ID: b81d4e6f2a90
Revises: a3f9c2d71b40
Create Date: 2026-12-09 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b81d4e6f2a90'
down_revision = 'a3f9c2d71b40'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table('fee_tiers',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('fee_template_id', sa.Integer(), nullable=False),
    sa.Column('amperes', sa.Integer(), nullable=False),
    sa.Column('amount_usd', sa.Numeric(precision=12, scale=2), nullable=False),
    sa.ForeignKeyConstraint(['fee_template_id'], ['fee_templates.id'], ),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('fee_template_id', 'amperes', name='uq_fee_tier')
    )
    with op.batch_alter_table('fee_tiers', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_fee_tiers_fee_template_id'), ['fee_template_id'], unique=False)

    with op.batch_alter_table('units', schema=None) as batch_op:
        batch_op.add_column(sa.Column('occupied', sa.Boolean(), nullable=False, server_default=sa.true()))


def downgrade():
    with op.batch_alter_table('units', schema=None) as batch_op:
        batch_op.drop_column('occupied')

    with op.batch_alter_table('fee_tiers', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_fee_tiers_fee_template_id'))

    op.drop_table('fee_tiers')
