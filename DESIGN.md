# DESIGN.md — Tactile Minimalist UI Design System

> **Design Language:** Modern Minimalist, Surface-Layered, Micro-Tactile (*Skeuomorphic-Lite* / *Specular Rim Lighting*).
> Inspired by the **Google Antigravity** desktop workspace aesthetic: crisp rounded surfaces, top-down directional lighting, recessed tracks, and subtly elevated interactive pills.

---

## 1. Core Visual Principles

1. **Top-Down Directional Light (`180deg`):**
   Light always comes from the top. Surfaces that pop outward (*elevated*) catch a crisp `1px` specular highlight along their top edge and cast a soft shadow below. Surfaces that sink inward (*recessed*) catch an inner shadow along their top edge.
2. **Recessed vs. Elevated Depth:**
   - **Recessed (Tracks, Wells, Inputs):** Sunk into the background using darker surface fills + `inset` top shadows.
   - **Elevated (Selected Pills, Active Buttons, Cards, Popovers):** Raised above the surface using lighter fills + top `inset` highlight + bottom drop shadow.
3. **Hairline Translucent Borders:**
   Avoid harsh opaque borders. Use low-opacity white (Dark Mode) or black (Light Mode) borders (`0.06`–`0.14` alpha) so edges feel like thin glass rims (*glassy hairline*) rather than heavy strokes.
4. **Restrained Color & High Legibility:**
   Neutral monochrome surfaces do 95% of the structural work; accent colors are reserved for primary actions, focus rings, and status indicators.

---

## 2. Typography

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--font-sans` | `'Google Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif` | Primary UI & body text |
| `--font-mono` | `'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, monospace` | Code, shortcuts, technical values |
| `--text-xs` | `0.75rem` (`12px`) / `1.4` | Captions, badges, keyboard hints |
| `--text-sm` | `0.875rem` (`14px`) / `1.45` | Controls, segmented options, sidebar items |
| `--text-base` | `0.9375rem` (`15px`) / `1.5` | Chat messages, body prose |
| `--text-lg` | `1.125rem` (`18px`) / `1.35` | Section headers, card titles |
| `--weight-regular` | `400` | Body text, unselected labels |
| `--weight-medium` | `500` | Selected pills, buttons, nav items |
| `--weight-semibold` | `600` | Headings, emphasis |

---

## 3. Shape, Radius & Spacing

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--radius-sm` | `6px` | Small icon buttons, badges, kbd tags |
| `--radius-md` | `10px` | Inputs, dropdown menus, list items |
| `--radius-lg` | `14px` | Cards, panels, modals |
| `--radius-xl` | `18px` | Main workspace canvas, side panels |
| `--radius-pill` | `9999px` | Segmented controls, pills, dropdown triggers, chips |
| `--space-1` | `4px` | Tight gaps, segmented track padding (`3px`–`4px`) |
| `--space-2` | `8px` | Icon-to-label gap, compact padding |
| `--space-3` | `12px` | Standard control horizontal padding |
| `--space-4` | `16px` | Card padding, section spacing |
| `--space-6` | `24px` | Layout gutters |

---

## 4. Color & Elevation Tokens (Dark Mode & Light Mode)

### 4.1 Dark Mode (Default — *Onyx* Aesthetic)

| Category | Token | Value | Purpose |
| :--- | :--- | :--- | :--- |
| **Backgrounds** | `--bg-app` | `#0b0b0c` | Continuous app shell / sidebar / titlebar |
| | `--bg-surface` | `#121214` | Main card / conversation canvas |
| | `--bg-surface-elevated` | `#1b1b1e` | Popovers, floating panels, hover cards |
| | `--bg-track` | `#0e0e10` | Recessed track / well (segmented parent, input well) |
| | `--bg-thumb` | `#232327` | Selected pill / elevated interactive surface |
| | `--bg-thumb-hover` | `#2a2a2f` | Hovered elevated surface |
| **Text** | `--text-primary` | `#f4f4f6` | Active labels, headings, primary copy |
| | `--text-secondary` | `#a1a1aa` | Unselected options, secondary labels |
| | `--text-muted` | `#71717a` | Placeholders, disabled text, timestamps |
| **Borders** | `--border-hairline` | `rgba(255, 255, 255, 0.06)` | Outer track border, subtle dividers |
| | `--border-elevated` | `rgba(255, 255, 255, 0.09)` | Elevated pill / card perimeter |
| | `--border-specular` | `rgba(255, 255, 255, 0.14)` | Top-edge glass highlight on elevated elements |
| **Shadows** | `--shadow-recessed` | `inset 0 1px 2px rgba(0, 0, 0, 0.65), inset 0 0 0 1px rgba(255, 255, 255, 0.04)` | Hollowed-in track effect |
| | `--shadow-elevated` | `inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 1px 2px rgba(0, 0, 0, 0.55), 0 2px 6px rgba(0, 0, 0, 0.35)` | Popped-out 3D pill (bright top + dark bottom) |
| | `--shadow-card` | `inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 4px 20px rgba(0, 0, 0, 0.45)` | Workspace cards & floating menus |
| **Accent** | `--accent` | `#8ab4f8` | Primary focus, active indicator |
| | `--accent-ring` | `rgba(138, 180, 248, 0.35)` | Focus-visible outer ring |

