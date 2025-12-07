# Frontend Styling & Theming

Guide for styling using Tailwind CSS, semantic design tokens, and the theme system.

## Core Principles

1. **Use semantic components** (VStack, ListItemCard) instead of raw Tailwind classes
2. **Use semantic color tokens** (`bg-background`, `text-foreground`) instead of hard-coded colors
3. **Follow 3-level spacing scale** (compact/default/spacious)
4. **Compose classes with `cn()`** utility to prevent conflicts

---

## Semantic Color Tokens

**Never hard-code colors.** Use semantic tokens that adapt to light/dark mode and accent themes.

### Color System

**Location**: `src/index.css`

```css
:root {
  /* Background & Foreground */
  --background: 0 0% 100%; /* Page background */
  --foreground: 222.2 84% 4.9%; /* Main text */

  /* Card & Popover */
  --card: 0 0% 100%; /* Card background */
  --card-foreground: 222.2 84% 4.9%; /* Card text */
  --popover: 0 0% 100%;
  --popover-foreground: 222.2 84% 4.9%;

  /* Primary (Brand color) */
  --primary: 222.2 47.4% 11.2%;
  --primary-foreground: 210 40% 98%;

  /* Secondary (Subtle actions) */
  --secondary: 210 40% 96.1%;
  --secondary-foreground: 222.2 47.4% 11.2%;

  /* Muted (Backgrounds, disabled states) */
  --muted: 210 40% 96.1%;
  --muted-foreground: 215.4 16.3% 46.9%;

  /* Accent (Highlights, hover states) */
  --accent: 210 40% 96.1%;
  --accent-foreground: 222.2 47.4% 11.2%;

  /* Destructive (Errors, delete actions) */
  --destructive: 0 84.2% 60.2%;
  --destructive-foreground: 210 40% 98%;

  /* Border & Input */
  --border: 214.3 31.8% 91.4%;
  --input: 214.3 31.8% 91.4%;
  --ring: 222.2 84% 4.9%; /* Focus ring */

  /* Radius */
  --radius: 0.5rem; /* 8px */
}

.dark {
  --background: 222.2 84% 4.9%;
  --foreground: 210 40% 98%;
  /* ... dark mode values */
}
```

### Using Color Tokens

```typescript
// ✅ Correct - uses semantic tokens
<div className="bg-background text-foreground">
<Button className="bg-primary text-primary-foreground">
<Card className="border-border">

// ❌ Wrong - hard-coded colors
<div className="bg-white text-black">
<Button className="bg-blue-600 text-white">
<Card className="border-gray-200">
```

### Available Token Classes

| Token                                    | Use Case                          | Example Classes                                 |
| ---------------------------------------- | --------------------------------- | ----------------------------------------------- |
| `background` / `foreground`              | Page-level backgrounds and text   | `bg-background`, `text-foreground`              |
| `card` / `card-foreground`               | Card backgrounds and text         | `bg-card`, `text-card-foreground`               |
| `primary` / `primary-foreground`         | Brand color, primary actions      | `bg-primary`, `text-primary`                    |
| `secondary` / `secondary-foreground`     | Secondary actions                 | `bg-secondary`, `text-secondary-foreground`     |
| `muted` / `muted-foreground`             | Subtle backgrounds, disabled text | `bg-muted`, `text-muted-foreground`             |
| `accent` / `accent-foreground`           | Highlights, hover states          | `bg-accent`, `text-accent-foreground`           |
| `destructive` / `destructive-foreground` | Errors, delete actions            | `bg-destructive`, `text-destructive-foreground` |
| `border`                                 | Borders                           | `border-border`                                 |
| `input`                                  | Input borders                     | `border-input`                                  |
| `ring`                                   | Focus rings                       | `ring-ring`                                     |

---

## Theme System

### Theme Provider

**Location**: `core/theme/ThemeProvider.tsx`

Manages both **mode** (light/dark/system) and **theme** (accent color).

