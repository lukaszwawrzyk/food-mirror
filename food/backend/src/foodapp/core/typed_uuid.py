import uuid
from typing import Any, Optional

from pydantic import GetCoreSchemaHandler, model_serializer
from pydantic_core import CoreSchema, core_schema


class TypedUUID:
    def __init__(self, value: Optional[Any] = None):
        if isinstance(value, self.__class__):
            self._id = value._id
        elif isinstance(value, uuid.UUID):
            self._id = value
        elif value is None:
            self._id = uuid.uuid4()
        else:
            self._id = uuid.UUID(str(value))

    def __str__(self) -> str:
        return str(self._id)

    def __repr__(self) -> str:
        return f'{self.__class__.__name__}("{self._id}")'

    def __eq__(self, other: Any) -> bool:
        if isinstance(other, self.__class__):
            return self._id == other._id
        if isinstance(other, uuid.UUID):
            return self._id == other
        return NotImplemented

    def __hash__(self) -> int:
        return hash(self._id)

    @property
    def uuid(self) -> uuid.UUID:
        return self._id

    @classmethod
    def __get_pydantic_core_schema__(cls, source_type: Any, handler: GetCoreSchemaHandler) -> CoreSchema:
        return core_schema.json_or_python_schema(
            json_schema=core_schema.uuid_schema(),
            python_schema=core_schema.union_schema(
                [
                    core_schema.is_instance_schema(cls),
                    core_schema.chain_schema(
                        [
                            core_schema.uuid_schema(),
                            core_schema.no_info_plain_validator_function(cls),
                        ]
                    ),
                ]
            ),
            serialization=core_schema.plain_serializer_function_ser_schema(str),
        )

    @model_serializer
    def serialize_model(self) -> str:
        """Explicit model serializer to ensure proper JSON serialization."""
        return str(self._id)


__all__ = ["TypedUUID"]
