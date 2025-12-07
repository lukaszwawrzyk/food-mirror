You are tasked with implementing a complete backend system for a recipes feature. You will be provided with specification documents that define the requirements, and reference implementation examples to follow.

Here are the specification documents that define what you need to build:

<specification_documents>
@docs/rules/architecture-backend.md - backend architecture and guidelines
@docs/rules/main.md - overall guidelines - use where applicable
@docs/tasks/{{feature}}
</specification_documents>

Here are reference implementations of existing features that follow the correct patterns and best practices:

<reference_implementation>
food/backend/src/foodapp/features/
</reference_implementation>

Your task is to implement a complete backend system for recipes that includes:

1. **Domain Types** - Define all necessary domain models, entities, and value objects
2. **Repository and Database Layer** - Create data access layer with proper persistence
3. **Services** - Implement business logic and service layer components  
4. **REST API** - Implement all required API endpoints with proper request/response handling

**Important Requirements:**
- Follow the exact specifications provided in the documents
- Use the reference implementation as your guide for code structure, patterns, and best practices
- Ensure all requirements from the specification documents are fulfilled
- Write high-quality, production-ready code
- Follow the backend architecture guidelines provided
- When in doubt about implementation details, refer to how similar functionality is implemented in the reference products and product_categories features

**Implementation Approach:**
Use the scratchpad to plan your implementation before writing code. In your planning:
1. Analyze the specification documents to understand all requirements
2. Study the reference implementation to understand the patterns and structure
3. Plan the implementation order (typically: domain → services → persistence → API)
4. Identify any dependencies or integration points

<scratchpad>
[Use this space to analyze the specifications, study the reference implementation, and plan your approach before implementing]
</scratchpad>

After planning, implement the complete backend system. Structure your response with clear sections for each component (domain, services, persistence, API) and provide complete, working code that follows the established patterns from the reference implementation.

Make sure your implementation:
- Handles all specified use cases and requirements
- Includes proper error handling and validation
- Follows the same code organization and naming conventions as the reference
- Includes all necessary configuration and setup code
- Is ready for production use

Provide your complete implementation with clear section headers and explanations for each major component.
