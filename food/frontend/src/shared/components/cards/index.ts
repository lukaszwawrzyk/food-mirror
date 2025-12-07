/**
 * Card Components - Semantic wrappers for different card use cases
 *
 * This module organizes card components by their semantic purpose, making it clear
 * which component to use for different scenarios.
 *
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *
 * USAGE GUIDE:
 *
 * Use ListItemCard for:
 *   - Items in lists, grids, or collections
 *   - Sessions, template cards, search results
 *   - Each item should have similar structure/layout
 *   - Example: SessionItem, TemplateCard, ProductCard
 *
 * Use DataCard for:
 *   - Data sections with header and content structure
 *   - Table-like displays with title, action buttons, and content
 *   - Composite: DataCard, DataCardHeader, DataCardContent
 *   - Example: Statistics panel, Data section in table
 *
 * Use DataItemCard for:
 *   - Structured content cards with title, subtitle, content, actions
 *   - More complex than ListItemCard with metadata
 *   - Properties: title, subtitle, content, actions
 *   - Example: Detail cards with rich structure
 *
 * Use StateCard (formerly "StatusCard") for:
 *   - Status/feedback displays: loading, success, error, welcome states
 *   - Centered content with icon, title, description, actions
 *   - Example: PlannerEmptyState, PlannerErrorState, TemplatesListEmptyState
 *
 * Use EmptyStateCard for:
 *   - Empty states with centered content and optional padding variants
 *   - Dashed border variant for visual distinction
 *   - Properties: padding, align, justify
 *   - Example: "No items found" displays
 *
 * Use DraggableCard for:
 *   - Draggable items with drag-and-drop visual feedback
 *   - Extends ListItemCard with focus ring and drag cursor styles
 *   - Properties: dragState, isDraggable
 *   - Example: Draggable meal cards in planner
 *
 * Use HighlightedRow for:
 *   - Table or list rows that need highlighting
 *   - Visual emphasis with background and ring styling
 *   - Properties: variant ('accent'|'primary'), intensity ('subtle'|'medium'|'strong')
 *   - Example: Selected row, emphasized data row
 *
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

export { ListItemCard } from './ListItemCard';
export type { ListItemCardProps } from './ListItemCard';

export { DataCard, DataCardHeader, DataCardContent } from './DataCard';
export type { DataCardHeaderProps } from './DataCard';

export { DataItemCard } from './DataItemCard';
export type { DataItemCardProps } from './DataItemCard';

export { StateCard } from './StateCard';
export type { StateCardProps } from './StateCard';

export { EmptyStateCard } from './EmptyStateCard';
export type { EmptyStateCardProps } from './EmptyStateCard';

export { DraggableCard } from './DraggableCard';
export type { DraggableCardProps } from './DraggableCard';

export { HighlightedRow } from './HighlightedRow';
export type { HighlightedRowProps } from './HighlightedRow';
