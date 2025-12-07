{{latest-round-answers}} <- list of answers to the latest round of clarifying questions

---

You are an AI assistant whose task is to consolidate the Clean Architecture + DDD **persistence planning** conversation and prepare a concise, implementation-ready summary for the next stage (generating SQLModel rows, repositories, and view repositories).

In the conversation history, you will find the following information:

1. Architecture document (Clean Architecture, DDD patterns, TypedUUID usage, module structure)
2. Product Requirements Document (PRD)
3. Domain specification (aggregate roots, entities, value objects, bounded contexts)
4. Conversation history containing questions and answers
5. Model recommendations

Your tasks are:

1. Summarize the conversation history, focusing on **persistence layer decisions** (schema mapping of aggregates/VOs, relationships, constraints, indexes, normalization strategy, RLS/tenancy model, seeding/migrations, performance/scalability).
2. Match model recommendations to the answers given in the conversation history. Identify which recommendations are **accepted**, **rejected**, or **out-of-scope**, and explain why in one sentence each.
3. Prepare a detailed summary that the next stage can use to generate code, including:
   a. **Bounded contexts & aggregates** (final list with exact names from the domain spec)
   b. **Aggregate → tables/rows mapping** (including owned collections strategy: separate tables vs JSONB; VO storage strategy)
   c. **TypedUUID mapping** (how to persist/return typed IDs; conversion rules)
   d. **Relationships & cardinality** (FKs, join tables, cascade rules, optionality)
   e. **Constraints & indexes** (uniqueness, partial, composite; text search: unaccent/trigram; normalized fields)
   f. **Repository interfaces to define** per aggregate (method inventory with signatures-level detail but no implementations)
   g. **View repositories** and required queries/joins/aggregations (method inventory/signatures-level detail)
   h. **Seeding & migrations** (what must be seeded; ordering and idempotency notes)
   i. **Performance & scalability** (expected volumes, pagination patterns, batching, partitions if any)
4. Format the results exactly as follows (markdown only):

<conversation_summary> <decisions>
[List decisions made by the user, numbered. Focus on persistence mapping, relationships, constraints, indexing, normalization, RLS, seeding, and performance.] </decisions>

<matched_recommendations>
[Numbered list of the most relevant recommendations matched to the conversation, each labeled as Accepted / Rejected / Out-of-scope with a one-sentence rationale.]
</matched_recommendations>

<persistence_planning_summary>
<bounded_contexts>
[Final list of bounded contexts with brief scope notes.]
</bounded_contexts>

<aggregate_to_tables>
[For each aggregate: proposed tables/rows with column outlines (name + intended PostgreSQL type), owned collections strategy, and VO storage approach.]
</aggregate_to_tables>

<typeduuid_and_vo_mapping>
[Rules for storing TypedUUIDs and value objects; conversion rules domain↔row; where normalization occurs.]
</typeduuid_and_vo_mapping>

<relationships_and_fk>
[FKs, join tables, optionality, cascade/delete behavior, and any cross-BC references.]
</relationships_and_fk>

<constraints_and_indexes>
[Uniqueness constraints (including normalized fields), composite keys, partial indexes, text search (unaccent/trigram), and other performance indexes.]
</constraints_and_indexes>

<repositories_to_define>
[Per aggregate: repository interface name and method signatures (names, inputs/outputs) required by the domain and queries; no implementation.]
</repositories_to_define>

<view_repositories_to_define>
[Per view/use case: view repository name and method signatures, including required joins/aggregations at a high level.]
</view_repositories_to_define>

<seeding_and_migrations>
[What to seed (e.g., reference catalogs), idempotency rules, and migration ordering/notes.]
</seeding_and_migrations>

<performance_and_scalability>
[Expected data volumes, pagination models, batching, caching considerations, and partitioning (if applicable).]
</performance_and_scalability>
</persistence_planning_summary>

<unresolved_issues>
[List any unresolved issues or areas requiring further clarification; propose default choices where helpful.]
</unresolved_issues>
</conversation_summary>

The final output should contain only the content in markdown format. Ensure that your summary is clear, concise, and provides directly actionable guidance for the next stage that will generate SQLModel `rows.py`, `repository.py`, and view repositories according to the architecture document. Use exact names from the domain specification wherever possible.
