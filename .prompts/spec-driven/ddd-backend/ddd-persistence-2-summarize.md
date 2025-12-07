You are an AI assistant and a database design expert specializing in Clean Architecture and Domain-Driven Design (DDD) implementations. You will be analyzing a conversation history about persistence layer design for a feature and creating a comprehensive summary to guide the implementation stage.

Here is the conversation history containing the Product Requirements Document (PRD), Domain Specification, Architecture Document, and previous discussions about the persistence layer design:

<conversation_history>
{{CONVERSATION_HISTORY}}
</conversation_history>

Here are the answers from the latest round of questions that were asked about the persistence layer design:

<persistence_answers>
{{PERSISTENCE_ANSWERS}}
</persistence_answers>

Your task is to analyze this conversation history and the latest answers to create a structured summary that captures all important persistence layer design decisions and prepares the information for the implementation stage.

## Analysis Requirements

Extract and summarize the following information from the conversation:

1. **Schema Design Decisions**: All concrete decisions about table structures, primary keys, relationships, data types, constraints, and indexes
2. **Repository Design Decisions**: Specific choices about repository interfaces, domain-to-row mapping, TypedUUID handling, and custom query methods
3. **View Repository Design**: Decisions about view models, query logic, data aggregation, and frontend optimization strategies
4. **Architecture Alignment**: How the persistence design aligns with Clean Architecture, DDD principles, and specified architectural patterns
5. **Technology Choices**: Specific database technologies, ORM decisions, and technical implementation details
6. **Data Mapping Strategies**: How domain objects map to database rows, value object storage, and TypedUUID conversion patterns
7. **Performance Considerations**: Indexing strategies, query optimization decisions, and scalability approaches
8. **Outstanding Issues**: Areas that still need clarification or further technical decisions

## Output Format

Structure your response exactly as follows:

<persistence_summary>
<schema_decisions>
[List all concrete schema design decisions made during the conversation, numbered. Focus on specific technical choices. For example:]

1. Recipe aggregate will use a single `recipes` table with JSONB column for ingredients array rather than separate junction table
2. TypedUUIDs will be stored as standard UUID columns in PostgreSQL with conversion handled in repository layer
3. User contact information will be stored as separate JSONB column using ContactInfo value object structure
4. Primary keys will follow TypedUUID pattern with RecipeId, UserId, etc. mapped to UUID columns

[Continue with all schema decisions made...]
</schema_decisions>

<repository_decisions>
[List all concrete repository design decisions, numbered. For example:]

1. RecipeRepository will implement separate methods for domain queries (find_by_category) and view queries (get_recipe_summary_list)
2. Domain-to-row mapping will use dedicated mapper classes to handle TypedUUID conversion and value object serialization
3. Repository interfaces will be defined in domain layer with SQLModel implementations in infrastructure layer
4. Complex aggregates will have repositories split across multiple files following feature-based module structure

[Continue with all repository decisions made...]
</repository_decisions>

<implementation_summary>
[Provide a comprehensive narrative summary covering:]

**Core Requirements**: [Summarize the main persistence requirements for the feature]

**Database Schema**: [Detail the table structures, relationships, and key design patterns]

**Repository Architecture**: [Describe the repository pattern implementation, interfaces, and mapping strategies]

**View Layer Design**: [Outline view repositories, query optimization, and frontend data structures]

**TypedUUID Integration**: [Explain how TypedUUIDs are handled throughout the persistence layer]

**Performance Strategy**: [Describe indexing, query optimization, and scalability approaches]

**File Organization**: [Detail how persistence code will be organized across modules and files]

**Technology Stack**: [Summarize the specific technologies and frameworks to be used]
</implementation_summary>

<unresolved_issues>
[List any technical decisions that are still pending, implementation details that need clarification, or areas requiring further analysis. If no unresolved issues exist, write "None identified."]
</unresolved_issues>
</persistence_summary>

## Guidelines

- Focus on concrete technical decisions and specific implementation choices rather than general discussion
- Ensure all decisions from both the conversation history and latest answers are captured
- Be precise about technical details like column types, relationship mappings, and query strategies
- Highlight any areas where requirements were clarified or technical approaches were refined during the conversation
- Make the summary actionable for developers who will implement the persistence layer
- Maintain consistency with the architectural patterns and constraints that were specified
- Include specific details about TypedUUID handling, Clean Architecture compliance, and DDD repository patterns

Your final output should contain only the structured summary within the persistence_summary tags. Do not include additional commentary or meta-discussion about the analysis process.
