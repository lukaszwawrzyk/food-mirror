#!/usr/bin/env python3

import argparse
import os
import re
import subprocess
import sys
import time
from collections.abc import Callable, Iterable, Sequence
from dataclasses import dataclass
from pathlib import Path
from threading import Lock, Thread
from typing import Union

REPO_ROOT = Path(__file__).resolve().parent.parent
TEXT_SNIFF_BYTES = 8192
BINARY_EXTENSIONS = {".svg", ".png", ".jpg", ".jpeg"}

# Patterns for lines that should be filtered out from command output.
_FILTER_LINE_PATTERNS: list[re.Pattern[str]] = [
    re.compile(r"^All checks passed!$"),
    re.compile(r"^INFO: From Linting .+ with Ruff:$"),
    re.compile(r"^Loading:.*$"),
    re.compile(r"^Use --sandbox_debug to see verbose messages .*$"),
    re.compile(r"^INFO: Invocation ID.*$"),
    re.compile(r"Computing main repo mapping:.*"),
    re.compile(r"WARNING: Build option.*"),
    re.compile(r"Analyzing: .*"),
    re.compile(r"INFO: Analyzed .* targets.*"),
    re.compile(
        r"ERROR: .* Linting .* with Ruff failed: (Exit 1): bash failed: error executing AspectRulesLintRuff command .*"
    ),
    re.compile(
        r"File ignored because of a matching ignore pattern. Use \"--no-ignore\" to disable file ignore settings"
    ),
]


class StepError(Exception):
    pass


@dataclass
class Step:
    name: str
    action: Callable[["Context"], None]
    fail_on_error: bool = True
    skip: Union[Callable[["Context"], bool], None] = None
    skip_reason: Union[Callable[["Context"], Union[str, None]], None] = None


@dataclass
class Context:
    mode: str
    faster: bool
    no_docker: bool
    quiet: bool
    base_dir: Path
    base_relative: Path
    target_files: list[Path]
    text_files: list[Path]
    python_files: list[Path]
    bazel_format_targets: list[Path]
    soft_failures: list[str]
    current_fail_on_error: bool
    bazel_targets: str


class CommandMonitor:
    def __init__(
        self,
        args: Sequence[str],
        cwd: Path,
        quiet: bool,
        print_threshold_seconds: float = 10,
    ) -> None:
        self.args = list(args)
        self.cwd = cwd
        self.quiet = quiet
        self.print_threshold_seconds = print_threshold_seconds
        self._start_monotonic = 0.0
        self._forwarding_enabled = False
        self._combined_lines: list[str] = []
        self._lock = Lock()
        self._stdout_thread: Union[Thread, None] = None
        self._stderr_thread: Union[Thread, None] = None

    def _reader(self, stream: object, stream_name: str) -> None:
        assert stream_name in {"stdout", "stderr"}
        handle = stream  # type: ignore[assignment]
        for line in handle:  # type: ignore[union-attr]
            text_line = str(line)
            if self._should_filter_line(text_line):
                continue
            with self._lock:
                self._combined_lines.append(text_line)
                should_forward = self._forwarding_enabled
            if should_forward:
                print(text_line, end="", file=sys.stderr, flush=True)

    def _should_filter_line(self, text_line: str) -> bool:
        stripped = text_line.strip()
        return any(pattern.match(stripped) for pattern in _FILTER_LINE_PATTERNS)

    def _enable_forwarding_if_due(self) -> None:
        if self._forwarding_enabled:
            return
        if self.quiet:
            return
        if time.monotonic() - self._start_monotonic < self.print_threshold_seconds:
            return
        with self._lock:
            self._forwarding_enabled = True
            snapshot = list(self._combined_lines)
        print(f"⌛ Command is taking longer, showing live output: {' '.join(self.args)}")
        for text_line in snapshot:
            print(text_line, end="", file=sys.stderr, flush=True)

    def run(self) -> tuple[int, bool]:
        process = subprocess.Popen(
            self.args,
            cwd=self.cwd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            bufsize=1,
        )
        assert process.stdout is not None and process.stderr is not None
        self._start_monotonic = time.monotonic()

        self._stdout_thread = Thread(target=self._reader, args=(process.stdout, "stdout"), daemon=True)
        self._stderr_thread = Thread(target=self._reader, args=(process.stderr, "stderr"), daemon=True)
        self._stdout_thread.start()
        self._stderr_thread.start()

        while True:
            code = process.poll()
            self._enable_forwarding_if_due()
            if code is not None:
                break
            time.sleep(0.05)

        self._stdout_thread.join()
        self._stderr_thread.join()
        return process.returncode or 0, self._forwarding_enabled

    def print_collected(self) -> None:
        with self._lock:
            snapshot = list(self._combined_lines)
        for text_line in snapshot:
            print(text_line, end="", file=sys.stderr, flush=True)


