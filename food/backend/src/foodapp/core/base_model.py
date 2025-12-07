from pydantic import BaseModel as PydanticBaseModel
from pydantic import ConfigDict
from pydantic.alias_generators import to_camel


class BaseModel(PydanticBaseModel):
    """
    Global base model with camelCase API interface.

    All domain models should inherit from this class to automatically
    support camelCase field names in JSON while using snake_case in Python.

    Examples:
        Python field: user_id -> JSON field: userId
        Python field: created_at -> JSON field: createdAt
    """

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,  # Allow both camelCase and snake_case in input
        from_attributes=True,  # Enable SQLModel integration
        arbitrary_types_allowed=True,
    )
