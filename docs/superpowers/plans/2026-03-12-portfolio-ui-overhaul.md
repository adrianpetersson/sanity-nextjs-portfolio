# Portfolio UI Overhaul Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the portfolio into a dark-only, single-page "filing cabinet" archive with a minimal hero, accordion project list, and compact footer.

**Architecture:** Single page composed of three components (Hero, ArchiveList, Footer) rendered directly in `app/page.tsx`. No routing, no layout wrapper. Projects fetched from Sanity CMS at the server component level. Archive rows use client-side accordion state with Framer Motion animations.

**Tech Stack:** Next.js 15, React 18, Tailwind CSS v4, Framer Motion, Sanity CMS, TypeScript

**Spec:** `docs/superpowers/specs/2026-03-12-portfolio-ui-overhaul-design.md`

---

## File Map

### Files to Create
| File | Responsibility |
|---|---|
| `types/project.ts` | Shared `Project` interface used by page.tsx and ArchiveList.tsx. |
| `components/Hero.tsx` | Client component. Logo, name, title, bio, links. Fade-in animation. |
| `components/ArchiveList.tsx` | Client component. Section header, renders ArchiveRow for each project. Manages accordion state (which row is expanded). Staggered fade-in. |
| `components/ArchiveRow.tsx` | Client component. Single project row — collapsed/expanded states, click to toggle, chevron rotation, expand animation. |
| `components/Footer.tsx` | Server component. Divider + name/year + tech credit. (Overwrites existing file.) |

### Files to Modify
| File | Changes |
|---|---|
| `app/globals.css` | Full rewrite — new color tokens, system font, dark-only base styles. |
| `app/layout.tsx` | Remove Heebo font, remove Layout wrapper, add bg-page to body. |
| `app/page.tsx` | Rewrite — fetch projects, render Hero + ArchiveList + Footer directly. Fix Project type. |
| `components/Logo.tsx` | Remove `<Link>` wrapper, just render SVG. |
| `utility/animations.ts` | Rewrite with new animation variants (fadeIn, staggerContainer, staggerItem). |

### Files to Delete
| File | Reason |
|---|---|
| `components/Navbar.tsx` | No navigation |
| `components/HamburgerMenu.tsx` | No mobile nav |
| `components/Switch.tsx` | No dark mode toggle |
| `components/Alert.tsx` | No welcome dialog |
| `components/HeroBanner.tsx` | Replaced by Hero.tsx |
| `components/ProjectCard.tsx` | Replaced by ArchiveRow.tsx |
| `components/ProjectSection.tsx` | Replaced by ArchiveList.tsx |
| `components/StackSection.tsx` | Unused |
| `components/ui/button.tsx` | Shadcn removed |
| `components/ui/card.tsx` | Shadcn removed |
| `components/ui/badge.tsx` | Shadcn removed |
| `components/ui/alert-dialog.tsx` | Shadcn removed |
| `components/ui/navigation-menu.tsx` | Shadcn removed |
| `layout/Layout.tsx` | Layout wrapper removed |
| `app/[slug]/page.tsx` | No detail pages |
| `utility/serializer.tsx` | Orphaned with detail pages |
| `hooks/useDarkMode.ts` | Dark-only, no toggle |

---

## Chunk 1: Foundation (cleanup, styles, layout)

### Task 1: Remove unused dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Uninstall unused packages**

```bash
npm uninstall styled-components react-icons react-hook-form @formspree/react recharts react-intersection-observer @sanity/block-content-to-react @radix-ui/react-alert-dialog @radix-ui/react-navigation-menu @radix-ui/react-slot class-variance-authority tailwindcss-animate
```

