from __future__ import annotations

from foodapp.core.base_model import BaseModel


class ImageView(BaseModel):
    """Shared image view with required base64 payload and mime type."""

    base64: str
    mime_type: str


__all__ = ["ImageView"]
