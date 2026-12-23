---
name: "Twiggy Genie"
description: "A warm, intelligent UI design system uniting conversational AI food ordering with modern SaaS precision across customer, admin, and developer surfaces."
---

## Overview

Twiggy Genie is an AI-powered food ordering platform where customers discover restaurants, explore menus, receive personalized recommendations, manage carts, and place orders through natural conversation—supported by unified admin and developer operations dashboards.

The visual identity pairs the **sensory warmth of premium food delivery** with the **structural clarity of modern SaaS**. Deep regal purple anchors brand authority and AI intelligence, vibrant orchid purple highlights active states and conversational intelligence, and warm tangerine orange sparks appetite and primary conversion moments. Crisp white surfaces float over a cool, whisper-light lavender-tinted canvas (`#F8F8FC`), framed by hairline borders (`#EAE8EF`) and generous whitespace so food photography, conversational threads, and operational metrics all breathe effortlessly.

## Colors

All 11 brand and semantic colors specified for Twiggy Genie are preserved verbatim. Companion container tints and high-contrast foreground tokens are derived from the tonal spreads so every interactive surface, badge, chat bubble, and data visualization meets WCAG AA (4.5:1 for text, 3:1 for UI controls).

- **Primary (`#6A1B9A`) & Secondary (`#8E44AD`):** Deep purple anchors navigation, primary actions, and brand presence; vibrant purple powers AI assistant accents, active indicators, and secondary highlights.
- **Accent (`#FF8A3D`):** Warm orange reserved for high-intent food-ordering moments—add-to-cart actions, featured deals, and Genie recommendation sparks. Because `#FF8A3D` is luminous, pair it with dark text (`#24212B`) on filled badges or use `accent-text` (`#9A4600`) on light surfaces.
- **Canvas & Surfaces:** Soft off-white (`#F8F8FC`) forms the application backdrop, while pure white (`#FFFFFF`) elevates cards, sidebars, modals, and chat containers.
- **Text & Borders:** Deep charcoal-violet (`#24212B`) carries primary copy, muted slate-violet (`#777482`) serves secondary metadata (with `#5F5D6A` for small accessible labels on tinted backgrounds), and `#EAE8EF` defines crisp 1px structural dividers.
- **Status:** Emerald (`#239B70`), warm amber (`#F2A541`), and coral red (`#E05252`) communicate order, payment, and API health states, paired with soft container tints for status badges and toast notifications.

```yaml
colors:
  primary: "#6A1B9A"
  on-primary: "#FFFFFF"
  primary-hover: "#4E0078"
  primary-container: "#FCECFF"
  on-primary-container: "#4E0078"

  secondary: "#8E44AD"
  on-secondary: "#FFFFFF"
  secondary-container: "#FEEBFF"
  on-secondary-container: "#520071"

  accent: "#FF8A3D"
  on-accent: "#24212B"
  accent-hover: "#E07226"
  accent-container: "#FFEDE5"
  on-accent-container: "#763300"
  accent-text: "#9A4600"

  background: "#F8F8FC"
  on-background: "#24212B"
  surface: "#FFFFFF"
  on-surface: "#24212B"
  surface-subtle: "#F3EEFF"
  surface-hover: "#F8F8FC"

  primary-text: "#24212B"
  secondary-text: "#777482"
  text-muted: "#5F5D6A"
  border: "#EAE8EF"
  border-strong: "#C9C4D4"

  success: "#239B70"
  on-success: "#002114"
  success-container: "#E6F7F0"
  on-success-container: "#005138"

  warning: "#F2A541"
  on-warning: "#2B1700"
  warning-container: "#FFEEDF"
  on-warning-container: "#663E00"

  error: "#E05252"
  on-error: "#400005"
  error-solid: "#AF2E32"
  on-error-solid: "#FFFFFF"
  error-container: "#FFEDEB"
  on-error-container: "#8D131D"
```

## Typography

Twiggy Genie pairs **Wix Madefor Display** for expressive, geometric headings with **Inter** for ultra-legible UI controls, menus, tables, and conversational chat, and **Red Hat Mono** for developer API keys, tool-execution payloads, and tabular order metrics (`tabular-nums`).

Every display and headline level above `32px` defines an explicit `-mobile` counterpart so responsive layouts scale cleanly without crowding small viewports.