- [ ] **Step 2: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: remove unused dependencies"
```

---

### Task 2: Delete removed components, pages, and utilities

**Files:**
- Delete: `components/Navbar.tsx`, `components/HamburgerMenu.tsx`, `components/Switch.tsx`, `components/Alert.tsx`, `components/HeroBanner.tsx`, `components/ProjectCard.tsx`, `components/ProjectSection.tsx`, `components/StackSection.tsx`, `components/ui/button.tsx`, `components/ui/card.tsx`, `components/ui/badge.tsx`, `components/ui/alert-dialog.tsx`, `components/ui/navigation-menu.tsx`, `layout/Layout.tsx`, `app/[slug]/page.tsx`, `utility/serializer.tsx`, `hooks/useDarkMode.ts`

- [ ] **Step 1: Delete all removed files**

```bash
rm components/Navbar.tsx components/HamburgerMenu.tsx components/Switch.tsx components/Alert.tsx components/HeroBanner.tsx components/ProjectCard.tsx components/ProjectSection.tsx components/StackSection.tsx
rm components/ui/button.tsx components/ui/card.tsx components/ui/badge.tsx components/ui/alert-dialog.tsx components/ui/navigation-menu.tsx
rm layout/Layout.tsx
rm app/\[slug\]/page.tsx
rm utility/serializer.tsx
rm hooks/useDarkMode.ts
```

- [ ] **Step 2: Remove empty directories**

```bash
rmdir components/ui layout hooks 2>/dev/null; rmdir "app/[slug]" 2>/dev/null; true
```

Note: `utility` dir is kept (still has `animations.ts`).

- [ ] **Step 3: Replace page.tsx with placeholder to fix broken imports**

The deleted components were imported by `app/page.tsx`. Replace it now to keep the repo buildable.

```tsx
export default function Home() {
  return (
    <main className="mx-auto max-w-[720px] px-8 py-14">
      <p className="text-text-muted">Building...</p>
    </main>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: remove old components, pages, and utilities"
```

---

### Task 3: Rewrite globals.css with new color system

**Files:**
- Modify: `app/globals.css` (full rewrite)

- [ ] **Step 1: Replace entire globals.css**

```css
@import "tailwindcss";

@theme {
  /* System font stack */
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
    sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace;

  /* Background */
  --color-page: #0a0a0a;
  --color-surface: #161616;
  --color-surface-hover: #1a1a1a;
  --color-surface-inset: #131313;

  /* Borders */
  --color-border-default: #1a1a1a;
  --color-border-subtle: #222222;
  --color-border-row: #333333;
  --color-border-row-active: #555555;

  /* Text */
  --color-text-primary: #fafafa;
  --color-text-secondary: #e5e5e5;
  --color-text-body: #cccccc;
  --color-text-muted: #888888;
  --color-text-dim: #777777;
  --color-text-subtle: #666666;
  --color-text-ghost: #555555;
  --color-text-faint: #444444;
  --color-text-footer: #333333;

  /* Links */
  --color-link: #525252;
  --color-link-underline: #333333;
}

@layer base {
  html {
    @apply scroll-smooth;
  }

  body {
    @apply bg-page font-sans text-text-body antialiased;
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add app/globals.css
git commit -m "style: rewrite globals.css with dark-only color system"
```

---

### Task 4: Simplify app/layout.tsx

**Files:**
- Modify: `app/layout.tsx`

- [ ] **Step 1: Rewrite layout.tsx**

Remove Heebo font import, remove Layout wrapper. Keep metadata.

```tsx
import "./globals.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  description: "Frontend and UX portfolio of Adrian Petersson",
  title: "Adrian Petersson portfolio",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/layout.tsx
git commit -m "refactor: simplify root layout, remove font and Layout wrapper"
```

---

### Task 5: Update Logo.tsx — remove Link wrapper

**Files:**
- Modify: `components/Logo.tsx`

- [ ] **Step 1: Rewrite Logo.tsx**

Remove `<Link>` wrapper and `next/link` import. Just render the SVG.

```tsx
import React from "react";

import LogoSvg from "../assets/images/logo.svg";

interface LogoProps {
  size: number;
}

export default function Logo({ size }: LogoProps): React.ReactElement {
  return <LogoSvg height={size} width={size} />;
}
```

- [ ] **Step 2: Commit**

```bash
git add components/Logo.tsx
git commit -m "refactor: remove Link wrapper from Logo component"
```

---

### Task 6: Rewrite animation variants

**Files:**
- Modify: `utility/animations.ts`

- [ ] **Step 1: Replace with new animation variants**

```ts
import { Variants } from "framer-motion";

export const fadeIn: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: "easeOut" },
  },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 4 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: "easeOut" },
  },
};
```

- [ ] **Step 2: Commit**

```bash
git add utility/animations.ts
git commit -m "refactor: replace animation variants for filing cabinet design"
```

---

### Task 7: Verify foundation builds

- [ ] **Step 1: Build and verify**

```bash
npm run build
```

Expected: Build succeeds. The color tokens work. No import errors.

---

## Chunk 2: New Components

### Task 8: Create shared Project type

**Files:**
- Create: `types/project.ts`

- [ ] **Step 1: Create types/project.ts**

```ts
export interface Project {
  _id: string;
  description: string;
  github?: string;
  id?: number;
  link?: string;
  title: string;
  type: string;
  year: number;
}
```

- [ ] **Step 2: Commit**

```bash
git add types/project.ts
git commit -m "feat: add shared Project type"
```

---

### Task 9: Create Footer component

**Files:**
- Create: `components/Footer.tsx`

- [ ] **Step 1: Create Footer.tsx**

```tsx
export default function Footer() {
  return (
    <footer className="mx-auto max-w-[720px] px-8 pb-12 max-[720px]:px-5">
      <div className="mb-6 h-px bg-border-default" />
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-text-footer">
          Adrian Petersson &middot; {new Date().getFullYear()}
        </span>
        <span className="text-[11px] text-text-footer">
          Built with Next.js + Sanity
        </span>
      </div>
    </footer>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/Footer.tsx
git commit -m "feat: add minimal Footer component"
```

---

### Task 10: Create Hero component

**Files:**
- Create: `components/Hero.tsx`

- [ ] **Step 1: Create Hero.tsx**

```tsx
"use client";

import { motion } from "framer-motion";

import Logo from "./Logo";
import { fadeIn } from "../utility/animations";

export default function Hero() {
  return (
    <motion.section
      className="mx-auto max-w-[720px] px-8 pt-14 pb-0 max-[720px]:px-5"
      initial="hidden"
      animate="visible"
      variants={fadeIn}
    >
      {/* Profile row */}
      <div className="mb-4 flex items-center gap-4 max-[480px]:flex-col max-[480px]:items-start">
        <Logo size={48} />
        <div>
          <h1 className="text-[20px] font-medium leading-tight tracking-[-0.3px] text-text-primary">
            Adrian Petersson
          </h1>
          <p className="mt-0.5 text-[13px] leading-tight text-text-subtle">
            Frontend Developer
          </p>
        </div>
      </div>

      {/* Bio */}
      <p className="mb-4 max-w-[460px] text-[13px] leading-[1.6] text-text-muted">
        Building things for the web. Focused on React, TypeScript, and making
        interfaces that feel right.
      </p>

      {/* Links */}
      <div className="flex gap-5">
        <a
          href="https://github.com/adrianpetersson"
          target="_blank"
          rel="noopener noreferrer"
          className="border-b border-link-underline pb-px text-[12px] text-link transition-colors duration-150 hover:text-text-muted"
        >
          GitHub
        </a>
        <a
          href="https://linkedin.com/in/adrianpetersson"
          target="_blank"
          rel="noopener noreferrer"
          className="border-b border-link-underline pb-px text-[12px] text-link transition-colors duration-150 hover:text-text-muted"
        >
          LinkedIn
        </a>
        <a
          href="mailto:adrian@example.com"
          className="border-b border-link-underline pb-px text-[12px] text-link transition-colors duration-150 hover:text-text-muted"
        >
          Email
        </a>
      </div>

      {/* Divider */}
      <div className="mt-10 h-px bg-border-default" />
    </motion.section>
  );
}
```

Note: The GitHub, LinkedIn, and Email URLs are placeholders — the implementer should replace them with the real URLs.

- [ ] **Step 2: Commit**

```bash
git add components/Hero.tsx
git commit -m "feat: add Hero component with logo, bio, and links"
```

---

### Task 11: Create ArchiveRow component

**Files:**
- Create: `components/ArchiveRow.tsx`

- [ ] **Step 1: Create ArchiveRow.tsx**

```tsx
"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight } from "lucide-react";

import { cn } from "../lib/utils";

interface ArchiveRowProps {
  description: string;
  github?: string;
  index: number;
  isExpanded: boolean;
  link?: string;
  onToggle: () => void;
  title: string;
  type: string;
  year: number;
}

function capitalizeType(type: string): string {
  if (type === "ux") return "UX";
  return type.charAt(0).toUpperCase() + type.slice(1);
}

export default function ArchiveRow({
  description,
  github,
  index,
  isExpanded,
  link,
  onToggle,
  title,
  type,
  year,
}: ArchiveRowProps) {
  const rowNumber = `#${String(index).padStart(2, "0")}`;

  return (
    <div
      className={cn(
        "border-l-2 transition-colors duration-150",
        isExpanded ? "border-border-row-active" : "border-border-row",
      )}
    >
      <button
        onClick={onToggle}
        aria-expanded={isExpanded}
        className={cn(
          "flex w-full cursor-pointer items-center justify-between px-[18px] py-[14px] text-left transition-colors duration-150",
          isExpanded
            ? "bg-surface-hover"
            : "bg-surface hover:bg-surface-hover hover:border-l-border-row-active",
        )}
      >
        <div className="flex items-center gap-3.5">
          <span className="min-w-[28px] font-mono text-[12px] text-text-faint">
            {rowNumber}
          </span>
          <span
            className={cn(
              "text-[14px]",
              isExpanded
                ? "font-medium text-text-secondary"
                : "text-text-body",
            )}
          >
            {title}
          </span>
          <span className="rounded-[3px] border border-border-subtle bg-surface-hover px-2 py-px text-[10px] text-text-faint">
            {capitalizeType(type)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-text-faint">
            {String(year)}
          </span>
          <ChevronRight
            size={14}
            className={cn(
              "transition-transform duration-200",
              isExpanded
                ? "rotate-90 text-text-ghost"
                : "text-text-footer",
            )}
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.15, ease: "easeIn" } }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-border-default bg-surface-inset py-4 pr-[18px] pl-[56px]">
              <p className="mb-3.5 text-[13px] leading-[1.6] text-text-dim">
                {description}
              </p>

              <div className="mb-3.5">
                <span className="rounded-[3px] border border-border-subtle bg-surface-hover px-2 py-px text-[10px] text-text-faint">
                  {capitalizeType(type)}
                </span>
              </div>

              {(github || link) && (
                <div className="flex gap-4">
                  {github && (
                    <a
                      href={github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border-b border-link-underline pb-px text-[11px] text-link transition-colors duration-150 hover:text-text-muted"
                    >
                      GitHub &rarr;
                    </a>
                  )}
                  {link && (
                    <a
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border-b border-link-underline pb-px text-[11px] text-link transition-colors duration-150 hover:text-text-muted"
                    >
                      Live &rarr;
                    </a>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/ArchiveRow.tsx
git commit -m "feat: add ArchiveRow component with expand/collapse"
```

---

### Task 12: Create ArchiveList component

**Files:**
- Create: `components/ArchiveList.tsx`

- [ ] **Step 1: Create ArchiveList.tsx**

```tsx
"use client";

import { useState } from "react";
import { motion } from "framer-motion";

import ArchiveRow from "./ArchiveRow";
import { staggerContainer, staggerItem } from "../utility/animations";
import { type Project } from "@/types/project";

interface ArchiveListProps {
  projects: Project[];
}

export default function ArchiveList({ projects }: ArchiveListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const sorted = [...projects].sort((a, b) => {
    if (a.id != null && b.id != null) return a.id - b.id;
    if (a.id != null) return -1;
    if (b.id != null) return 1;
    return (b.year ?? 0) - (a.year ?? 0);
  });

  return (
    <section className="mx-auto max-w-[720px] px-8 pt-8 pb-12 max-[720px]:px-5">
      {/* Header */}
      <div className="mb-5 flex items-center gap-2.5">
        <span className="text-[11px] font-medium uppercase tracking-[1.5px] text-text-ghost">
          Projects
        </span>
        <div className="h-px flex-1 bg-border-default" />
        <span className="text-[11px] text-text-footer">
          {sorted.length} archived
        </span>
      </div>

      {/* Rows */}
      <motion.div
        className="flex flex-col gap-px"
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
      >
        {sorted.map((project, i) => (
          <motion.div key={project._id} variants={staggerItem}>
            <ArchiveRow
              title={project.title}
              description={project.description}
              type={project.type}
              year={project.year}
              github={project.github}
              link={project.link}
              index={project.id ?? i + 1}
              isExpanded={expandedId === project._id}
              onToggle={() =>
                setExpandedId(
                  expandedId === project._id ? null : project._id,
                )
              }
            />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/ArchiveList.tsx
git commit -m "feat: add ArchiveList component with accordion state"
```

---

## Chunk 3: Wire Up & Verify

### Task 13: Rewrite app/page.tsx

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Rewrite page.tsx**

```tsx
import { sanityClient } from "@/sanity";
import ArchiveList from "@/components/ArchiveList";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import { type Project } from "@/types/project";

export default async function Home() {
  const projects: Project[] = await sanityClient.fetch(
    '*[_type == "project"]{ _id, title, description, type, year, github, link, id }',
  );

  return (
    <main>
      <Hero />
      <ArchiveList projects={projects} />
      <Footer />
    </main>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/page.tsx
git commit -m "feat: wire up new page with Hero, ArchiveList, and Footer"
```

---

### Task 14: Build and visual verification

- [ ] **Step 1: Build**

```bash
npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 2: Run dev server and visually verify**

```bash
npm run dev
```

Open http://localhost:3000 and verify:
- Dark background (#0a0a0a)
- Hero shows logo, name, title, bio, links
- Archive list shows project rows from Sanity
- Clicking a row expands it (accordion)
- Footer shows at the bottom
- Responsive: narrow the browser to test <480px hero stacking

- [ ] **Step 3: Run linter**

```bash
npm run lint
```

Fix any lint issues if they arise.

- [ ] **Step 4: Final commit (if lint fixes needed)**

```bash
git add -A
git commit -m "fix: resolve lint issues"
```

---

### Task 15: Clean up components.json and any orphaned config

- [ ] **Step 1: Check if components.json is still needed**

Since all Shadcn components are removed, `components.json` is no longer needed.

```bash
rm components.json
```

- [ ] **Step 2: Check for any other orphaned files**

```bash
# Check if assets/images/Heroimage.webp is still referenced anywhere
grep -r "Heroimage" app/ components/ --include="*.tsx" --include="*.ts" || echo "Not referenced — safe to delete"
```

If not referenced, delete it:
```bash
rm assets/images/Heroimage.webp
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: remove orphaned config and assets"
```

---

### Task 16: Final build verification

- [ ] **Step 1: Clean build**

```bash
rm -rf .next && npm run build
```

Expected: Clean build with no errors and no warnings about missing modules.

- [ ] **Step 2: Commit any remaining changes**

Only if there are changes from the build step:

```bash
git add -A
git commit -m "chore: final cleanup after build verification"
```
