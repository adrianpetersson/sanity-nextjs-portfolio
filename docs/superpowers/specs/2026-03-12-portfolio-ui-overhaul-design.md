# Portfolio UI Overhaul — Design Spec

## Overview

Redesign the portfolio from a multi-section page with project cards, navbar, alert dialog, and dark mode toggle into a single-page, dark-only, minimal "filing cabinet" archive. The site should show brief personal info then list archived projects in compact expandable rows.

## Design Direction

**Minimal Filing Cabinet** — Numbered rows with left-border accents, tech tags, and expand chevrons. Compact, utilitarian, intentional. Dark-only (#0a0a0a background).

## Page Structure

Single page, no routing. Three sections stacked vertically, all constrained to `max-width: 720px`, centered.

```
┌──────────────────────────────────────┐
│  Hero (logo, name, title, bio, links)│
│──────────────────────────────────────│
│  Archive Header ("Projects" + count) │
│  Archive Row #01  [collapsed]        │
│  Archive Row #02  [expanded]         │
│  Archive Row #03  [collapsed]        │
│  ...                                 │
│──────────────────────────────────────│
│  Footer (name · year | tech credit)  │
└──────────────────────────────────────┘
```

## Section 1: Hero

- **Logo**: Existing `Logo.tsx` component (SVG), rendered at ~48px. No profile photo. Remove the `<Link>` wrapper since this is a single-page site — render the SVG directly.
- **Layout**: Flex row — logo on left, name + title stacked on right. On narrow screens (<480px), stack vertically (logo above name/title).
- **Name**: `Adrian Petersson`, 20px, font-weight 500, color #fafafa, letter-spacing -0.3px. Hardcoded.
- **Title**: `Frontend Developer`, 13px, color #666. Hardcoded.
- **Bio**: 1-2 sentences, 13px, color #888, line-height 1.6, max-width 460px. Hardcoded in the component (not from CMS — the Sanity `about` schema uses blockContent which is overkill for a short string).
- **Links**: GitHub, LinkedIn, Email — 12px, color #525252, underline via `border-bottom: 1px solid #333`. No icons. URLs hardcoded in the component.
- **Animation**: Subtle fade-in on load (Framer Motion, ~300ms).
- **Divider**: 1px line (#1a1a1a) below hero, 32px margin before archive.

## Section 2: Archive List

### Header
- Label "Projects" — 11px, uppercase, letter-spacing 1.5px, color #555.
- Horizontal rule extending to the right.
- Count on the right — "N archived", 11px, color #333.

### Collapsed Row
- **Background**: #161616
- **Left border**: 2px solid #333
- **Content**: Row number (#01, monospace, #444), title (#ccc, 14px), primary tech tag (pill: #444 text, #1a1a1a bg, 1px #222 border), year (#444, 11px), chevron › (#333)
- **Hover**: Background → #1a1a1a, left border → #555
- **Gap between rows**: 1px (background bleed creates subtle separator)

### Expanded Row
- **Trigger**: Click row to toggle. Accordion — only one row open at a time.
- **Header row**: Background #1a1a1a, title brightens to #e5e5e5 font-weight 500, left border → #555, chevron rotates 90° and brightens to #555.
- **Expanded content panel**:
  - Background #131313, top border 1px #1a1a1a.
  - Left padding ~56px (aligns content with title, past the row number).
  - **Description**: From Sanity `description` field. 13px, color #777, line-height 1.6.
  - **Type tag**: Same `type` tag as the collapsed row (ux/frontend/other). Only one tag per project — the Sanity schema has no tags array. Display the `type` value as-is (capitalize for display: "UX", "Frontend", "Other").
  - **Links**: "GitHub →" and "Live →" — 11px, #525252, border-bottom underline. Only shown if URLs exist in Sanity data.
- **Animation**: Framer Motion `AnimatePresence` + `motion.div` with height auto-animation (~200ms).

### Data Mapping (from Sanity `project` schema)
| Sanity Field | Type | Archive Usage | Notes |
|---|---|---|---|
| `title` | string | Row title | |
| `description` | string | Expanded description | |
| `year` | number | Year label | Convert to string for display: `String(year)` |
| `type` | radio (ux/frontend/other) | Type tag pill on row | Capitalize for display |
| `github` | URL | "GitHub →" link in expanded panel | Only render if present |
| `link` | URL | "Live →" link in expanded panel | Only render if present |
| `id` | number | Row number (#01, #02, etc.) | Sort by `id` ascending. Fallback: sort by `year` descending if `id` is missing. Pad to 2 digits. |

## Section 3: Footer

- Divider: 1px line (#1a1a1a).
- Left: "Adrian Petersson · 2026" — 11px, #333.
- Right: "Built with Next.js + Sanity" — 11px, #333.
- Flex row, space-between.

## Color Palette

| Token | Value | Usage |
|---|---|---|
| bg-page | #0a0a0a | Page background |
| bg-surface | #161616 | Row background |
| bg-surface-hover | #1a1a1a | Row hover / expanded header |
| bg-surface-inset | #131313 | Expanded content |
| border-default | #1a1a1a | Dividers, section separators |
| border-subtle | #222 | Tag borders, inner borders |
| border-row | #333 | Row left border (collapsed) |
| border-row-active | #555 | Row left border (expanded/hover) |
| text-primary | #fafafa | Name |
| text-secondary | #e5e5e5 | Expanded title |
| text-body | #ccc | Collapsed title |
| text-muted | #888 | Bio text |
| text-dim | #777 | Expanded description |
| text-subtle | #666 | Job title |
| text-ghost | #555 | Section labels, numbers, active chevrons |
| text-faint | #444 | Tags, year, collapsed chevrons |
| text-footer | #333 | Footer text, archive count |
| link | #525252 | All link text |
| link-underline | #333 | Link underlines |

## Typography

- **Font**: System font stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`). Drop the Heebo Google Font import.
- **Monospace**: System monospace for row numbers.
- **No heading font** — just weight and size variations.

## What Gets Removed

### Components
- `Navbar.tsx` — no navigation needed (single page)
- `HamburgerMenu.tsx` — no mobile nav
- `Switch.tsx` — no dark mode toggle (dark-only)
- `Alert.tsx` — no welcome dialog
- `HeroBanner.tsx` — replaced by new minimal hero
- `ProjectCard.tsx` — replaced by archive rows
- `ProjectSection.tsx` — replaced by archive list
- `StackSection.tsx` — already commented out, remove fully
- `Footer.tsx` — replaced by new minimal footer
- `layout/Layout.tsx` — delete this wrapper. Compose Hero, ArchiveList, and Footer directly in `app/page.tsx`. The `app/layout.tsx` root layout stays but is simplified (just html/body with background color, no Layout wrapper).
- `components/ui/*` — Shadcn UI components (button, card, badge, alert-dialog, navigation-menu). Not needed for the new design.

### Pages & Utilities
- `app/[slug]/page.tsx` — no project detail pages
- `utility/serializer.tsx` — orphaned when detail pages are removed
- `hooks/useDarkMode.ts` — dark-only, no toggle needed

### Styles & Config
- Dark mode CSS variables and toggle logic
- Heebo font import from `app/layout.tsx` and `--font-sans` declaration in `globals.css`
- Existing Shadcn CSS variable system in `globals.css` (`:root` and `.dark` blocks with `--background`, `--card`, `--chart-*`, etc.). The entire `globals.css` will be rewritten with the new color palette, not selectively edited.

### Dependencies (npm uninstall)
- `styled-components` (unused already)
- `react-icons` (no icons in new design)
- `react-hook-form` (unused)
- `@formspree/react` (unused)
- `recharts` (unused)
- `react-intersection-observer` (unused)
- `@sanity/block-content-to-react` (orphaned with detail pages)
- `@radix-ui/react-alert-dialog` (Alert removed)
- `@radix-ui/react-navigation-menu` (Navbar removed)
- `@radix-ui/react-slot` (Shadcn removed)
- `class-variance-authority` (Shadcn removed)
- `tailwindcss-animate` (Shadcn removed)

## What Gets Kept / Reused

- `Logo.tsx` — used in hero (render at ~48px, remove `<Link>` wrapper)
- `logo.svg` asset
- Framer Motion — fade-in on hero, expand/collapse on archive rows
- Sanity client + data fetching — projects still come from CMS
- `cn()` utility from `lib/utils.ts`
- Tailwind CSS (drop styled-components)
- Next.js app router structure

## New Components

| Component | Purpose |
|---|---|
| `Hero.tsx` | Logo, name, title, bio, links |
| `ArchiveList.tsx` | Section header + list of ArchiveRow |
| `ArchiveRow.tsx` | Single project row (collapsed/expanded states) |
| `Footer.tsx` | Minimal footer (rewrite existing) |

## Responsive Behavior

- **Desktop (>720px)**: Centered 720px column, 32px horizontal padding.
- **Tablet/Mobile (<720px)**: Full width with 20px horizontal padding. Archive rows stack the same way — tech tag may wrap below title on very narrow screens. Row number stays visible.
- **Narrow (<480px)**: Hero layout stacks vertically (logo above name/title block). Archive row content may wrap — title + tag on one line, or tag wraps below if needed.

## Animation Spec

| Element | Animation | Duration |
|---|---|---|
| Hero section | Fade in (opacity 0→1, translateY 8→0) | 300ms, ease-out |
| Archive rows | Staggered fade in (50ms delay between rows) | 200ms each |
| Row expand | Height auto-animate + content fade in | 200ms, ease-out |
| Row collapse | Height animate to 0 + content fade out | 150ms, ease-in |
| Chevron rotate | Rotate 0→90° on expand | 200ms |
| Hover states | Background + border color transitions | 150ms |

## Color Implementation

Colors are defined as CSS custom properties in `globals.css` and used via Tailwind arbitrary values or extended theme tokens. Register them in the Tailwind theme in `globals.css` so they can be used as `bg-page`, `text-primary`, etc. rather than inline `bg-[#0a0a0a]` everywhere.

## Accessibility

- Archive rows are interactive: use `<button>` or `role="button"` with `tabIndex={0}`.
- Support Enter/Space to toggle expand/collapse.
- Use `aria-expanded` on each row to communicate state to screen readers.

## Dependency Changes

- **Remove**: See "What Gets Removed > Dependencies" section above for full list.
- **Keep**: `framer-motion`, `next-sanity`, `@sanity-image/url-builder`, `tailwindcss`, `lucide-react` (for chevron icon), `clsx`, `tailwind-merge`.
- **Remove Shadcn/Radix**: Remove all `components/ui/*` files and Radix dependencies. Keep `cn()` utility in `lib/utils.ts` (depends only on `clsx` + `tailwind-merge`).
