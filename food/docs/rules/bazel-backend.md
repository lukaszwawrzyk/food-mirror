## Testing & Import Validation

- **ONLY way to test Python code and imports**: run `bazel test //food/backend/...`
- **Monorepo Context**: We're in the `food` subdirectory of a monorepo, so use full paths:
  - Run specific test file: `bazel test //food/backend/tests/api/products:test_products`
- **Cannot run individual test cases** - only entire test files
- **Do NOT use** `python -c "import ..."` or `pytest` directly - use Bazel only
- Tests automatically validate imports, so use tests to check if imports work

## Linting

- **Run linting tests**: `bazel test //food/backend/... --test_tag_filters=lint && bazel lint --test`
- **Linting automatically validates**:
  - Import correctness and syntax
  - Code style and formatting issues
  - Type safety and annotation problems
- **Always run linting before committing** to catch import and style issues early

## BUILD.bazel files management

### Running Gazelle

BUILD.bazel files are mostly managed automatically. They are updated explicitly with `bazel run //:gazelle` command.
This command also runs before `bazel run`, `bazel build` and `bazel test`.

Manual modification of files is REQUIRED in following cases

- Deleting python files - you must delete the target that contains this file from the BUILD.bazel file or it will cause build errors (missing input file)
- Moving Python files - update target labels manually
- When creating a new folder, create empty BUILD.bazel there before running gazelle. Gazelle will not create new packages

## Adding new Python dependencies
- python requirements come from monorepo dir (repo root) and are defined in requirements.in
- add new entry in that file, preferably latest version (check network)
- run `./update-deps.sh py`
- use dependency as usual in python files, gazelle will add required deps into the BUILD.bazel file

## TROUBLESHOOTING
- bazel is very solid, usually it is not Bazel's failt that something doesn't work, NEVER try to fix issues by using bazel clean command without confirmation! It is 99,9% of the time won't help but will enforce costly rebuild.
