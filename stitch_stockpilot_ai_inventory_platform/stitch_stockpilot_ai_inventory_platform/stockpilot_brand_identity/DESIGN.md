---
name: StockPilot Brand Identity
colors:
  surface: '#f8faf6'
  surface-dim: '#d8dbd7'
  surface-bright: '#f8faf6'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f1'
  surface-container: '#eceeeb'
  surface-container-high: '#e7e9e5'
  surface-container-highest: '#e1e3e0'
  on-surface: '#191c1b'
  on-surface-variant: '#404944'
  inverse-surface: '#2e312f'
  inverse-on-surface: '#eff1ee'
  outline: '#707974'
  outline-variant: '#bfc9c3'
  surface-tint: '#2b6954'
  primary: '#003527'
  on-primary: '#ffffff'
  primary-container: '#064e3b'
  on-primary-container: '#80bea6'
  inverse-primary: '#95d3ba'
  secondary: '#545f73'
  on-secondary: '#ffffff'
  secondary-container: '#d5e0f8'
  on-secondary-container: '#586377'
  tertiary: '#4f1f19'
  on-tertiary: '#ffffff'
  tertiary-container: '#6b342d'
  on-tertiary-container: '#ea9e93'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#b0f0d6'
  primary-fixed-dim: '#95d3ba'
  on-primary-fixed: '#002117'
  on-primary-fixed-variant: '#0b513d'
  secondary-fixed: '#d8e3fb'
  secondary-fixed-dim: '#bcc7de'
  on-secondary-fixed: '#111c2d'
  on-secondary-fixed-variant: '#3c475a'
  tertiary-fixed: '#ffdad5'
  tertiary-fixed-dim: '#ffb4a9'
  on-tertiary-fixed: '#380d08'
  on-tertiary-fixed-variant: '#6e372f'
  background: '#f8faf6'
  on-background: '#191c1b'
  surface-variant: '#e1e3e0'
typography:
  display-lg:
    fontFamily: Geist
    fontSize: 48px
    fontWeight: '600'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Geist
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Geist
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Geist
    fontSize: 24px
    fontWeight: '500'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Geist
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
  body-lg:
    fontFamily: Geist
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Geist
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  code:
    fontFamily: jetbrainsMono
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  container-max: 1440px
  gutter: 24px
---

## Brand & Style
This design system is built for **StockPilot**, an AI-assisted inventory platform that balances high-utility operational power with a premium, executive aesthetic. The brand personality is authoritative yet approachable—think of it as a "high-performance cockpit" for supply chain managers.

The visual direction draws heavily from **Corporate / Modern** and **Minimalist** movements, specifically inspired by the precision of Linear and the fluid elegance of Stripe. It emphasizes clarity, speed, and reliability. We avoid unnecessary decorative elements, opting instead for generous whitespace, micro-interactions, and a sophisticated layering system that guides the user’s eye toward actionable data insights.

The emotional response should be one of **total control and confidence**. The UI stays out of the way until needed, providing a calm environment for managing complex logistical workflows.

## Colors
The palette is rooted in **Deep Emerald Green**, signaling stability, growth, and financial health. This is paired with **Dark Slate** for structural elements and primary typography to maintain a grounded, professional feel.

**Amber/Gold** is used sparingly as an accent to draw attention to AI-driven insights or high-priority warnings without causing alarm. The background is a crisp **Off-White**, which provides enough contrast to allow for subtle "layered" surfaces using pure white and very light gray borders.

