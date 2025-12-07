#### PYTHON_RULES

- Always use TOPLEVEL imports
- NEVER introduce pydoc
- Do not introduce **init** files, Bazel doesn't need them and they complicate dependency cycles. (Alembic versions dir is exception to this rule)
- Always use direct list, dict etc. types over List, Dict
- Always use Optional[X] over X | None