### 4.2 Light Mode

| Category | Token | Value | Purpose |
| :--- | :--- | :--- | :--- |
| **Backgrounds** | `--bg-app` | `#f3f4f6` | Continuous app shell / sidebar / titlebar |
| | `--bg-surface` | `#ffffff` | Main card / conversation canvas |
| | `--bg-surface-elevated` | `#ffffff` | Popovers, floating panels |
| | `--bg-track` | `#e7e8ec` | Recessed track / well (segmented parent, input well) |
| | `--bg-thumb` | `#ffffff` | Selected pill / elevated interactive surface |
| | `--bg-thumb-hover` | `#fafafa` | Hovered elevated surface |
| **Text** | `--text-primary` | `#111827` | Active labels, headings, primary copy |
| | `--text-secondary` | `#52525b` | Unselected options, secondary labels |
| | `--text-muted` | `#9ca3af` | Placeholders, disabled text, timestamps |
| **Borders** | `--border-hairline` | `rgba(0, 0, 0, 0.07)` | Outer track border, subtle dividers |
| | `--border-elevated` | `rgba(0, 0, 0, 0.08)` | Elevated pill / card perimeter |
| | `--border-specular` | `rgba(255, 255, 255, 0.90)` | Top-edge crisp highlight on elevated elements |
| **Shadows** | `--shadow-recessed` | `inset 0 1px 2px rgba(0, 0, 0, 0.10), inset 0 1px 1px rgba(0, 0, 0, 0.06)` | Hollowed-in track effect |
| | `--shadow-elevated` | `inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 1px 2px rgba(0, 0, 0, 0.12), 0 2px 4px rgba(0, 0, 0, 0.06)` | Popped-out 3D pill (bright top + soft shadow bottom) |
| | `--shadow-card` | `inset 0 1px 0 rgba(255, 255, 255, 0.8), 0 4px 16px rgba(0, 0, 0, 0.08)` | Workspace cards & floating menus |
| **Accent** | `--accent` | `#1a73e8` | Primary focus, active indicator |
| | `--accent-ring` | `rgba(26, 115, 232, 0.25)` | Focus-visible outer ring |

---

## 5. Complete CSS Token Block

```css
:root,
[data-theme="dark"] {
  --font-sans: 'Google Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;

  --bg-app: #0b0b0c;
  --bg-surface: #121214;
  --bg-surface-elevated: #1b1b1e;
  --bg-track: #0e0e10;
  --bg-thumb: #232327;
  --bg-thumb-hover: #2a2a2f;

  --text-primary: #f4f4f6;
  --text-secondary: #a1a1aa;
  --text-muted: #71717a;

  --border-hairline: rgba(255, 255, 255, 0.06);
  --border-elevated: rgba(255, 255, 255, 0.09);
  --border-specular: rgba(255, 255, 255, 0.14);

  --shadow-recessed:
    inset 0 1px 2px rgba(0, 0, 0, 0.65),
    inset 0 0 0 1px rgba(255, 255, 255, 0.04);

  --shadow-elevated:
    inset 0 1px 0 var(--border-specular),
    0 1px 2px rgba(0, 0, 0, 0.55),
    0 2px 6px rgba(0, 0, 0, 0.35);

  --shadow-card:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 4px 20px rgba(0, 0, 0, 0.45);

  --accent: #8ab4f8;
  --accent-ring: rgba(138, 180, 248, 0.35);
}

[data-theme="light"] {
  --bg-app: #f3f4f6;
  --bg-surface: #ffffff;
  --bg-surface-elevated: #ffffff;
  --bg-track: #e7e8ec;
  --bg-thumb: #ffffff;
  --bg-thumb-hover: #fafafa;

  --text-primary: #111827;
  --text-secondary: #52525b;
  --text-muted: #9ca3af;

  --border-hairline: rgba(0, 0, 0, 0.07);
  --border-elevated: rgba(0, 0, 0, 0.08);
  --border-specular: rgba(255, 255, 255, 0.90);

  --shadow-recessed:
    inset 0 1px 2px rgba(0, 0, 0, 0.10),
    inset 0 1px 1px rgba(0, 0, 0, 0.06);

  --shadow-elevated:
    inset 0 1px 0 var(--border-specular),
    0 1px 2px rgba(0, 0, 0, 0.12),
    0 2px 4px rgba(0, 0, 0, 0.06);

  --shadow-card:
    inset 0 1px 0 rgba(255, 255, 255, 0.80),
    0 4px 16px rgba(0, 0, 0, 0.08);

  --accent: #1a73e8;
  --accent-ring: rgba(26, 115, 232, 0.25);
}
```