def is_text_file(path: Path) -> bool:
    try:
        with path.open("rb") as handle:
            chunk = handle.read(TEXT_SNIFF_BYTES)
    except OSError:
        return False
    if b"\x00" in chunk:
        return False
    try:
        chunk.decode("utf-8")
    except UnicodeDecodeError:
        return False
    return True


def run_command(args: Sequence[str], context: Context, accepted_codes: Union[Sequence[int], None] = None) -> None:
    codes = tuple(accepted_codes) if accepted_codes is not None else (0,)
    monitor = CommandMonitor(args=args, cwd=REPO_ROOT, quiet=context.quiet)
    code, forwarded = monitor.run()
    if code not in codes:
        if not forwarded:
            monitor.print_collected()
        raise StepError(f"Command failed with code {code}: {' '.join(args)}")


def gather_changed_files(base_relative: Path) -> list[Path]:
    result = subprocess.run(
        ["git", "status", "--porcelain"],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    files: list[Path] = []
    scope_prefix = "" if base_relative == Path(".") else str(base_relative) + os.sep
    for line in result.stdout.splitlines():
        if not line:
            continue
        path_part = line[3:]
        if " -> " in path_part:
            path_part = path_part.split(" -> ", 1)[1]
        if scope_prefix and not path_part.startswith(scope_prefix):
            continue
        candidate = Path(path_part)
        if (REPO_ROOT / candidate).is_file():
            files.append(candidate)
    return sorted(files)


def gather_all_files(base_relative: Path) -> list[Path]:
    scope = ["."] if base_relative == Path(".") else [str(base_relative)]
    tracked = subprocess.run(
        ["git", "ls-files", *scope],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        check=False,
    ).stdout.splitlines()
    untracked = subprocess.run(
        ["git", "ls-files", "--others", "--exclude-standard", *scope],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        check=False,
    ).stdout.splitlines()
    combined = []
    seen = set()
    for item in tracked + untracked:
        if not item:
            continue
        if item in seen:
            continue
        seen.add(item)
        path = Path(item)
        if (REPO_ROOT / path).is_file():
            combined.append(path)
    return sorted(combined)


def filter_text_files(files: Iterable[Path]) -> list[Path]:
    text_files: list[Path] = []
    for file_path in files:
        suffix = file_path.suffix.lower()
        if suffix in BINARY_EXTENSIONS:
            continue
        absolute = REPO_ROOT / file_path
        if absolute.exists() and is_text_file(absolute):
            text_files.append(file_path)
    return text_files


def collect_bazel_format_targets(files: Iterable[Path], mode: str, base_relative: Path) -> list[Path]:
    starlark_suffixes = {".bazel", ".bzl", ".sky"}
    format_suffixes = {
        *starlark_suffixes,
        ".py",
        ".scala",
        ".sc",
        ".sh",
        ".bash",
        ".yaml",
        ".yml",
    }
    format_names = {
        "BUILD",
        "BUILD.bazel",
        "WORKSPACE",
        "MODULE.bazel",
        "WORKSPACE.bzlmod",
    }
    targets: list[Path] = []
    seen: set[Path] = set()
    for path in files:
        if path in seen:
            continue
        if path.suffix in format_suffixes or path.name in format_names:
            seen.add(path)
            targets.append(path)
    if not targets and mode == "all" and base_relative != Path("."):
        targets.append(base_relative)
    return targets


def compute_bazel_targets(base_relative: Path) -> str:
    override = os.environ.get("CHECK_BAZEL_TARGETS")
    if override:
        return override
    caller_env = os.environ.get("CHECK_CALLER_DIR")
    caller_dir = Path(caller_env).resolve() if caller_env else Path.cwd().resolve()
    try:
        subpath = caller_dir.relative_to(REPO_ROOT)
    except ValueError:
        subpath = base_relative
    if str(subpath) in {".", ""}:
        return "//..."
    return f"//{subpath.as_posix()}/..."


def collect_context(mode: str, faster: bool, no_docker: bool, quiet: bool) -> Context:
    try:
        base_dir = Path.cwd().resolve()
        base_relative = base_dir.relative_to(REPO_ROOT)
    except ValueError:
        print("This script must be run from inside the repository.", file=sys.stderr)
        sys.exit(1)
    if base_relative == Path():
        base_relative = Path(".")
    if mode == "all":
        target_files = gather_all_files(base_relative)
    else:
        target_files = gather_changed_files(base_relative)
    text_files = filter_text_files(target_files)
    python_files = [path for path in target_files if path.suffix == ".py" and (REPO_ROOT / path).is_file()]
    bazel_format_targets = collect_bazel_format_targets(target_files, mode, base_relative)
    return Context(
        mode=mode,
        faster=faster,
        no_docker=no_docker,
        quiet=quiet,
        base_dir=base_dir,
        base_relative=base_relative,
        target_files=target_files,
        text_files=text_files,
        python_files=python_files,
        bazel_format_targets=bazel_format_targets,
        soft_failures=[],
        current_fail_on_error=True,
        bazel_targets=compute_bazel_targets(base_relative),
    )


def ensure_trailing_newline(context: Context) -> None:
    for relative_path in context.text_files:
        absolute = REPO_ROOT / relative_path
        try:
            with absolute.open("rb+") as handle:
                handle.seek(0, os.SEEK_END)
                size = handle.tell()
                if size == 0:
                    continue
                handle.seek(-1, os.SEEK_END)
                if handle.read(1) != b"\n":
                    handle.write(b"\n")
        except OSError as error:
            raise StepError(f"Failed to fix end of file for {relative_path}: {error}") from error


def run_gazelle(c: Context) -> None:
    run_command(["bazel", "run", "//:gazelle"], c)


def run_bazel_format(context: Context) -> None:
    targets = [str(path) for path in context.bazel_format_targets if str(path)]
    if not targets:
        return
    run_command(["bazel", "format", *targets], context, accepted_codes=(0, 2))


def run_bazel_lint_fix(c: Context) -> None:
    run_command(["bazel", "lint", c.bazel_targets, "--fix"], c)


def run_ruff_fix(context: Context) -> None:
    if context.mode == "changed":
        paths = [str(path) for path in context.python_files]
    else:
        paths = [str(context.base_relative)]
    if not paths:
        return
    run_command(["ruff", "check", "--fix", *paths], context)


def run_bazel_lint_test(c: Context) -> None:
    run_command(["bazel", "lint", c.bazel_targets, "--test"], c)


def run_bazel_build(c: Context) -> None:
    run_command(["bazel", "build", c.bazel_targets], c)


def run_bazel_python_build(c: Context) -> None:
    run_command(["bazel", "test", c.bazel_targets, "--test_tag_filters=lint"], c)


def run_bazel_fast_tests(c: Context) -> None:
    cmd = ["bazel", "test"]
    cmd.append("--test_tag_filters=-docker")
    cmd.extend(["--", c.bazel_targets])
    run_command(cmd, c)


def run_bazel_tests(c: Context) -> None:
    cmd = ["bazel", "test"]
    if c.no_docker:
        cmd.append("--test_tag_filters=-docker")
    cmd.append(c.bazel_targets)
    run_command(cmd, c)


def format_duration(start: float) -> str:
    elapsed = time.monotonic() - start
    if elapsed < 0.01:
        return ""
    return f" ({elapsed:.2f}s)"


def run_step(step: Step, context: Context) -> bool:
    if step.skip and step.skip(context):
        reason = step.skip_reason(context) if step.skip_reason else "skipped"
        if reason:
            print(f"⏭️  {step.name}: {reason}")
        return True
    start = time.monotonic()
    try:
        context.current_fail_on_error = step.fail_on_error
        step.action(context)
    except StepError as error:
        duration = format_duration(start)
        print(f"❌ {step.name}{duration}")
        print(f"{error}")
        if not step.fail_on_error:
            context.soft_failures.append(f"{step.name}: {error}")
            return True
        return False
    except Exception as error:  # pragma: no cover - unexpected error path
        duration = format_duration(start)
        print(f"❌ {step.name}{duration}")
        print(f"    Unexpected error: {error}")
        if not step.fail_on_error:
            context.soft_failures.append(f"{step.name}: {error}")
            return True
        return False
    else:
        duration = format_duration(start)
        print(f"✅ {step.name}{duration}")
        return True


def git_add_all(context: Context) -> None:
    run_command(["git", "add", "--all"], context)


def parse_args(argv: Sequence[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Local CI helper for this monorepo.")
    mode_group = parser.add_mutually_exclusive_group()
    mode_group.add_argument(
        "--all", dest="mode", action="store_const", const="all", help="Run on all files in the current directory."
    )
    mode_group.add_argument(
        "--changed",
        dest="mode",
        action="store_const",
        const="changed",
        help="Run only on modified (uncommitted) files.",
    )
    parser.set_defaults(mode="changed", faster=True)
    parser.add_argument(
        "-d",
        "--detailed",
        dest="faster",
        action="store_false",
        help="Include the slower build and test steps.",
    )
    parser.add_argument("-a", "--add-modified", action="store_true", help="Add modified files at the end.")
    parser.add_argument("--no-docker", action="store_true", help="Skip docker-related tests.")
    parser.add_argument(
        "--quiet",
        action="store_true",
        help="Suppress live command output; still show on failure for non-fatal steps.",
    )
    return parser.parse_args(argv)


def build_steps() -> list[Step]:
    return [
        Step("End of files", ensure_trailing_newline),
        Step("Gazelle", run_gazelle),
        Step("Format", run_bazel_format),
        Step("Bazel Lint Fix", run_bazel_lint_fix, fail_on_error=False),
        Step(
            "Ruff Lint Fix",
            run_ruff_fix,
            fail_on_error=False,
            skip=lambda ctx: not ctx.python_files,
            skip_reason=lambda ctx: "no python files found" if ctx.mode == "all" else "no python files changed",
        ),
        Step("Bazel Lint Test", run_bazel_lint_test),
        Step(
            "Bazel Build",
            run_bazel_build,
            skip=lambda ctx: ctx.faster,
            skip_reason=lambda _: None,
        ),
        Step(
            "Bazel Python Build",
            run_bazel_python_build,
            skip=lambda ctx: ctx.faster or (ctx.mode == "changed" and not ctx.python_files),
            skip_reason=lambda ctx: None if ctx.faster else "no python files changed",
        ),
        Step(
            "Bazel Fast Tests",
            run_bazel_fast_tests,
            skip=lambda ctx: ctx.faster,
            skip_reason=lambda _: None,
        ),
        Step(
            "Bazel Tests",
            run_bazel_tests,
        ),
    ]


def main(argv: Union[Sequence[str], None] = None) -> int:
    args = parse_args(argv or sys.argv[1:])
    context = collect_context(args.mode, args.faster, args.no_docker, args.quiet)
    total_start = time.monotonic()
    print(f"Mode: {context.mode}")
    print(f"Bazel targets: {context.bazel_targets}")
    if context.mode == "changed":
        print(f"Found {len(context.target_files)} modified file(s) in scope.")
    else:
        print(f"Found {len(context.target_files)} file(s) in scope.")
    if context.mode == "changed" and not context.target_files:
        print("No files to process in changed mode.")
    steps = build_steps()
    overall_success = True
    for step in steps:
        result = run_step(step, context)
        if not result and step.fail_on_error:
            overall_success = False
            break
        if not result:
            overall_success = False
    if overall_success and args.add_modified:
        try:
            git_add_all(context)
            print("✅ Added modified files to the index.")
        except StepError as error:
            print(f"❌ Failed to add files: {error}")
            overall_success = False
    total_duration = format_duration(total_start)
    print(f"⏱️  Total{total_duration}")
    return 0 if overall_success else 1


if __name__ == "__main__":
    sys.exit(main())
