# Frontend Components Guide

This document provides guidelines for using shared components in the frontend application to ensure consistency in UI and layout.

## Card Components - Component Selection Guide

Card components are semantic wrappers organized in `shared/components/cards/`. Choose the right card for your use case to ensure consistency:

### Card Component Reference

| Component | Use Case | Examples |
|-----------|----------|----------|
| **ListItemCard** | Items in lists, grids, or collections. Use when items have similar structure. | SessionItem, TemplateCard, product search results |
| **DataCard** (+ Header, Content) | Data sections with header and content structure. Table-like displays. | Statistics panels, data table sections |
| **DataItemCard** | Structured cards with title, subtitle, content, and actions. More complex than ListItemCard. | Detail cards with rich metadata |
| **StateCard** | Status/feedback displays: loading, success, error, welcome states. Centered content. | PlannerEmptyState, PlannerErrorState, TemplatesListEmptyState |
| **EmptyStateCard** | Empty states with centered content and optional padding variants. Dashed border. | "No items found" displays |
| **DraggableCard** | Draggable items with visual feedback. Extends ListItemCard with drag styles. | Draggable meal cards in planner |
| **HighlightedRow** | Table/list rows needing emphasis. Background and ring styling. | Selected rows, emphasized data rows |

### Import from shared cards:

```ts
import {
  ListItemCard,
  DataCard,
  StateCard,
  EmptyStateCard,
  DraggableCard,
} from '../../shared/components/cards';
```

### Pattern: Never manually style card-like elements

❌ Don't: `<div className="border border-border/60 p-4 shadow-sm">`
✅ Do: `<ListItemCard>`

❌ Don't: `<Card className="border border-border/60 p-3">`
✅ Do: `<ListItemCard />`

### Interactive cards (keyboard-focusable)

If a list item is clickable or keyboard-focusable, use the `interactive` prop:

```tsx
<ListItemCard interactive onKeyDown={handleKeyDown}>
  {content}
</ListItemCard>
```

This automatically applies focus ring styling (`focus-visible:ring-2 focus-visible:ring-primary`).

## Layout Components - Spacing Guidelines

### Use semantic components over raw Tailwind:

❌ Don't: `<div className="flex flex-col gap-4">`
✅ Do: `<VStack>`

❌ Don't: `<div className="flex items-center gap-2">`
✅ Do: `<HStack>`

❌ Don't: `<div className="grid gap-4 sm:grid-cols-2">`
✅ Do: `<Grid className="sm:grid-cols-2">`

### Spacing Scale (3 levels):
- **compact** (gap-2 / 8px): icons+text, badges, action buttons
- **default** (gap-4 / 16px): content sections, cards, modals
- **spacious** (gap-6 / 24px): forms, major page divisions

### Defaults (don't specify gap unless overriding):
- `VStack`: gap-4
- `HStack`: gap-2, align-center
- `Grid`: gap-4
- `FormStack`: gap-6
- `ChipGroup`: gap-2, wrap
- `Page`: gap-4

### Import from shared layout:

```ts
import { VStack, HStack, Grid, FormStack, ChipGroup, Page } from '../shared/components/layout';
```