**Color Application:**
- **Primary:** Actions, active states, and brand-heavy components.
- **Secondary:** Navigation backgrounds, secondary text, and iconography.
- **Accent:** Highlighting "Smart Suggestions" and forecasted alerts.
- **Surface:** White (#FFFFFF) is used for cards and inputs to "pop" against the Light Gray background.

## Typography
**Geist** is the sole typeface for this design system, chosen for its technical precision and modern "developer-tool" aesthetic. It excels in data-dense environments where legibility of numbers and labels is paramount.

- **Scale:** We utilize a tight typographic scale to keep the dashboard compact but readable.
- **Hierarchy:** Headlines use semi-bold weights with negative letter spacing for a "premium" feel.
- **Data:** For SKU numbers or technical IDs, we use a monospaced variant to ensure alignment and character distinction.
- **Labels:** Small labels use uppercase with tracking for better scannability in dense sidebar or table headers.

## Layout & Spacing
The design system follows a **Fixed-Fluid hybrid** grid. The side navigation is fixed at 280px (collapsible to 64px), while the main content area occupies the remaining width up to a maximum container size of 1440px to prevent excessive line lengths on ultra-wide monitors.

**Grid System:**
- **Desktop (12 columns):** 24px gutters, 32px outer margins.
- **Tablet (8 columns):** 16px gutters, 24px outer margins.
- **Mobile (4 columns):** 16px gutters, 16px outer margins.

We employ an **8px base unit** for all spacing. Content blocks are separated by 32px (`xl`) or 48px (`2xl`) to ensure a sense of "premium breathability," preventing the operational data from feeling cluttered.

## Elevation & Depth
Depth is created through **Tonal Layering** and **Ambient Shadows**, avoiding heavy borders where possible.

1.  **Level 0 (Background):** `#F8FAFC`. The canvas.
2.  **Level 1 (Cards/Tables):** White background, 1px border (`#E2E8F0`), and a very soft, diffused shadow (`0 1px 3px rgba(0,0,0,0.05)`).
3.  **Level 2 (Popovers/Dropdowns):** White background, 1px border (`#E2E8F0`), and a larger shadow (`0 10px 15px -3px rgba(0,0,0,0.1)`).
4.  **Level 3 (Modals):** High elevation, `0 20px 25px -5px rgba(0,0,0,0.1)`.

**Glassmorphism** is applied specifically to sticky headers and sidebar backgrounds (using a subtle backdrop blur of 12px) to maintain context and a sense of "lightness" as the user scrolls.

## Shapes
The shape language is **Rounded**, conveying modern accessibility.

- **Small elements (Inputs, Buttons, Badges):** 8px (`rounded-md`).
- **Standard containers (Cards, KPI blocks, Tables):** 12px (`rounded-lg`).
- **Large containers (Modals, Feature Hero blocks):** 16px (`rounded-xl`).

Strict adherence to these radii creates a cohesive, "smooth" interface that softens the industrial nature of inventory management.

## Components

### Buttons
- **Primary:** Solid Deep Emerald Green with white text. 8px radius. High-contrast, no shadow.
- **Secondary:** White background, 1px Slate border, Slate text.
- **Ghost:** No border or background, Emerald text. Used for less prominent actions.

### KPI Cards
Cards feature a white background, 12px radius, and a subtle 1px border. They must include:
- A clear headline (Label-sm).
- A large value (Headline-lg).
- A secondary "Trend" indicator (e.g., "+12% vs last month") using Status colors.
- A simplified **Sparkline** (Emerald for positive, Rose for negative) at the bottom or side.

### High-Fidelity Tables
- **Header:** Light gray background (#F1F5F9), uppercase bold labels, 40px height.
- **Rows:** 56px height, subtle hover state (#F8FAFC), 1px bottom border.
- **Cells:** Use Body-sm. SKU numbers should use a mono font for vertical alignment.

### Form Inputs
- **Default:** White background, 8px radius, 1px border (#CBD5E1).
- **Focus:** 1px Emerald border with a subtle 3px Emerald glow (10% opacity).
- **Labels:** Body-sm, Semi-bold Slate, positioned above the input.

### Sidebar
- **Background:** Dark Slate (#1E293B) or a frosted white glass variant.
- **Active State:** A 2px Emerald vertical "pill" on the left edge + 5% Emerald tint background for the menu item.
- **Icons:** 20px, stroke-based, consistent with the Geist aesthetic.