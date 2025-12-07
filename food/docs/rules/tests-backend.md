# Backend Testing Rules

- Use **pytest** (as a framework) with **pytest-asyncio** (for integration tests)
- Only use **Bazel** to run tests, never run tests directly
- **GAZELLE COMMENT**: Tests that use REST API or asyncio must include `# gazelle:include_dep //food/backend/tests:conftest` comment at the top of the file
- Tests should cover:
  - Integration: API endpoints (status codes, responses) backend/tests/api/{feature}/{test_scenario}.py
  - Business logic through unit tests (no mocks, just pure services) backend/tests/unit/{feature}/{test_scenario/class}.py
- Use helper functions for wiring dependencies to make tests DRY and easy to read without noise
