from __future__ import annotations

import argparse
from pathlib import Path

from alembic import command
from foodapp.alembic.workspace import AlembicWorkspace, alembic_workspace, derive_sync_url, override_database_url
from foodapp.core.settings import Settings, create_default_settings


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="alembic", add_help=True)
    subparsers = parser.add_subparsers(dest="command", required=True)

    current_parser = subparsers.add_parser("current")
    current_parser.add_argument("--verbose", action="store_true")

    history_parser = subparsers.add_parser("history")
    history_parser.add_argument("--verbose", action="store_true")
    history_parser.add_argument("--indicate-current", action="store_true")

    heads_parser = subparsers.add_parser("heads")
    heads_parser.add_argument("--verbose", action="store_true")

    upgrade_parser = subparsers.add_parser("upgrade")
    upgrade_parser.add_argument("revision", nargs="?", default="head")
    upgrade_parser.add_argument("--sql", action="store_true")
    upgrade_parser.add_argument("--tag")

    downgrade_parser = subparsers.add_parser("downgrade")
    downgrade_parser.add_argument("revision", nargs="?", default="-1")
    downgrade_parser.add_argument("--sql", action="store_true")
    downgrade_parser.add_argument("--tag")

    revision_parser = subparsers.add_parser("revision")
    revision_parser.add_argument("-m", "--message")
    revision_parser.add_argument("--autogenerate", action="store_true")
    revision_parser.add_argument("--sql", action="store_true")
    revision_parser.add_argument("--head")
    revision_parser.add_argument("--splice", action="store_true")
    revision_parser.add_argument("--branch-label", action="append")
    revision_parser.add_argument("--version-path", action="append")
    revision_parser.add_argument("--rev-id")
    revision_parser.add_argument("--depends-on", action="append")

    generate_parser = subparsers.add_parser("generate")
    generate_parser.add_argument("reason")

    return parser


def run_command(args: argparse.Namespace, workspace: AlembicWorkspace, settings: Settings) -> list[Path]:
    baseline = workspace.snapshot_version_names()

    if args.command == "generate":
        revision_args = argparse.Namespace(
            message=args.reason,
            autogenerate=True,
            sql=False,
            head=None,
            splice=False,
            branch_label=None,
            version_path=None,
            rev_id=None,
            depends_on=None,
        )
        return run_revision(revision_args, workspace)

    if args.command == "revision":
        return run_revision(args, workspace)

    sync_url = derive_sync_url(settings.DATABASE_URL)
    with override_database_url(sync_url):
        if args.command == "upgrade":
            command.upgrade(workspace.config, args.revision, sql=args.sql, tag=args.tag)
        elif args.command == "downgrade":
            command.downgrade(workspace.config, args.revision, sql=args.sql, tag=args.tag)
        elif args.command == "current":
            command.current(workspace.config, verbose=args.verbose)
        elif args.command == "history":
            command.history(
                workspace.config,
                verbose=args.verbose,
                indicate_current=args.indicate_current,
            )
        elif args.command == "heads":
            command.heads(workspace.config, verbose=args.verbose)

    return workspace.copy_new_versions(baseline)


def run_revision(args: argparse.Namespace, workspace: AlembicWorkspace) -> list[Path]:
    from testcontainers.postgres import PostgresContainer

    baseline = workspace.snapshot_version_names()

    with PostgresContainer("postgres:18-alpine") as container:
        container_url = container.get_connection_url()
        sync_url = derive_sync_url(container_url)

        with override_database_url(sync_url):
            command.upgrade(workspace.config, "head")

            command.revision(
                workspace.config,
                message=args.message,
                autogenerate=args.autogenerate,
                sql=args.sql,
                head=args.head,
                splice=args.splice,
                branch_label=args.branch_label,
                version_path=args.version_path,
                rev_id=args.rev_id,
                depends_on=args.depends_on,
            )

    return workspace.copy_new_versions(baseline)


def main() -> None:
    script_dir = Path(__file__).resolve().parent
    settings = create_default_settings()

    parser = build_parser()
    args = parser.parse_args()

    with alembic_workspace(script_dir) as workspace:
        generated_files = run_command(args, workspace, settings)

    for file_path in generated_files:
        print(f"Generated migration: {file_path}")


if __name__ == "__main__":
    main()