```typescript
type Mode = "light" | "dark" | "system";
type Theme = "zinc" | "emerald" | "violet" | "rose" | "amber" | "sky";

const { mode, theme, setMode, setTheme } = useTheme();
```

**Available themes**:

- `zinc` (default) - Neutral gray
- `emerald` - Green accent
- `violet` - Purple accent
- `rose` - Pink/red accent
- `amber` - Orange/yellow accent
- `sky` - Blue accent

### Using Theme Hook

```typescript
import { useTheme } from '../../core/theme/ThemeProvider';

const { mode, theme, setMode, setTheme } = useTheme();

// Toggle dark mode
<Button onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}>
  {mode === 'dark' ? <Sun /> : <Moon />}
</Button>

// Change accent theme
<Button onClick={() => setTheme('emerald')}>
  Emerald Theme
</Button>
```

### Theme Implementation

Themes apply via **CSS custom properties** in `index.css`:

```css
[data-theme="emerald"] {
  --primary: 142 76% 36%; /* emerald-600 */
  --accent: 142 69% 58%; /* emerald-400 */
}

[data-theme="violet"] {
  --primary: 258 90% 66%;
  --accent: 258 90% 80%;
}
```

Applied via DOM:

```typescript
// ThemeProvider sets:
document.documentElement.classList.toggle("dark", mode === "dark");
document.documentElement.dataset.theme = theme;
```

---

## Spacing Scale

**3 levels** for consistent vertical/horizontal spacing:

| Level        | Gap     | Pixels | Use Case                             |
| ------------ | ------- | ------ | ------------------------------------ |
| **compact**  | `gap-2` | 8px    | Icons + text, badges, action buttons |
| **default**  | `gap-4` | 16px   | Content sections, cards, modals      |
| **spacious** | `gap-6` | 24px   | Forms, major page divisions          |

### Layout Component Defaults

```typescript
<VStack>          // gap-4 (default)
<HStack>          // gap-2 (compact), items-center
<Grid>            // gap-4 (default)
<FormStack>       // gap-6 (spacious)
<ChipGroup>       // gap-2 (compact), flex-wrap
```

### Overriding Spacing

```typescript
// Override default spacing
<VStack gap={2}>  // Compact
<VStack gap={6}>  // Spacious

// Or use Tailwind directly when semantic component doesn't fit
<div className="flex flex-col gap-8">  // Extra spacious
```

---

## Layout Components

**Always prefer semantic layout components** over raw Tailwind.

### VStack (Vertical Stack)

```typescript
import { VStack } from '../../shared/components/layout';

<VStack>
  <h1>Title</h1>
  <p>Description</p>
  <Button>Action</Button>
</VStack>

// With custom gap
<VStack gap={2}>

// With alignment
<VStack align="center">

// With additional classes
<VStack className="max-w-md">
```

**Default**: `flex flex-col gap-4`

### HStack (Horizontal Stack)

```typescript
import { HStack } from '../../shared/components/layout';

<HStack>
  <Icon />
  <span>Text</span>
</HStack>

// With spacing between items
<HStack justify="between">
  <span>Left</span>
  <span>Right</span>
</HStack>
```

**Default**: `flex items-center gap-2`

### Grid

```typescript
import { Grid } from '../../shared/components/layout';

<Grid className="sm:grid-cols-2 lg:grid-cols-3">
  <Card />
  <Card />
  <Card />
</Grid>
```

**Default**: `grid gap-4`

### FormStack

```typescript
import { FormStack } from '../../shared/components/layout';

<form>
  <FormStack>
    <FormField ... />
    <FormField ... />
    <Button>Submit</Button>
  </FormStack>
</form>
```

**Default**: `flex flex-col gap-6`

---

## Card Components

**Always use semantic card components** instead of manual styling.

See @frontend-components.md for full card component guide.

**Quick reference**:

