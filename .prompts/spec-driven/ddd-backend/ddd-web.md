You will be analyzing backend architecture documentation and feature specifications to create a comprehensive API specification document. You will be provided with context files containing feature documentation and architecture information.

<context_files>
{{CONTEXT_FILES}} - @recipes-services.md @recipes-prd.md @recipes-domain.md @recipe-persistence.md @architecture-backend.md @python.md @backend/src/foodapp/features/products
</context_files>

<feature>
{{FEATURE}}
</feature>

Your task is to create a complete API specification document at `@docs/tasks/{feature}/{feature}-api.md` that defines all REST endpoints needed to implement the feature based on the provided documentation.

## Analysis Requirements

First, thoroughly analyze the provided context files:

- Review the PRD (Product Requirements Document) to understand the feature requirements
- Examine the persistence layer documentation to understand data models
- Study the domain documentation to understand business logic and entities
- Analyze the services documentation to understand available service methods
- Review the architecture-backend.md file to understand the overall system architecture
- Look at any sample modules in the backend app for implementation patterns

## API Document Structure

Create the API specification document with the following structure:

### 1. Endpoints Section

For each endpoint, specify:

- HTTP method and path
- Input type (Request object, query parameters, or direct domain objects)
- Output type (Response object or direct domain objects)
- Brief description of the endpoint's purpose

### 2. Pydantic Types Section

Define all necessary Request and Response objects using Pydantic syntax. Consider:

- When to create dedicated Request/Response classes vs. using domain objects directly
- Reference existing query_models.py patterns where applicable
- Use simple types (like `id: int`) for single-field inputs
- Use domain objects directly when they map cleanly to the API contract

### 3. Use Case Mapping Section

At the bottom of the document, create a section that maps each use case from the PRD to the specific endpoints that fulfill it. Show how each user story or requirement can be completed using the defined API.

## Design Principles

Ensure your API design follows these principles:

- **Frontend Convenience**: Each user action should require only one API call when possible
- **Complete Coverage**: Verify that all service methods identified in the services documentation have corresponding endpoints
- **Consistent Patterns**: Follow the architectural patterns established in architecture-backend.md
- **Appropriate Abstractions**: Use the right level of abstraction for Request/Response objects

## Validation Steps

Before finalizing your specification:

1. Confirm that every use case from the PRD can be fulfilled using the defined endpoints
2. Verify that all service methods have corresponding API endpoints
3. Check that no user action requires multiple API calls unnecessarily
4. Ensure the API follows RESTful conventions where appropriate

## Output Format

Structure your response as a complete markdown document that could be saved as `@docs/tasks/{feature}/{feature}-api.md`. Include proper markdown formatting with headers, code blocks for the Pydantic models, and clear organization of all sections.

Your final output should be the complete API specification document only, without any additional commentary or explanation outside of what belongs in the document itself.
