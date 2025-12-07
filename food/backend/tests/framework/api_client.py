from typing import Any, TypeVar

from foodapp.core.base_model import BaseModel
from httpx import Response
from pydantic import TypeAdapter

T = TypeVar("T", bound=BaseModel | list[BaseModel])


class ApiResponse:
    def __init__(self, response: Response):
        self._response = response

    def assert_status_code(self, status_code: int):
        assert self._response.status_code == status_code, (
            f"expected response status code {status_code} but got {self._response.status_code} with body {self._response.text}"
        )
        return self

    def json(self) -> Any:
        return self._response.json()

    def entity(self, model_cls: type[T]) -> T:
        adapter = TypeAdapter(model_cls)
        return adapter.validate_python(self.json())

    def entity_list(self, model_cls: type[T]) -> list[T]:
        adapter = TypeAdapter(model_cls)
        return [adapter.validate_python(item) for item in self.json()]


class ApiClient:
    def __init__(self, client, default_headers: dict[str, str] | None = None):
        self._client = client
        self._base_path = "/api"
        self._default_headers = default_headers or {}
        self.app = None  # Will be set by the fixture

    def _build_url(self, path: str) -> str:
        return f"{self._base_path}{path}"

    def _prepare_json(self, data: Any) -> Any:
        if isinstance(data, BaseModel):
            full = data.model_dump(mode="json")
            payload = data.model_dump(mode="json", exclude_none=True)
            if hasattr(data, "model_fields_set"):
                for field in data.model_fields_set:
                    if field in full and full[field] is None:
                        payload[field] = None
            return payload
        return data

    def _merge_headers(self, headers: dict[str, str] | None) -> dict[str, str]:
        """Merge default headers with request-specific headers."""
        merged = self._default_headers.copy()
        if headers:
            merged.update(headers)
        return merged

    async def get(self, path: str, headers: dict[str, str] | None = None) -> ApiResponse:
        response = await self._client.get(self._build_url(path), headers=self._merge_headers(headers))
        return ApiResponse(response)

    async def post(self, path: str, data: Any = None, headers: dict[str, str] | None = None) -> ApiResponse:
        response = await self._client.post(
            self._build_url(path), json=self._prepare_json(data), headers=self._merge_headers(headers)
        )
        return ApiResponse(response)

    async def put(self, path: str, data: Any = None, headers: dict[str, str] | None = None) -> ApiResponse:
        response = await self._client.put(
            self._build_url(path), json=self._prepare_json(data), headers=self._merge_headers(headers)
        )
        return ApiResponse(response)

    async def delete(self, path: str, headers: dict[str, str] | None = None) -> ApiResponse:
        response = await self._client.delete(self._build_url(path), headers=self._merge_headers(headers))
        return ApiResponse(response)

    async def patch(self, path: str, data: Any = None, headers: dict[str, str] | None = None) -> ApiResponse:
        response = await self._client.patch(
            self._build_url(path), json=self._prepare_json(data), headers=self._merge_headers(headers)
        )
        return ApiResponse(response)
