# CampusVault Design Tokens

Source of truth: `frontend/app/globals.css` (`@theme`).
Design rationale and rules: `docs/design-visual-kopi.md`.

## Colour

| Token | Value | Use |
|---|---|---|
| `canvas` / `background` | `#fff9f6` | App background |
| `surface` | `#ffffff` | Cards, tables, forms |
| `surface-tint` | `#fff2ec` | Section bands, hover rows |
| `surface-muted` | `#fdf0ea` | Secondary controls, tab tracks |
| `border` | `#f2e3dd` | Dividers, card borders |
| `border-strong` | `#e7cfc5` | Dashed dropzone, emphasis borders |
| `fg` | `#2b1d1a` | Primary text |
| `fg-secondary` | `#6b5550` | Secondary text |
| `fg-muted` | `#8a716a` | Metadata, captions |
| `fg-subtle` | `#8a716a` | Placeholder (kept ≥4.5:1) |
| `brand` | `#c93a2e` | Solid brand, links, active icons |
| `brand-hover` | `#a62c23` | Hover/pressed brand |
| `brand-soft` | `#fff3f0` | Tinted brand background |
| `accent` / `accent-soft` | `#9a6a14` / `#fdf6ea` | Warning-adjacent accents |
| `success` / `success-soft` | `#2f7a61` / `#eaf6f1` | Success |
| `warning` / `warning-soft` | `#9a6a14` / `#fdf6ea` | Warning |
| `danger` / `danger-soft` | `#b83a50` / `#fdeef1` | Destructive |
| `info` / `info-soft` | `#2f5fa8` / `#edf4fd` | Informational |

Coral scale: `coral-50 … coral-950`, with `coral-700 = #c93a2e` as the solid
brand value. `coral-500 (#f4634f)` is decoration/icon only.

Legacy scales (`zinc`, `indigo`, `emerald`, `amber`, `red`, `sky`, `blue`,
`violet`, `orange`) are remapped to the warm palette and kept as a
compatibility layer for existing components. New work uses semantic tokens.

## Gradients

- `.bg-mesh-hero` — dashboard hero, auth stage.
- `.bg-cta-coral` — primary buttons (`#c93a2e → #a62c23`).
- `.bg-peach-glow` — mascot stage, success panels.
- `.bg-mascot-spotlight` — behind Kopi slots.
- `.text-gradient-hero` — one accent phrase per hero, never body copy.

One gradient hero per screen; never behind tables, forms, or long text.

## Glass

| Class | Use |
|---|---|
| `.glass-strong` | Floating header, mobile nav sheet |
| `.glass-soft` | Search bars, popovers, `KopiNote` |
| `.glass-tint` | Smart Organizer queue, selected dashboard widget |
| `.glass-scrim` | Dialog overlay |

Allowed: header, mobile nav, dropdowns, popovers, hero framing, mascot panel,
queue card, search input. Not allowed: file tables, document lists, extraction
text, settings forms, reading panels. Any surface with more than two lines of
body text resolves to at least 92% opaque white.

Fallbacks: no `backdrop-filter` → solid `rgba(255,255,255,.94)`;
`prefers-reduced-transparency` → solid `rgba(255,255,255,.96)`; mobile blur
capped at 14 px.

## Radius, shadow, type

- Radius: cards `rounded-xl` (24 px), controls `rounded-lg` (14 px), inputs
  `rounded-md` (12 px), pills `rounded-full`.
- Shadows: `shadow-warm` (resting), `shadow-warm-lg` (floating/dialog).
- Fonts: `font-display` = Bricolage Grotesque for page/hero titles,
  `font-sans` = Plus Jakarta Sans for UI and body.
