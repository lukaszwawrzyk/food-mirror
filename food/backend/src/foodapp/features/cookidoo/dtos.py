from __future__ import annotations

from datetime import date

from foodapp.core.base_model import BaseModel


class SyncCookidooRequest(BaseModel):
    """Request to sync recipes with Cookidoo."""

    start_date: date
    end_date: date


__all__ = ["SyncCookidooRequest"]