```typescript
import { ListItemCard, DataCard, StateCard } from '../../shared/components/cards';

// List items
<ListItemCard interactive>

// Data sections
<DataCard>
  <DataCardHeader title="..." />
  <DataCardContent>...</DataCardContent>
</DataCard>

// Empty/error states
<StateCard>
```

---

## Class Composition with `cn()`

**Always use `cn()` to compose Tailwind classes** to prevent conflicts.

**Location**: `shared/utils/cn.utils.ts`

```typescript
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
```

**Why?** Merges conflicting classes correctly:

```typescript
import { cn } from "../../shared/utils/cn.utils";

// ✅ Correct - twMerge resolves conflicts
cn("px-2 py-1", "px-4"); // → 'py-1 px-4' (px-4 wins)

// ❌ Wrong - both classes applied
clsx("px-2 py-1", "px-4"); // → 'px-2 py-1 px-4' (conflict!)
```

**Usage**:

```typescript
const buttonClasses = cn(
  'px-4 py-2 rounded-md',
  variant === 'primary' && 'bg-primary text-primary-foreground',
  variant === 'secondary' && 'bg-secondary text-secondary-foreground',
  disabled && 'opacity-50 cursor-not-allowed'
);

<button className={buttonClasses}>
```

---

## Responsive Design

### Breakpoints

Tailwind breakpoints (mobile-first):

```typescript
// sm: 640px   - Small tablets
// md: 768px   - Tablets
// lg: 1024px  - Desktops
// xl: 1280px  - Large desktops
// 2xl: 1536px - Extra large screens
```

### Responsive Utilities

```typescript
// Mobile layout
<div className="flex flex-col md:flex-row">

// Responsive spacing
<VStack className="gap-2 md:gap-4">

// Responsive visibility
<div className="hidden md:block">Desktop only</div>
<div className="md:hidden">Mobile only</div>

// Responsive grid
<Grid className="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
```

### Mobile Layout Hook

```typescript
import { useMobileLayout } from '../../shared/hooks/useMobileLayout';

const isMobileLayout = useMobileLayout();

{isMobileLayout ? <MobileNav /> : <DesktopNav />}
```

**Implementation** (checks viewport + pointer type):

```typescript
export const useMobileLayout = () => {
  const isSmallViewport = useMediaQuery("(max-width: 768px)");
  const isCoarsePointer = useMediaQuery("(pointer: coarse)");
  return isSmallViewport || isCoarsePointer;
};
```

---

## Typography

### Text Sizes

```typescript
// Headings
<h1 className="text-4xl font-bold">
<h2 className="text-3xl font-semibold">
<h3 className="text-2xl font-semibold">
<h4 className="text-xl font-semibold">

// Body text
<p className="text-base">         // 16px (default)
<p className="text-sm">           // 14px (small)
<p className="text-xs">           // 12px (extra small)

// Muted text
<span className="text-sm text-muted-foreground">
```

### Font Weights

```typescript
<span className="font-normal">    // 400
<span className="font-medium">    // 500
<span className="font-semibold">  // 600
<span className="font-bold">      // 700
```

---

## Interactive States

### Hover States

```typescript
<Button className="hover:bg-accent hover:text-accent-foreground">

<div className="hover:shadow-md transition-shadow">
```

### Focus States

```typescript
<Input className="focus:ring-2 focus:ring-ring focus:ring-offset-2" />

<Button className="focus-visible:ring-2 focus-visible:ring-ring">
```

### Active/Pressed States

```typescript
<Button className="active:scale-95 transition-transform">
```

### Disabled States

```typescript
<Button disabled className="disabled:opacity-50 disabled:cursor-not-allowed">
```

---

## Shadcn UI Components

**Location**: `shared/components/ui/`

**Always use Shadcn components** for consistent styling.

### Adding New Shadcn Components

```bash
cd frontend
./add_shadcn.sh <component-name>
```

**Example**:

```bash
./add_shadcn.sh tooltip
```

**After adding**:

