# Food E2E tests (Playwright)

This package contains standalone Playwright end-to-end tests for the Food project. The tests live outside of Bazel and use pnpm for dependency management.

## How it works

- Images are built and loaded with `bazel run //food/{backend,frontend}:image.load`.
- A dedicated Docker Compose stack (`docker-compose.e2e.yml`) starts PostgreSQL, the backend, and the frontend on test-only ports:
  - PostgreSQL: `5544`
  - Backend: `18020` (container port `8000`)
  - Frontend: `16173`
- The compose project name `food-e2e-playwright` keeps containers isolated and `docker compose down -v` is executed before each run to ensure a clean database.
- Playwright runs against the frontend (`http://localhost:16173`) using the Chromium/Desktop Chrome profile.

## Usage

```bash
# Install dependencies
pnpm install

# Execute the suite
pnpm --filter food-e2e test

# Run in headed/debug mode if needed
pnpm --filter food-e2e test:headed
pnpm --filter food-e2e test:debug
```

Docker and Bazel must be available locally for the environment bootstrap to succeed.
