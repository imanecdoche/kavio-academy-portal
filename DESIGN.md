---
version: "alpha"
name: KAVIO Academy Portal — Warm Editorial Precision
description: Single source of truth for KAVIO Academy Student, Parent, and Desktop Admin visual identity.
colors:
  primary: "#0F294A"
  on-primary: "#FFFFFF"
  secondary: "#4B5563"
  on-secondary: "#FFFFFF"
  tertiary: "#0F766E"
  on-tertiary: "#FFFFFF"
  accent: "#1D4ED8"
  on-accent: "#FFFFFF"
  neutral: "#F7F6F2"
  surface: "#FFFFFF"
  surface-muted: "#EFECE6"
  on-surface: "#111827"
  border: "#E5E1D8"
  danger: "#B91C1C"
typography:
  display:
    fontFamily: Instrument Sans
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 1.25
  h1:
    fontFamily: Instrument Sans
    fontSize: 1.125rem
    fontWeight: 700
    lineHeight: 1.33
  h2:
    fontFamily: Instrument Sans
    fontSize: 1rem
    fontWeight: 700
    lineHeight: 1.5
  body-md:
    fontFamily: Instrument Sans
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.43
  caption:
    fontFamily: Instrument Sans
    fontSize: 0.75rem
    fontWeight: 500
    lineHeight: 1.33
rounded:
  sm: 8px
  md: 12px
  lg: 16px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
components:
  app-canvas:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: 12px
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.md}"
    padding: 12px
  button-secondary:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: 12px
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: 12px
  input-field:
    backgroundColor: "{colors.border}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: 12px
  card-surface:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: 16px
---

## Overview

KAVIO Academy Portal adopts **Warm Editorial Precision**: calm warm-stone paper surfaces paired with crisp `#FFFFFF` cards, measured 1px `#E5E1D8` structural lines, controlled Deep Navy (`#0F294A`) authority, and zero decorative templates or AI-slop embellishments.

## Colors

- **Warm Paper Canvas (`#F7F6F2`):** Primary background canvas across mobile PWA, desktop backdrop, and admin workspace.
- **Crisp Surface (`#FFFFFF`) & Muted Stone (`#EFECE6`):** Cards use solid white `#FFFFFF`; form fields, segmented tracks, and hover wells use `#EFECE6`.
- **Deep KAVIO Navy (`#0F294A`) & Deep Cobalt (`#1D4ED8`):** Reserved exclusively for primary brand emphasis and interactive CTAs.
- **Forest Teal (`#0F766E`) & Editorial Crimson (`#B91C1C`):** Semantic indicators for completion/success and rejection/destructive actions.

## Typography

- **Instrument Sans** (SIL Open Font License 1.1) provides crisp geometric clarity at both compact 12px metadata and 24px editorial titles.
- Numeric stats, session counts, dates, and Rupiah amounts always use `tabular-nums` and `whitespace-nowrap`.

## Layout

- **8-Point Grid System:** All padding, gaps, heights, and margins snap strictly to multiples of `4px` / `8px` (`4, 8, 12, 16, 24, 32, 40, 48, 64`).
- **Mobile Shell (`< 640px` & Desktop Preview):** Centered crisp shell (`max-w-[430px]`) floating cleanly on `#F7F6F2` stone without fake dark CSS-grid phone mockups.
- **Desktop Admin (`/admin`):** Full-viewport workspace (`240px` fixed sidebar + fluid main area) with `overflow-x-auto` tables.

## Elevation & Depth

- Flat architectural hierarchy built from tonal contrast (`#F7F6F2` vs `#FFFFFF` vs `#EFECE6`) and `1px solid #E5E1D8` hairline borders.
- No heavy drop shadows, neon glows, toy 3D `border-b-[4px]` push-buttons, or `backdrop-blur-*` glassmorphism.

## Shapes

- Unified disciplined radii: `8px` for controls/chips, `12px` for inputs/buttons/rows, `16px` for cards/modals/drawers.
- Bottom drawers on mobile anchor cleanly at `rounded-t-[16px]` with no synthetic drag pill bars.

## Motion & Micro-interaction

- Subtle, hardware-accelerated transitions (`160ms–220ms`, `cubic-bezier(0.22, 1, 0.36, 1)`), `:active` press scale `0.98`, and graceful enter/exit lifecycles for drawers and modals.

## Voice & Content Strategy

- Clear, direct Indonesian academic copy: concise labels, zero decorative emojis, zero unsolicited info/disclaimer banners, and session-ordered titles (`Sesi XX: ...`).

## Components

- **Icons:** Optical-grid 16px/20px `@hairline/icons` with outline/solid `active` toggle states for navigation and controls (`lucide-react` retained only where specialized glyphs are needed, matching clean `1.75` stroke).
- **Controls:** Custom editorial dropdown select (`CustomSelect`) and clean solid-dimmed dialogs (`bg-black/50`) without native browser `<select>` or native `alert()`/`confirm()`.

## Do's and Don'ts

- **Do:** Keep surfaces flat, spacing consistent on the 8pt grid, numbers `tabular-nums whitespace-nowrap`, and actions crisp.
- **Don't:** Add `backdrop-blur`, status bullet dots (`w-2 h-2 rounded-full`), colored icon wrapper boxes, 3D `border-b-[4px]` borders, gradient buttons, or unrequested pill tags.