- Import path is automatically fixed to use `../../utils/cn.utils`
- May need to add dependencies - see @bazel-frontend.md

### Import Pattern

```typescript
import { Button } from "../../shared/components/ui/button";
import { Input } from "../../shared/components/ui/input";
import { Card, CardHeader, CardContent } from "../../shared/components/ui/card";
```

**All Shadcn components** use semantic tokens internally, so they adapt to theme changes automatically.

---

## Dark Mode

### Applying Dark Mode Styles

Use the `dark:` variant:

```typescript
<div className="bg-white dark:bg-gray-900">
<p className="text-gray-900 dark:text-gray-100">
```

**But prefer semantic tokens** which handle dark mode automatically:

```typescript
<div className="bg-background text-foreground">  // Auto-adapts!
```

### Theme-Aware Icons

```typescript
import { Moon, Sun } from 'lucide-react';

const { mode } = useTheme();

{mode === 'dark' ? <Sun /> : <Moon />}
```

---

## Animations & Transitions

### Transition Utilities

```typescript
<div className="transition-all duration-200 ease-in-out">
<div className="transition-opacity duration-300">
<div className="transition-transform duration-150">
```

### Hover Transitions

```typescript
<div className="transform hover:scale-105 transition-transform">
<div className="opacity-70 hover:opacity-100 transition-opacity">
```

### Loading Spinners

Use Shadcn's built-in loading states or create custom spinners:

```typescript
import { Loader2 } from 'lucide-react';

<Loader2 className="h-4 w-4 animate-spin" />
```

---

## Best Practices

### ✅ Do

- Use semantic color tokens (`bg-background`, `text-primary`)
- Use semantic layout components (VStack, HStack, Grid)
- Use semantic card components (ListItemCard, DataCard)
- Compose classes with `cn()` utility
- Follow 3-level spacing scale
- Use Shadcn components where available
- Use responsive variants (`md:`, `lg:`)
- Use `dark:` variant or rely on semantic tokens
- Use `useMobileLayout()` for layout decisions

### ❌ Don't

- Don't hard-code colors (no `bg-blue-500`, use `bg-primary`)
- Don't use raw `<div className="flex flex-col gap-4">` (use `<VStack>`)
- Don't use raw `<div className="border p-4">` (use card components)
- Don't concatenate classes directly (use `cn()`)
- Don't use arbitrary values unless absolutely necessary
- Don't skip semantic tokens for dark mode compatibility
- Don't use `@apply` in CSS (use components instead)

---

## Common Patterns

### Page Header

```typescript
<VStack>
  <HStack justify="between">
    <h1 className="text-3xl font-bold">{title}</h1>
    <Button>{action}</Button>
  </HStack>
  <p className="text-muted-foreground">{description}</p>
</VStack>
```

### Card with Header

```typescript
<DataCard>
  <DataCardHeader
    title="Statistics"
    actions={<Button variant="ghost">Export</Button>}
  />
  <DataCardContent>
    {/* content */}
  </DataCardContent>
</DataCard>
```

### Loading State

```typescript
{isLoading ? (
  <div className="flex items-center justify-center p-8">
    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
  </div>
) : (
  <Content />
)}
```

### Error State

```typescript
<StateCard>
  <VStack align="center" gap={2}>
    <AlertCircle className="h-12 w-12 text-destructive" />
    <h3 className="text-lg font-semibold">Error</h3>
    <p className="text-sm text-muted-foreground">{error.message}</p>
    <Button onClick={retry}>Retry</Button>
  </VStack>
</StateCard>
```

---

## Examples from Codebase

**Theme Provider**: `frontend/src/core/theme/ThemeProvider.tsx`
**Theme Hook Usage**: `frontend/src/core/theme/useTheme.ts`
**Layout Components**: `frontend/src/shared/components/layout/`
**Card Components**: `frontend/src/shared/components/cards/`
**CSS Tokens**: `frontend/src/index.css`
