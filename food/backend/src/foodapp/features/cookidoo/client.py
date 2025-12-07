from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import date
from typing import Optional

import aiohttp
from cookidoo_api import Cookidoo, CookidooConfig, get_localization_options


def normalize_cookidoo_name(name: str) -> str:
    """Normalize Cookidoo recipe name by removing Thermomix suffixes."""
    return name.removesuffix(" (TM6)").removesuffix(" (TM6, TM7)").removesuffix(" (TM7, TM6, TM5)")


class CookidooClient:
    """Client for interacting with Cookidoo API."""

    @classmethod
    @asynccontextmanager
    async def create(cls, email: str, password: str):
        """Create and initialize a Cookidoo client."""
        async with aiohttp.ClientSession() as session:
            api = Cookidoo(
                session,
                CookidooConfig(
                    (await get_localization_options("pl", "pl"))[0],
                    email,
                    password,
                ),
            )
            await api.login()
            obj = cls(api)
            await obj._initialize()
            yield obj

    def __init__(self, api: Cookidoo) -> None:
        self._api = api
        self._recipes: dict[str, str] = {}  # normalized_name -> recipe_id

    async def _initialize(self) -> None:
        """Load all recipes from user's custom collections."""
        self._recipes = await self._load_recipes()

    async def _load_recipes(self) -> dict[str, str]:
        """Load recipes from custom collections and index by normalized name."""
        recipes = {}
        collections = await self._api.get_custom_collections()
        for collection in collections:
            for chapter in collection.chapters:
                for recipe in chapter.recipes:
                    normalized = normalize_cookidoo_name(recipe.name).lower()
                    recipes[normalized] = recipe.id
        return recipes

    def find_recipe_by_name(self, recipe_name: str) -> Optional[str]:
        """Find Cookidoo recipe ID by name. Returns None if not found."""
        normalized = normalize_cookidoo_name(recipe_name).lower()
        return self._recipes.get(normalized)

    async def get_scheduled_recipes(self, day: date) -> set[str]:
        """Get set of normalized recipe names already scheduled for a date."""
        calendar_days = await self._api.get_recipes_in_calendar_week(day)
        date_str = day.isoformat()
        for calendar_day in calendar_days:
            if calendar_day.id == date_str:
                return {normalize_cookidoo_name(recipe.name) for recipe in calendar_day.recipes}
        return set()

    async def add_recipes_to_schedule(self, recipe_ids: list[str], day: date) -> None:
        """Add recipes to Cookidoo calendar for a given date."""
        if recipe_ids:
            await self._api.add_recipes_to_calendar(day, recipe_ids)


__all__ = ["CookidooClient", "normalize_cookidoo_name"]
