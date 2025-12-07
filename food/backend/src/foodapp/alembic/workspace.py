from __future__ import annotations

import os
import shutil
import tempfile
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path

from alembic.config import Config


@dataclass
class AlembicWorkspace:
    script_dir: Path
    temp_dir: Path
    versions_dir: Path
    config: Config

    @classmethod
    def create(cls, script_dir: Path) -> AlembicWorkspace:
        temp_dir = Path(tempfile.mkdtemp(prefix="alembic_"))
        temp_versions_dir = temp_dir / "versions"
        temp_versions_dir.mkdir(parents=True, exist_ok=True)

        cls._copy_static_files(script_dir, temp_dir)
        cls._copy_versions(script_dir / "versions", temp_versions_dir)

        config = Config(str(temp_dir / "alembic.ini"))
        config.set_main_option("script_location", str(temp_dir))
        config.set_main_option("version_locations", str(temp_versions_dir))

        return cls(
            script_dir=script_dir,
            temp_dir=temp_dir,
            versions_dir=temp_versions_dir,
            config=config,
        )

    @staticmethod
    def _copy_static_files(source_dir: Path, destination_dir: Path) -> None:
        for filename in ("alembic.ini", "env.py", "script.py.mako"):
            shutil.copy2(source_dir / filename, destination_dir / filename)

    @staticmethod
    def _copy_versions(source_dir: Path, destination_dir: Path) -> None:
        if not source_dir.exists():
            return

        init_file = source_dir / "__init__.py"
        if init_file.exists():
            shutil.copy2(init_file, destination_dir / "__init__.py")

        migration_files = [f for f in source_dir.glob("*.py") if f.name != "__init__.py"]
        for file_path in migration_files:
            shutil.copy2(file_path, destination_dir / file_path.name)

    def snapshot_version_names(self) -> set[str]:
        return {path.name for path in self.versions_dir.glob("*.py")}

    def copy_new_versions(self, baseline: set[str]) -> list[Path]:
        destination = self._resolve_destination_versions_dir()

        copied: list[Path] = []
        for file_path in self.versions_dir.glob("*.py"):
            if file_path.name in baseline:
                continue
            dest_path = destination / file_path.name
            shutil.copy2(file_path, dest_path)
            copied.append(dest_path)
        return copied

    def cleanup(self) -> None:
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def _resolve_destination_versions_dir(self) -> Path:
        destination = self.script_dir / "versions"
        destination.mkdir(parents=True, exist_ok=True)
        return destination


@contextmanager
def alembic_workspace(script_dir: Path) -> Iterator[AlembicWorkspace]:
    workspace = AlembicWorkspace.create(script_dir)
    try:
        yield workspace
    finally:
        workspace.cleanup()


def derive_sync_url(url: str) -> str:
    return url.replace("postgresql+asyncpg://", "postgresql://")


@contextmanager
def override_database_url(url: str) -> Iterator[None]:
    previous = os.environ.get("DATABASE_URL")
    os.environ["DATABASE_URL"] = url
    try:
        yield
    finally:
        if previous is None:
            os.environ.pop("DATABASE_URL", None)
        else:
            os.environ["DATABASE_URL"] = previous
