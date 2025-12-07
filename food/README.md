# Food Assistant

A collaborative meal planning and shopping list generator.

## Project Description
Food Assistant is designed to help small households collaboratively plan weekly meals and generate an accurate, editable shopping list. The core problem it solves is the time-consuming and error-prone nature of manually coordinating meals and calculating shopping needs.
For more detailed information, please refer to the [Product Requirements Document](docs/mvp/mvp-prd.md).

## Tech Stack

The project lives as a subdirectory in a Bazel monorepo with a React frontend and a Python backend.

### Frontend

- **Framework:** React 19
- **Language:** TypeScript 5
- **Build Tool:** Vite 7 & Bazel
- **Routing:** TanStack Router 1
- **Data Fetching:** TanStack Query 5
- **Styling:** Tailwind CSS 4
- **Testing:** Vitest 3, React Testing Library

### Backend

- **Framework:** FastAPI
- **Language:** Python 3.12
- **ORM:** SQLModel
- **Migrations:** Alembic
- **Build Tool:** Bazel

### Infrastructure

- **Database:** PostgreSQL 18
- **Containerization:** Docker

## Getting Started Locally

To get a local copy up and running, follow these steps.

### Prerequisites

- Docker
- Bazel (handles pnpm and python)

## Available Scripts

### Frontend (`frontend` directory)

The following scripts are available in the `frontend` directory:

- `bazel build //food/frontend/...`: Builds whole frontend
- `bazel test //food/frontend/...`: Tests the whole frontend including api tests
- `bazel lint --fix`: Lints all modified files and attempts to apply fixes
- `bazel lint --test`: Checks all linter problems (more than --fix variant)
- `./update_routes.sh`: Updates @frontend/src/routeTree.gen.ts file used by Tanstack Router - run after each routes change in @frontend/src/routes
- `./update_openapi_client.sh`: Updates @frontend/src/api/gen files used through Tanstack Query - use after any api changes in backend to update frontend part

### Backend (`backend` directory)

The following scripts are available in the `backend` directory:

- `bazel test //food/backend/...`: Tests the whole backend
- `bazel test //food/backend/... --test_tag_filters=lint` runs python imports tests (treat it like compilation)
- `bazel lint --fix`: Lints all modified files and attempts to apply fixes
- `bazel lint --test`: Checks all linter problems (more than --fix variant)
- `ruff check . --fix`: run from backend directory. Usefull if bazel lint --fix for some reason doesn't fix import ordering, etc.
- `bazel run //food/backend/src/foodapp/alembic -- generate "describe change"` run to add new migration in @backend/src/foodapp/alembic/versions based on current code changes

### Top Level (project root - `<repo_root>/food`)
- `./dev.sh` - main script used to start postgress on port `5433`, backend on port `8020` and frontend on port `6173`. All in hot reload mode. If you need to test something on live app, check if these apps are available, if not, ask user to start the dev server, never start it yourself.

## Project Scope

### In Scope (MVP Features)

- **User Management:** Registration, login, password change, and profile updates.
- **Products & Categories:** Create, edit, and archive products with nutritional information, and manage product categories.
- **Recipe Templates:** Define reusable recipe templates with ingredients measured in grams per portion.
- **Meal Planning:** A weekly (Mon-Sun) planner to schedule recipes for breakfast, lunch, and dinner. Recipes are "materialized" with scaled portions for each plan entry.
- **Shopping List:** Generate a shopping list for a date range, which aggregates all ingredients, groups them by category, and allows for manual edits, additions, and check-offs.

### Out of Scope (for MVP)

- Units other than grams (e.g., liters, pieces).
- Inventory management or stock tracking.
- Store/aisle information or external integrations.
- Live updates or real-time collaboration (manual refresh is required).
- Advanced features like sub-recipes, cooking plans, or analytics.
- Printing or data export functionality.

## Project Status

**Current Status: MVP (Minimum Viable Product)**

This project is currently at the MVP stage, with the core feature set defined in the PRD implemented. It is designed for a single-instance deployment and is expected to run in a trusted environment (e.g., behind a VPN).

