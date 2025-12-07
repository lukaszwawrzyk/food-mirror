#!/bin/bash

# Script to update generated route tree file from Bazel output
# Run this after making changes to routes

set -euo pipefail

# Resolve script directory and monorepo root
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
# Try git to find the repo root first; fall back to two levels up from script dir
if REPO_ROOT="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel 2>/dev/null)"; then
	:
else
	REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
fi

(
	cd "$REPO_ROOT"

	echo "Building route generation..."
	bazel build //food/frontend:copy_route_tree

	echo "Copying generated route tree to src..."
	cp -f bazel-bin/food/frontend/routeTree.gen.ts food/frontend/src/routeTree.gen.ts

	echo "Route tree updated successfully!"
	echo "Don't forget to commit the updated food/frontend/src/routeTree.gen.ts file"
)
