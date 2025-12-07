### Guidelines for VERSION_CONTROL

#### GIT

- Use conventional commits to create meaningful commit messages
- Write meaningful commit messages that explain why changes were made, not just what
- Keep commits focused on single logical changes to facilitate code review and bisection

#### CONVENTIONAL_COMMITS

- Follow the format: type(scope): description for all commit messages
- Use consistent types (feat, fix, docs, style, refactor, test, chore) across the project
- Define clear scopes `food/backend` or `food/frontend` or `food` (always subproject in monorepo/ dir!)
- Use breaking change footer (!: or BREAKING CHANGE:) to clearly mark incompatible changes
