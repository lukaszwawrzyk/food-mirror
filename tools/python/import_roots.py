import os
from pathlib import Path


def find_python_roots(start_dir: Path, marker: str = "# gazelle:python_root"):
    python_roots: list[Path] = []
    for dirpath, _dirnames, filenames in os.walk(start_dir):
        if "BUILD.bazel" in filenames:
            build_path = Path(dirpath) / "BUILD.bazel"
            try:
                with open(build_path, encoding="utf-8") as f:
                    for line in f:
                        if marker in line:
                            python_roots.append(Path(dirpath))
                            break
            except Exception as e:
                print(f"Warning: Could not read {build_path}: {e}")
    return python_roots


def main() -> None:
    cwd = Path.cwd()
    roots = find_python_roots(cwd)
    # Sort by path length descending, then lexicographically
    roots_sorted = sorted(roots, key=lambda p: (-len(str(p.relative_to(cwd))), str(p.relative_to(cwd))))
    for root in roots_sorted:
        print(root.relative_to(cwd))


if __name__ == "__main__":
    main()
