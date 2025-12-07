analyze @{feature}-domain.md and @{feature}-prd.md .
analyze features/products in backend app too (sample module)
and especially analyze @architecture-backend.md

based on the provided context EXTEND docs/tasks/{feature}/{feature}-domain.md with stubs for services - (similar to repository stubs) that will cover use cases, be in their belonging modules, properly interacting to complete business logic. NO IMPLEMENTATION, just method stubs with ...; do not place imports or pydoc (follow @python.md)

make convince yourself that all use cases are covered by available services methods.

at the bottom of the document put a section describing how each use case can be fulfilled - using which services/repositories and methods so that we are sure that it is complete


--

replace any single argument commands and queries with direct parameter (in repos, services, domain)
