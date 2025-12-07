/**
 * Reusable interaction/focus utilities for consistent interactive component styling
 */

/**
 * Standard focus ring classes for interactive elements.
 * Use with card components that are keyboard-focusable (buttons, clickable cards, etc.)
 *
 * Classes: focus-visible outline, ring with primary color, and offset
 */
export const focusRingClasses =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';

/**
 * Accessible focus ring for components with alternative backgrounds.
 * Slightly thinner for components with smaller visual area.
 */
export const thinFocusRingClasses =
  'focus:outline-none focus-visible:ring-1 focus-visible:ring-primary focus-visible:ring-offset-1';

/**
 * Interactive cursor styles for draggable/movable elements
 */
export const draggableCursorClasses = 'cursor-grab active:cursor-grabbing';