---

## 6. Component Specifications

### 6.1 Segmented Button (Text & Icon Theme Selector)

Used for binary/multi-option toggles (e.g., `Default | Verbose`, `Default | Strong`, or Theme Selector `System | Light | Dark`).

* **Parent Track (`.segmented-track`):**
  * Must look **recessed / hollowed into the surface** using `--bg-track` + `--shadow-recessed`.
  * Outer perimeter has a hairline border (`--border-hairline`) and `border-radius: 9999px`.
  * Inner padding: `3px` so the selected pill sits cleanly inside the well.
* **Unselected Option (`.segmented-item`):**
  * Transparent background, `--text-secondary` color, `font-weight: 400`.
  * Subtle hover shifts text to `--text-primary` without raising the pill.
* **Selected Option (`.segmented-item[aria-selected="true"]`):**
  * Must look **elevated / popped upward** above the recessed track using `--bg-thumb` + `--shadow-elevated` + `1px solid var(--border-elevated)`.
  * Top edge catches `--border-specular` (bright `1px` glass rim), bottom edge casts a dark drop shadow.
  * Text switches to `--text-primary` with `font-weight: 500`.

```css
.segmented-track {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 9999px;
  background: var(--bg-track);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-recessed);
}

.segmented-item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 28px;
  padding: 0 12px;
  border-radius: 9999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 400;
  cursor: pointer;
  transition: color 150ms ease, background-color 150ms ease, box-shadow 150ms ease;
}

.segmented-item:hover:not([aria-selected="true"]) {
  color: var(--text-primary);
}

.segmented-item[aria-selected="true"] {
  background: var(--bg-thumb);
  color: var(--text-primary);
  font-weight: 500;
  border-color: var(--border-elevated);
  box-shadow: var(--shadow-elevated);
}

/* Icon-only variant (e.g., System / Light / Dark theme selector) */
.segmented-item--icon {
  width: 32px;
  padding: 0;
}
```

---

### 6.2 Dropdown / Picker Pill (e.g., `Google Sans v`)

* Uses `--bg-thumb` (or `--bg-surface-elevated`) with `border-radius: 9999px`, `1px solid var(--border-elevated)`, and `--shadow-elevated` so it feels tactile and clickable.
* On `:hover`, transitions smoothly to `--bg-thumb-hover`.
* On `:focus-visible`, adds `0 0 0 2px var(--accent-ring)`.

```css
.picker-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 12px 0 14px;
  border-radius: 9999px;
  background: var(--bg-thumb);
  border: 1px solid var(--border-elevated);
  box-shadow: var(--shadow-elevated);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 400;
  cursor: pointer;
  transition: background-color 150ms ease, box-shadow 150ms ease;
}

.picker-pill:hover {
  background: var(--bg-thumb-hover);
}

.picker-pill:focus-visible {
  outline: none;
  box-shadow: var(--shadow-elevated), 0 0 0 2px var(--accent-ring);
}
```

---

### 6.3 Action Buttons

| Variant | Background | Border & Shadow | Usage |
| :--- | :--- | :--- | :--- |
| **Tactile Secondary** | `--bg-thumb` | `1px solid var(--border-elevated)` + `--shadow-elevated` | Standard desktop actions, modal buttons |
| **Ghost / Subtle** | `transparent` (hover: `rgba(128,128,128,0.12)`) | None | Sidebar items, toolbar icon buttons |
| **Primary Accent** | `--accent` | `inset 0 1px 0 rgba(255,255,255,0.25)` + drop shadow | Confirm, Save, Submit |

---

### 6.4 Cards & Workspace Panels

* Main panels sit on `--bg-app` as `--bg-surface` cards with `border-radius: 14px`–`18px`, `1px solid var(--border-hairline)`, and a subtle top-edge `inset 0 1px 0` highlight (`--shadow-card` for floating popovers).
* Settings rows inside cards are separated by `1px solid var(--border-hairline)`.

---

## 7. Motion & Interaction Guidelines

* **Timing:** Fast and crisp (`120ms`–`180ms` with `cubic-bezier(0.2, 0, 0, 1)`).
* **Press Feedback:** On `:active`, slightly compress elevation (`transform: translateY(0.5px)` or reduce bottom shadow) to reinforce the physical tactile feel.
* **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` by disabling transform transitions while keeping color/opacity state changes instant.
