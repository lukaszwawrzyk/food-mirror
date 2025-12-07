Entry rules for `food` project

For quick general rules refer to @README.md

For specific rules refer to @docs/rules. Current list:

**Backend:**
- **@architecture-backend.md** - backend architectural patterns and layer responsibilities
- **@bazel-backend.md** - backend testing, linting, BUILD.bazel management and Python dependencies
- **@python.md** - Python coding standards and conventions
- **@tests-backend.md** - Backend testing rules and guidelines

**Frontend:**
- **@frontend-overview.md** - entry point with quick reference and navigation to other frontend docs
- **@frontend-features.md** - feature organization patterns (slices, services layer, dependencies)
- **@frontend-components.md** - guidelines for using shared Card and Layout components
- **@frontend-data.md** - data fetching patterns (TanStack Query, API layer, mutations)
- **@frontend-forms.md** - form handling (react-hook-form, Zod validation, error handling)
- **@frontend-routing.md** - routing patterns (guards, search params, navigation)
- **@frontend-styling.md** - styling and theming (Tailwind, semantic tokens, dark mode)
- **@frontend-hooks.md** - custom hooks patterns (composition, memoization, best practices)
- **@bazel-frontend.md** - frontend dependency management and Bazel configuration

**Testing:**
- **@tests-e2e.md** - Playwright E2E testing standards

**Other:**
- **@git.md** - Conventional commits and version control guidelines

After completing task, run `./check.sh --detailed` to validate your changes (it will build, run lints, tests and formatting). If your environment doesn't have docker or you didn't touch backend, add `--no-docker` flag. Note that user's local machine HAS docker. Note that if you only change documentation - don't need to run checks.

For context of what app should do, see @docs/mvp/mvp-prd.md
