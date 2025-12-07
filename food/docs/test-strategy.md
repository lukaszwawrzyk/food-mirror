# Food Assistant: Testing Strategy

This document outlines the principles, patterns, and processes for testing the Food Assistant application. Its purpose is to provide a high-level guide for ensuring software quality and enabling confident, rapid development.

## 1. Core Philosophy: Tests for Confidence

Our testing philosophy is pragmatic and focused on a single goal: **to ship with confidence**. We value tests that provide fast, reliable feedback and are easy to write and maintain. We want to refactor existing code and add new features without fear. Tests are a safety net that enables speed, not a process that slows us down.

Key principles:

- **Fast Feedback**: Tests must run quickly.
- **High Value**: Focus on testing what matters most—complex business logic and critical user paths.
- **Low Maintenance**: Avoid brittle tests that break with minor refactoring.
- **Trustworthiness**: A green test suite means the system works as expected.

---

## 2. Test Organization and Structure

Tests are organized by their scope and purpose, and are co-located with the source code they are testing. This makes them easy to find, run, and maintain.

- **Backend**: `food/backend/tests/`
  - `unit/`: For domain logic unit tests.
  - `api/`: For API integration tests.
- **Frontend**: `food/frontend/src/`
  - Tests are placed alongside the components or hooks they cover (e.g., `feature/MyComponent.test.tsx`).
- **E2E**: `food/e2e/`
  - Tests are organized by user-facing features (e.g., `products.spec.ts`).

---

## 3. Testing Tiers & Implementation Patterns

### 3.1. Backend Testing

Backend testing is split into two primary categories: pure unit tests for business logic and comprehensive API tests for integration.

#### **Unit Tests: Validating Business Logic**

Unit tests are reserved for validating complex, critical, or nuanced **business logic**. Their scope is narrow and precise.

- **Focus**: Test pure, stateless domain logic. Any logic complex enough to require unit tests should be extracted into a dedicated `DomainService` or function that is free of I/O (no database, no network calls).
- **Purity**: No mocking of databases, external services, or complex frameworks. Tests should be simple function calls with given inputs that assert on the output.
- **Simplicity**: Avoid loops, complex setup, or conditional logic within tests. Each test should verify one specific scenario.
- **Value-Driven**: Do not test simple CRUD operations, data mapping, or getters/setters. Only write tests for logic that has a meaningful risk of breaking or contains non-obvious edge cases. If there is no valuable business logic to test, do not write a unit test.
- **Fixtures & Helpers**: To avoid boilerplate, use reusable fixtures and helper functions to construct test data (e.g., domain objects). Only specify the parameters relevant to the test case, relying on sensible defaults for others.

#### **API Tests: The Pragmatic Workhorse**

API tests are our primary method for ensuring the backend works correctly from end to end. They validate the entire stack, including the API layer, business logic, database interactions, and migrations.

- **Scope**: Each test covers a complete user-facing feature or API resource. They are our main tool for regression testing.
- **"Make It Count"**: A single API test method should cover a full lifecycle of a feature. For example, a `test_products_crud` would handle creating, updating, reading, listing, archiving, and deleting a product. It should also test failure cases, such as creating a duplicate, violating business rules, or sending invalid data.
- **Realism**: Tests run against a real, isolated PostgreSQL database with all migrations applied. Each test class or method starts a fresh application instance and database to ensure full isolation and reliability.
- **Efficiency**: Assert on multiple conditions within a single test. Assertions are cheap, while setting up the test environment is expensive. Maximize the value of each test run. However, keep a balance—a test should not be longer than necessary. Do not create 10 products if 2 are sufficient to cover the scenarios.
- **Developer Experience**: Interact with the API using DTOs directly, not raw JSON strings, to leverage type safety and reduce boilerplate.

### 3.2. Frontend Testing

Frontend testing focuses on ensuring a correct and smooth user experience, prioritizing non-trivial logic and critical user flows.

#### **Unit & Integration Tests**

We take a minimalist approach to frontend unit tests to avoid maintenance overhead.

- **Focus**: Test what is complex, easy to get wrong, or not visually obvious. This includes:
  - Complex state management logic (e.g., TanStack Query configurations, Zustand stores).
  - Custom hooks with non-trivial logic.
  - Form validation, data transformation, or calculation logic (e.g., validating nutrient inputs).
- **Avoid Trivial Tests**: Do not write tests that verify if a component renders or if a click handler is called. These are low-value and better covered by E2E tests or manual testing during development.

#### **End-to-End (E2E) Tests**

E2E tests are the final layer of validation, ensuring critical user journeys work as expected in a real browser environment. We maintain a very small, highly focused suite of E2E tests.

- **Focus**: Cover the most critical "happy path" scenarios. For example:
  - User registration and login.
  - Creating a full meal plan for a week.
  - Generating and interacting with a shopping list.
- **Comprehensive Scenarios**: Like API tests, E2E tests should "make it count". A single test should cover a complete, meaningful user workflow, with multiple assertions along the way.
- **Tools**: We use Playwright with the Page Object Model (POM) pattern for robust and maintainable tests.

---

## 4. Quality Gates and Criteria

Automated checks are our first line of defense. The `./check.sh --detailed` script is the single source of truth for code quality. It must pass before any code is merged. This script includes:

- **Linting & Formatting**: Enforces a consistent code style.
- **Import Validation**: Prevents dependency cycles and incorrect layering.
- **BUILD.bazel Validation**: Ensures the build configuration is correct.
- **Running All Tests**: All backend, frontend, and E2E tests must pass.
