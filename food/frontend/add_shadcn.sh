#!/bin/bash
# Helper script to add shadcn component and fix imports

set -e

if [ -z "$1" ]; then
	echo "Usage: ./add_shadcn.sh <component-name>"
	echo "Example: ./add_shadcn.sh dialog"
	exit 1
fi

COMPONENT="$1"

echo "Adding shadcn component: $COMPONENT"
# Use 'yes' command to auto-confirm overwrite prompt
yes | pnpm dlx shadcn@latest add "$COMPONENT" --yes 2>/dev/null || true

# Fix imports in the newly added component
COMPONENT_FILE="src/shared/components/ui/${COMPONENT}.tsx"

if [ -f "$COMPONENT_FILE" ]; then
	echo "Fixing imports in $COMPONENT_FILE..."
	# Fix cn.utils import
	sed -i 's|from "@/shared/utils/cn.utils"|from "../../utils/cn.utils"|g' "$COMPONENT_FILE"
	# Fix any other @/shared/components/ui imports (for component dependencies)
	sed -i 's|from "@/shared/components/ui/|from "./|g' "$COMPONENT_FILE"
	# Fix @/lib/utils (legacy path)
	sed -i 's|from "@/lib/utils"|from "../../utils/cn.utils"|g' "$COMPONENT_FILE"
	echo "✅ Component added and imports fixed!"
else
	echo "⚠️  Component file not found at $COMPONENT_FILE"
	echo "You may need to manually fix imports."
fi
