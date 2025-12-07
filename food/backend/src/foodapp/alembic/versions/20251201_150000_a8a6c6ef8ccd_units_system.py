"""units_system

Revision ID: a8a6c6ef8ccd
Revises: ec511d0d2df7
Create Date: 2025-12-05 15:00:00.000000+00:00

"""
from __future__ import annotations

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "a8a6c6ef8ccd"
down_revision: str | None = "ec511d0d2df7"
branch_labels: str | None = None
depends_on: str | None = None

UNIT_TYPE_ROWS = [
    {"id": "11111111-1111-1111-1111-111111111111", "name": "gram", "short_name": "g"},
    {"id": "22222222-2222-2222-2222-222222222222", "name": "sztuka", "short_name": "szt"},
    {"id": "33333333-3333-3333-3333-333333333333", "name": "puszka", "short_name": "puszka"},
    {"id": "44444444-4444-4444-4444-444444444444", "name": "opakowanie", "short_name": "opak"},
]


def upgrade() -> None:
    # Create unit_types table
    op.create_table(
        "unit_types",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=128), nullable=False),
        sa.Column("short_name", sa.String(length=32), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_unit_types_name", "unit_types", ["name"], unique=False)
    op.create_index("ix_unit_types_short_name", "unit_types", ["short_name"], unique=False)
    unit_types_table = sa.table(
        "unit_types",
        sa.column("id", sa.String),
        sa.column("name", sa.String),
        sa.column("short_name", sa.String),
    )
    op.bulk_insert(unit_types_table, UNIT_TYPE_ROWS)

    # Add units column to products
    op.add_column("products", sa.Column("units", postgresql.JSONB(astext_type=sa.Text()), nullable=True))

    # Update recipe_ingredients schema
    op.add_column("recipe_ingredients", sa.Column("quantity", sa.Numeric(14, 2), nullable=True))
    op.add_column("recipe_ingredients", sa.Column("unit_type_id", sa.UUID(), nullable=True))
    op.add_column("recipe_ingredients", sa.Column("grams_per_unit", sa.Numeric(14, 2), nullable=True))

    # Populate new columns
    op.execute("UPDATE recipe_ingredients SET quantity = mass, grams_per_unit = 1")
    op.alter_column("recipe_ingredients", "quantity", nullable=False)
    op.alter_column("recipe_ingredients", "grams_per_unit", nullable=False)

    # Drop old indexes/constraints
    op.drop_index("ix_ri_recipe_position", table_name="recipe_ingredients")
    op.drop_index("ix_ri_product_recipe", table_name="recipe_ingredients")
    op.drop_constraint("recipe_ingredients_recipe_id_fkey", "recipe_ingredients", type_="foreignkey")
    op.drop_constraint("recipe_ingredients_pkey", "recipe_ingredients", type_="primary")

    # Create new constraints/indexes with composite primary key (recipe_id, position)
    op.create_primary_key("recipe_ingredients_pkey", "recipe_ingredients", ["recipe_id", "position"])
    op.create_check_constraint(
        "ck_recipe_ingredients_quantity_nonnegative", "recipe_ingredients", "quantity >= 0"
    )
    op.create_check_constraint("ck_recipe_ingredients_gpu_positive", "recipe_ingredients", "grams_per_unit > 0")
    op.create_foreign_key(
        "fk_recipe_ingredients_unit_type",
        "recipe_ingredients",
        "unit_types",
        ["unit_type_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    # Recreate recipe_id foreign key with CASCADE delete
    op.create_foreign_key(
        "recipe_ingredients_recipe_id_fkey",
        "recipe_ingredients",
        "recipes",
        ["recipe_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_index("ix_recipe_ingredients_recipe_id", "recipe_ingredients", ["recipe_id"], unique=False)
    op.create_index("ix_recipe_ingredients_product_id", "recipe_ingredients", ["product_id"], unique=False)

    # Drop old mass column
    op.drop_column("recipe_ingredients", "mass")

    # Update recipe_template_ingredients schema
    op.add_column("recipe_template_ingredients", sa.Column("quantity", sa.Numeric(14, 2), nullable=True))
    op.add_column("recipe_template_ingredients", sa.Column("unit_type_id", sa.UUID(), nullable=True))
    op.add_column("recipe_template_ingredients", sa.Column("grams_per_unit", sa.Numeric(14, 2), nullable=True))
    op.execute("UPDATE recipe_template_ingredients SET quantity = mass, grams_per_unit = 1")
    op.alter_column("recipe_template_ingredients", "quantity", nullable=False)
    op.alter_column("recipe_template_ingredients", "grams_per_unit", nullable=False)
    op.create_foreign_key(
        "fk_recipe_template_ingredients_unit_type",
        "recipe_template_ingredients",
        "unit_types",
        ["unit_type_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.create_check_constraint(
        "ck_recipe_template_ingredients_quantity_nonnegative",
        "recipe_template_ingredients",
        "quantity >= 0",
    )
    op.create_check_constraint(
        "ck_recipe_template_ingredients_gpu_positive",
        "recipe_template_ingredients",
        "grams_per_unit > 0",
    )
    op.drop_column("recipe_template_ingredients", "mass")

    # Update shopping_list_item_changes schema
    op.alter_column(
        "shopping_list_item_changes",
        "user_quantity",
        existing_type=sa.DECIMAL(precision=12, scale=3),
        type_=sa.Numeric(14, 2),
        existing_nullable=True,
    )
    op.add_column(
        "shopping_list_item_changes",
        sa.Column("unit_type_id", sa.UUID(), nullable=True),
    )
    op.add_column(
        "shopping_list_item_changes",
        sa.Column("grams_per_unit", sa.Numeric(14, 2), nullable=True),
    )
    op.execute("UPDATE shopping_list_item_changes SET grams_per_unit = 1 WHERE user_quantity IS NOT NULL")
    op.create_foreign_key(
        "fk_shopping_list_item_changes_unit_type",
        "shopping_list_item_changes",
        "unit_types",
        ["unit_type_id"],
        ["id"],
        ondelete="RESTRICT",
    )


def downgrade() -> None:
    # Revert shopping_list_item_changes
    op.drop_constraint("fk_shopping_list_item_changes_unit_type", "shopping_list_item_changes", type_="foreignkey")
    op.drop_column("shopping_list_item_changes", "grams_per_unit")
    op.drop_column("shopping_list_item_changes", "unit_type_id")
    op.alter_column(
        "shopping_list_item_changes",
        "user_quantity",
        existing_type=sa.Numeric(14, 2),
        type_=sa.DECIMAL(precision=12, scale=3),
        existing_nullable=True,
    )

    # Revert recipe_ingredients schema
    op.add_column("recipe_ingredients", sa.Column("mass", sa.Numeric(12, 3), nullable=False))
    op.execute("UPDATE recipe_ingredients SET mass = quantity")

    op.drop_index("ix_recipe_ingredients_product_id", table_name="recipe_ingredients")
    op.drop_index("ix_recipe_ingredients_recipe_id", table_name="recipe_ingredients")
    op.drop_constraint("fk_recipe_ingredients_unit_type", "recipe_ingredients", type_="foreignkey")
    op.drop_constraint("recipe_ingredients_recipe_id_fkey", "recipe_ingredients", type_="foreignkey")
    op.drop_constraint("ck_recipe_ingredients_gpu_positive", "recipe_ingredients", type_="check")
    op.drop_constraint("ck_recipe_ingredients_quantity_nonnegative", "recipe_ingredients", type_="check")
    op.drop_constraint("recipe_ingredients_pkey", "recipe_ingredients", type_="primary")

    op.create_primary_key("recipe_ingredients_pkey", "recipe_ingredients", ["recipe_id", "position"])
    op.create_foreign_key(
        "recipe_ingredients_recipe_id_fkey",
        "recipe_ingredients",
        "recipes",
        ["recipe_id"],
        ["id"],
    )
    op.create_index("ix_ri_product_recipe", "recipe_ingredients", ["product_id", "recipe_id"], unique=False)
    op.create_index("ix_ri_recipe_position", "recipe_ingredients", ["recipe_id", "position"], unique=False)

    op.drop_column("recipe_ingredients", "grams_per_unit")
    op.drop_column("recipe_ingredients", "unit_type_id")
    op.drop_column("recipe_ingredients", "quantity")

    # Revert recipe_template_ingredients schema
    op.add_column("recipe_template_ingredients", sa.Column("mass", sa.Numeric(12, 3), nullable=True))
    op.execute("UPDATE recipe_template_ingredients SET mass = quantity")
    op.alter_column("recipe_template_ingredients", "mass", nullable=False)
    op.drop_constraint(
        "ck_recipe_template_ingredients_gpu_positive",
        "recipe_template_ingredients",
        type_="check",
    )
    op.drop_constraint(
        "ck_recipe_template_ingredients_quantity_nonnegative",
        "recipe_template_ingredients",
        type_="check",
    )
    op.drop_constraint(
        "fk_recipe_template_ingredients_unit_type",
        "recipe_template_ingredients",
        type_="foreignkey",
    )
    op.drop_column("recipe_template_ingredients", "grams_per_unit")
    op.drop_column("recipe_template_ingredients", "unit_type_id")
    op.drop_column("recipe_template_ingredients", "quantity")

    # Remove products.units column
    op.drop_column("products", "units")

    # Drop unit_types table
    op.drop_index("ix_unit_types_short_name", table_name="unit_types")
    op.drop_index("ix_unit_types_name", table_name="unit_types")
    op.drop_table("unit_types")