```yaml
typography:
  display-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.8px
  display-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Wix Madefor Display"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The platform is **desktop-first, optimized for 1440px** viewports using a 12-column fluid grid inside the main workspace (`24px` gutters, `32px` page padding) paired with a fixed `260px` navigation sidebar and a `64px` top navigation bar.

- **Strict 8px Spacing System:** Every padding, margin, and gap is a multiple of `8px` (`4px` half-step reserved strictly for tight icon-to-label pairing and compact badge padding).
- **Responsive Breakpoints:**
  - `>= 1280px` (Desktop): Persistent `260px` left sidebar, 12-column content grid, optional `360px` right-hand Genie chat/cart rail.
  - `768px – 1279px` (Tablet): Collapsible icon-rail sidebar (`72px`) or slide-over drawer, 8-column grid, 2-column restaurant/food card grids.
  - `< 768px` (Mobile): Bottom tab bar or drawer navigation, 4-column grid, single-column stacked cards, `16px` page padding.
- **Density Modes:** Customer discovery and menu views use comfortable `24px` card padding; Admin and Developer tables support a compact `12px` vertical cell rhythm for high-density operational scanning.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 32px
  sidebar-width: 260px
  topbar-height: 64px
```

## Elevation & Depth

Twiggy Genie communicates hierarchy through **tonal surface layering**, **crisp hairline borders**, and **subtle purple-tinted ambient shadows** rather than heavy drop shadows:

- **Level 0 (Canvas):** `#F8F8FC` application background.
- **Level 1 (Cards, Tables, Sidebar):** `#FFFFFF` surface with a `1px solid #EAE8EF` border and a whisper-soft shadow (`0 2px 8px rgba(36, 33, 43, 0.04)`).
- **Level 2 (Interactive Hover & Dropdowns):** Slight lift (`0 8px 24px rgba(106, 27, 154, 0.08)`) with `#C9C4D4` border emphasis on hover.
- **Level 3 (Modals, Confirmation Dialogs, Toasts):** `#FFFFFF` surface with `1px solid #EAE8EF` and diffused ambient shadow (`0 20px 48px rgba(36, 33, 43, 0.14)`), backed by a `rgba(36, 33, 43, 0.40)` scrim.

## Shapes

The shape language balances friendly approachability with structured SaaS discipline. Cards and containers use **12px to 16px** corner radii, interactive controls use **8px to 12px**, and status badges, avatars, and search pills use full pill radii.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, responsive, and purposeful—never decorative. Button presses and focus rings respond within `120ms`, cards and dropdowns transition smoothly in `180ms`, and modal/drawer entrances decelerate over `240ms`. Tool-execution indicators use a gentle opacity pulse to signal active AI reasoning without distracting from nearby menu content. Always honor `prefers-reduced-motion` and animate only `transform` and `opacity`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  toast-slide:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Warm, intelligent, and concise. Genie sounds like a thoughtful culinary concierge—helpful without being chatty ("Found 3 wood-fired spots open near you" rather than "Woohoo! I searched everywhere and found these amazing places!").
- **Capitalisation:** Sentence case for headings, buttons, navigation items, table headers, and toast messages. Title case only for proper restaurant and dish names.
- **Terminology:** Use **Genie** for the AI assistant, **Bag** or **Cart** consistently (prefer **Cart** across customer and admin), **Order** for placed transactions, and **Tool Call** for developer execution traces.
- **Action Labels:** Specific verb-object labels ("Add to cart", "Confirm order", "Revoke API key") rather than generic "OK" or "Submit".
- **Empty & Error States:** Every empty state pairs a friendly icon, a clear one-line explanation, and a primary recovery action. Every error state states what happened and the next step.
- **Numbers & Formatting:** Currency formatted with two decimals (`$18.50`), delivery estimates as ranges (`20–30 min`), and developer latencies in milliseconds (`142 ms`) using monospace tabular figures.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Ai Chat** → `@components/ai-chat.html` — `ai-chat-default`
- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chart** → `@components/chart.html` — `chart-default`
- **Empty State** → `@components/empty-state.html` — `empty-state-default`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Navigation** → `@components/navigation.html` — `navigation-default`
- **Pagination** → `@components/pagination.html` — `pagination-default`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Select** → `@components/select.html` — `select-native`, `select-custom`
- **Skeleton** → `@components/skeleton.html` — `skeleton-text`, `skeleton-card`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Toast** → `@components/toast.html` — `toast-success`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
