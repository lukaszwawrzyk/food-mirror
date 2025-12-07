# BAZEL FRONTEND

## Adding New Dependencies

When adding new npm packages to the frontend, you need to update dependencies in 3 places:

### 1. Add to package.json

First, add the dependency to `frontend/package.json`:

```json
{
  "dependencies": {
    "new-package": "^1.0.0"
  }
}
```

or from frontend directory run pnpm add new-package

### 2. Install with pnpm

Run pnpm install from the frontend directory:

```bash
cd frontend
pnpm install
```

if you have trouble finding pnpm, use <monorepo root>/tools/pnpm script instead

This updates `pnpm-lock.yaml` in the monorepo root.

### 3. Add to Bazel (2 places)

Dependencies must be declared in two BUILD.bazel files:

#### a) frontend/BUILD.bazel

Add to `RUNTIME_DEPS` list:

```python
RUNTIME_DEPS = [
    # ... existing deps
    ":node_modules/new-package",
]
```

This makes the package available at runtime (in the dev server and production build).

#### b) frontend/src/BUILD.bazel

Add to `deps` list in `ts_project`:

```python
ts_project(
    # ...
    deps = [
        # ... existing deps
        "//food/frontend:node_modules/new-package",
    ],
)
```

This makes the package available during TypeScript compilation.

### Notes

- The path format differs between the two files:
  - `frontend/BUILD.bazel`: `:node_modules/package-name`
  - `frontend/src/BUILD.bazel`: `//food/frontend:node_modules/package-name`
- Always add dependencies to both places, otherwise you may get runtime or compilation errors
- For scoped packages (like `@radix-ui/...`), use the full scope in the path
