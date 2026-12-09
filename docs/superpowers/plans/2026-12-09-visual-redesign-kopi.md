# CampusVault Visual Redesign (Kopi) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace CampusVault's petrol-teal identity with the approved coral/peach "playful premium" system — warm token layer, controlled gradients, liquid-glass surfaces, and Kopi mascot slots — without changing any feature, API, or data flow.

**Architecture:** The whole UI already reads colour from Tailwind v4 `@theme` tokens in `frontend/app/globals.css`, so the redesign starts by remapping those tokens (all legacy scale steps become warm equivalents), then rebuilds UI primitives (radius, gradients, glass utilities), then the app shell (`sidebar`, `header`, `layout`), then the dashboard and auth/error pages, then sweeps the remaining feature pages onto semantic tokens. Kopi ships as a CSS-staged component with pose slots; 3D clay image assets are deferred, so no `<img>` is rendered yet.

**Tech Stack:** Next.js 16.5 App Router, React 19, TypeScript, Tailwind CSS 4.3 (`@theme`, `@layer components`), lucide-react, sonner, Radix primitives.

**Spec:** `docs/design-visual-kopi.md` (approved; mascot assets deferred). Original product spec: `plan.md` §6.

## Global Constraints

- Work from `D:\Project-Matkul`; frontend commands run in `frontend/`.
- All user-facing copy stays Bahasa Indonesia; identifiers/comments stay English.
- No feature, route, endpoint, DB field, or business rule changes. Frontend-only diff.
- Approved palette, gradient recipes, glass values, radii, and shadows are copied verbatim from `docs/design-visual-kopi.md`; do not invent alternatives.
- No paid services, no external AI, no new runtime dependency, no new image asset generation.
- Colour may only be applied through tokens/classes defined in Task 1 — never hardcode a hex in a component.
- Automated gates per task: `npm run lint` and `npm run build`. There is no frontend unit-test runner, so behavioural regressions are caught by route-level manual checks listed in each task.
- Tables, file rows, extraction text, and forms stay solid (≥92% opaque). Glass is limited to the surfaces listed in the spec §5.
- Current working tree contains uncommitted Phase 9 work: commit or stash it before Task 1 starts, and never mix those changes into redesign commits.

## Review Focus

- **Glass on a scrolling container:** header, mobile nav, and list containers must not repaint-stutter; expected behaviour is blur only on sticky/fixed chrome, with `prefers-reduced-transparency` falling back to solid.
- **Text over the hero gradient and over glass:** subtitles, badge text, and secondary actions must stay ≥4.5:1; expected behaviour is readable at 320 px and 1440 px widths.
- **Kopi slot with no image asset:** the stage must never show a broken image, empty rectangle, or layout shift; expected behaviour is a deliberate gradient stage with `aria-hidden` and no `<img>` until assets exist.
- **Dense file table after re-tinting:** rows, hover, selected state, and status badges must remain distinguishable; expected behaviour is a solid white table with coral only for active/interactive accents.
- **Light sidebar replacing the dark one:** active nav item, focus ring, and mobile sheet must remain obvious; expected behaviour is a coral pill plus visible keyboard focus on cream background.

---

## Preconditions

- [ ] **Step 0.1: Confirm a clean starting point**

Run: `git status --short`
Expected: no output after committing/stashing the Phase 9 work. If output remains, stop and ask the user before mixing changes.

- [ ] **Step 0.2: Confirm baseline is green**

Run (in `frontend/`): `npm run lint` then `npm run build`
Expected: lint clean, build succeeds. Record the result; later tasks compare against it.

---

### Task 1: Warm token layer, gradients, and glass utilities

**Files:**
- Modify: `frontend/app/globals.css` (replace the entire `@theme` block and append the material layer)
- Create: `frontend/app/design-tokens.md` (short token reference for future work)

**Interfaces:**
- Produces theme tokens used by every later task:
  - Colour scales: `zinc`, `indigo`, `coral`, `amber`, `red`, `berry`(alias of red ramp), `emerald`, `sky`, `blue`, `violet`, `orange`.
  - Semantic: `canvas`, `surface`, `surface-tint`, `surface-muted`, `border`, `border-strong`, `fg`, `fg-secondary`, `fg-muted`, `fg-subtle`, `brand`, `brand-hover`, `brand-strong`, `brand-soft`, `accent`, `accent-soft`, `success`, `success-soft`, `warning`, `warning-soft`, `danger`, `danger-hover`, `danger-soft`, `info`, `info-soft`.
  - Sidebar: `sidebar`, `sidebar-hover`, `sidebar-active`, `sidebar-fg`, `sidebar-muted`, `sidebar-accent`, `sidebar-border`.
  - Radii: `--radius-md: 0.75rem`, `--radius-lg: 0.875rem`, `--radius-xl: 1.5rem`.
  - Shadows: `--shadow-warm`, `--shadow-warm-lg`.
  - Fonts: `--font-sans: var(--font-jakarta)`, `--font-display: var(--font-bricolage)`, `--font-mono: var(--font-geist-mono)`.
  - Utility classes: `.bg-mesh-hero`, `.bg-peach-glow`, `.bg-mascot-spotlight`, `.bg-cta-coral`, `.text-gradient-hero`, `.glass-strong`, `.glass-soft`, `.glass-tint`, `.glass-scrim`.

- [ ] **Step 1.1: Replace the palette block in `globals.css`**

Keep the `@import "tailwindcss";` line and the `:root`/`body` rules. Replace the whole `@theme { … }` block with these ramps (one line per scale, values in step order 50 → 950):

```
zinc     #fff9f6 #fdf2ec #f6e4dc #e7cfc5 #b99e94 #8a716a #6b5550 #57423d #3f2e29 #2b1d1a #1c1210
indigo   #fff3f0 #ffe4df #ffcfc6 #ffa899 #fa7f6c #f4634f #d9493c #c93a2e #a62c23 #7f211a #4d120e
coral    (same values as indigo)
amber    #fdf6ea #fbeccf #f3d9a8 #e8c07a #d9a24a #bf8624 #9a6a14 #7c5411 #63430f #52380f #33230a
red      #fdeef1 #fbdde3 #f6cbd3 #eea4b1 #e0778a #d1475e #b83a50 #9c2f43 #812838 #6b2430 #3f1219
emerald  #eaf6f1 #d5ece2 #bfe3d4 #93cfba #63b394 #3e8f73 #2f7a61 #26654f #20523f #1c4435 #0f251c
sky      #edf4fd #dbe8fb #c2d6f5 #9bbced #6f9ee1 #4a7fd2 #2f5fa8 #294e8a #254271 #23395e #16233a
blue     (same values as sky)
violet   #f8eef5 #f1dcea #e5bdd8 #d394bf #bd6da1 #a44f86 #8a3f6f #72345c #5f2d4d #512942 #2d1224
orange   #fdf3ea #fbe4d1 #f6c9a4 #efa76b #e88a3f #dc6f1f #bd5814 #9e4512 #813a14 #6b3114 #3b1708
```

Add semantic tokens: `canvas #fff9f6`, `surface #ffffff`, `surface-tint #fff2ec`, `surface-muted #fdf0ea`, `border #f2e3dd`, `border-strong #e7cfc5`, `fg #2b1d1a`, `fg-secondary #6b5550`, `fg-muted #8a716a`, `fg-subtle #8a716a`, `brand #c93a2e`, `brand-hover #a62c23`, `brand-strong #7f211a`, `brand-soft #fff3f0`, `accent #9a6a14`, `accent-soft #fdf6ea`, `success #2f7a61`, `success-soft #eaf6f1`, `warning #9a6a14`, `warning-soft #fdf6ea`, `danger #b83a50`, `danger-hover #9c2f43`, `danger-soft #fdeef1`, `info #2f5fa8`, `info-soft #edf4fd`, plus `background`/`foreground` mirroring `canvas`/`fg`.

Add sidebar tokens: `sidebar #fffdfb`, `sidebar-hover #fff2ec`, `sidebar-active #ffe4df`, `sidebar-fg #2b1d1a`, `sidebar-muted #8a716a`, `sidebar-accent #c93a2e`, `sidebar-border #f2e3dd`. Delete the old dark-petrol sidebar values and the old `--color-brand-*` petrol values.

- [ ] **Step 1.2: Add radii, shadows, fonts, and base rules**

Inside `@theme`, add the three radius overrides, `--shadow-warm: 0 1px 2px rgba(80,35,25,.04), 0 12px 32px -16px rgba(120,50,35,.18)`, `--shadow-warm-lg: 0 2px 4px rgba(80,35,25,.05), 0 28px 60px -28px rgba(117,47,35,.28)`, and the font aliases from the Interfaces block. In `@theme inline`, map `--font-sans` to `var(--font-jakarta)`, add `--font-display: var(--font-bricolage)`, keep `--font-mono`.

Set `body { background: var(--color-canvas); color: var(--color-fg); font-family: var(--font-sans), Arial, Helvetica, sans-serif; }` and add `::selection { background: #ffe4df; color: #7f211a; }`.

- [ ] **Step 1.3: Add the material layer**

Append `@layer components` with:

- `.bg-mesh-hero` — `#fff9f6` base plus three radial layers: `rgba(255,217,199,.85)` at 60% 60% / 15% 0%, `rgba(255,199,214,.7)` at 55% 55% / 85% 10%, `rgba(255,233,216,.8)` at 70% 70% / 50% 100%.
- `.bg-peach-glow` — `linear-gradient(160deg,#ffe1cc,#ffc9c4)`.
- `.bg-mascot-spotlight` — `radial-gradient(circle,#ffe8da 0%,#fff4ee 55%,transparent 75%)`.
- `.bg-cta-coral` — `linear-gradient(135deg,#c93a2e,#a62c23)`.
- `.text-gradient-hero` — `linear-gradient(120deg,#c93a2e,#a62c23)` clipped to text, with `color:#c93a2e` declared before the clip as fallback.
- `.glass-strong`, `.glass-soft`, `.glass-tint`, `.glass-scrim` — background/border/shadow exactly as `docs/design-visual-kopi.md` §5, each adding `backdrop-filter` + `-webkit-backdrop-filter` and `inset 0 1px 0 rgba(255,255,255,.8)` in the shadow list.

Then add:

```css
@supports not (backdrop-filter: blur(1px)) {
  .glass-strong, .glass-soft, .glass-tint { background: rgba(255,255,255,.94); backdrop-filter: none; }
}
@media (prefers-reduced-transparency: reduce) {
  .glass-strong, .glass-soft, .glass-tint { background: rgba(255,255,255,.96); backdrop-filter: none; }
}
@media (max-width: 640px) {
  .glass-strong, .glass-soft, .glass-tint { backdrop-filter: blur(14px) saturate(140%); }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
```

- [ ] **Step 1.4: Write `frontend/app/design-tokens.md`**

One page: colour table, gradient list, glass table, "allowed / not allowed" glass rule, and a note that legacy scales (`zinc`, `indigo`, …) are a remapped compatibility layer — they may be used in existing code but new work uses semantic tokens.

- [ ] **Step 1.5: Verify tokens resolve and the app still builds**

Run: `npm run lint` → expected clean.
Run: `npm run build` → expected success with no CSS warnings.
Run: `Select-String -Path app\globals.css -Pattern "--color-brand: #c93a2e","--color-sidebar: #fffdfb",".glass-strong","--radius-xl: 1.5rem"` → expected 4 matches.
Manual: `npm run dev`, open `http://localhost:3000/dev/ui` → all previously indigo elements now render coral, page background is warm off-white, no invisible text.

- [ ] **Step 1.6: Commit**

```bash
git add frontend/app/globals.css frontend/app/design-tokens.md
git commit -m "feat(ui): add coral/peach design token layer with glass utilities"
```

---

### Task 2: Typography and UI primitives

**Files:**
- Modify: `frontend/app/layout.tsx`
- Modify: `frontend/components/ui/button.tsx`, `card.tsx`, `input.tsx`, `textarea.tsx`, `select.tsx`, `badge.tsx`, `skeleton.tsx`, `page-header.tsx`, `progress.tsx`
- Modify: `frontend/app/dev/ui/page.tsx` (add a materials section)

**Interfaces:**
- Consumes: Task 1 tokens/classes.
- Produces: `Button` variant `default` renders the coral CTA gradient; `Card` renders 24 px radius + `shadow-warm`; `PageHeader` title uses `font-display`; `Badge` gains no new variants (existing six are re-tinted); input/textarea/select use `rounded-md` + `bg-surface`.

- [ ] **Step 2.1: Load the two fonts in `app/layout.tsx`**

Add `Bricolage_Grotesque` and `Plus_Jakarta_Sans` imports from `next/font/google`; instantiate with `subsets: ["latin"]`, `variable: "--font-bricolage"` / `"--font-jakarta"`, and `display: "swap"`. Add both variables to `<html className>` alongside the existing Geist mono variable. Keep the existing `metadata`, `AuthProvider`, and `Toaster` untouched.

- [ ] **Step 2.2: Restyle `Button`**

Keep the exported API identical (`variant`, `size`, `asChild`). Change `default` to `bg-cta-coral text-white shadow-warm hover:brightness-95 focus-visible:outline-brand`, `secondary` to `border border-border bg-surface text-fg hover:bg-surface-tint`, `ghost` to `text-fg-secondary hover:bg-surface-tint`, `destructive` to `bg-danger text-white hover:bg-danger-hover`, `link` to `text-brand hover:text-brand-hover`. Base becomes `rounded-lg` (14 px via Task 1 radius) and `transition-[background-color,box-shadow,transform] duration-200`, plus `active:translate-y-px`.

- [ ] **Step 2.3: Restyle surface primitives**

`Card`: `rounded-xl border border-border bg-surface shadow-warm` (radius comes from the token). `Input`/`Textarea`/`SelectTrigger`: `rounded-md border-border bg-surface placeholder:text-fg-subtle` and focus `border-brand outline-brand/30`.

- [ ] **Step 2.4: Restyle feedback primitives**

`Badge`: `default` → `bg-coral-50 text-coral-800 ring-coral-200`; `secondary` → `bg-surface-muted text-fg-secondary ring-border-strong`; `outline` → `bg-surface text-fg-secondary ring-border`; `success` → `bg-emerald-50 text-emerald-700 ring-emerald-200`; `warning` → `bg-amber-50 text-amber-800 ring-amber-200`; `danger` → `bg-red-50 text-red-700 ring-red-200`. `Skeleton`: keep the API; base `bg-zinc-200/70` is already warm after Task 1 — verify only. `PageHeader`: title `font-display text-2xl font-semibold tracking-tight text-fg`; description `text-fg-muted`. `Progress`: track `bg-surface-muted`, indicator `bg-brand`.

- [ ] **Step 2.5: Add a materials section to `/dev/ui`**

Append a section (Bahasa Indonesia labels) rendering: three glass cards over a `bg-mesh-hero` strip, the coral CTA button beside secondary/ghost/destructive, all badge variants, and one card with `shadow-warm-lg`. Also migrate the page's 11 remaining legacy classes (`text-zinc-500` → `text-fg-muted`, `text-zinc-900` → `text-fg`, etc.) so the whole file is token-only. This page is the visual contract for later tasks.

- [ ] **Step 2.6: Verify**

Run: `npm run lint` → clean. Run: `npm run build` → success.
Manual at `/dev/ui`: buttons show a coral gradient with readable white text; cards are visibly rounder with warm shadow; inputs show 12 px radius; glass cards blur the mesh behind them; nothing renders with a petrol hue.

- [ ] **Step 2.7: Commit**

```bash
git add frontend/app/layout.tsx frontend/components/ui frontend/app/dev/ui/page.tsx
git commit -m "feat(ui): apply warm typography and restyle UI primitives"
```

---

### Task 3: App shell — brand mark, cream sidebar, glass header

**Files:**
- Create: `frontend/components/brand/logo.tsx`
- Modify: `frontend/components/layout/sidebar.tsx`, `nav-list.tsx`, `header.tsx`
- Modify: `frontend/app/(dashboard)/layout.tsx`

**Interfaces:**
- Produces: `Logo({ size?: "sm" | "md"; showWordmark?: boolean })` rendering an inline SVG cat-ear/keyhole mark plus optional "CampusVault" wordmark; used by sidebar, mobile nav sheet, and auth layout.
- Produces: `NavList` keeps its `{ onNavigate?, variant? }` props; `variant="dark"` is retained for API compatibility but now renders the same cream styling (no dark surface exists anymore).

- [ ] **Step 3.1: Create the logo mark**

Inline SVG, 24×24 viewBox: two rounded triangular ears over a rounded vault body, with a keyhole cut-out; fill `currentColor`. The wrapper is `flex items-center justify-center rounded-lg bg-cta-coral text-white` at `size-8` (sm) / `size-9` (md). Wordmark uses `font-display text-sm font-semibold text-fg`. All decorative SVG parts get `aria-hidden`; the accessible name comes from the adjacent text or an `aria-label="CampusVault"`.

- [ ] **Step 3.2: Rebuild the sidebar surface**

`aside`: `bg-sidebar border-r border-sidebar-border`. Header row uses `<Logo />` + "CampusVault" + subtitle "Academic File Management" in `text-sidebar-muted`. Footer keeps version line and the settings link, restyled `text-sidebar-muted hover:text-sidebar-fg`. Remove every `sidebar-accent` brass usage that is not the active icon.

- [ ] **Step 3.3: Restyle nav items**

Active: `bg-coral-100 text-coral-800 shadow-warm` plus a 3 px coral left indicator (`before:` pseudo element or an inline span). Inactive: `text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-fg`. Icon color `text-brand` when active, `text-fg-subtle` otherwise. Focus: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`. Keep both `variant` branches producing identical visuals.

- [ ] **Step 3.4: Make the header a glass bar**

`header`: `sticky top-0 z-40 h-16 border-b border-border/70 glass-strong` with `px-4 lg:px-8` (remove `bg-white/95 backdrop-blur`). Page title uses `font-display text-sm font-semibold text-fg`. Search link becomes `glass-soft` with `rounded-lg`, `text-fg-secondary hover:text-fg`. Avatar tile: `bg-coral-100 text-coral-800`. Mobile nav sheet: `DialogContent` keeps `p-0` but uses `bg-sidebar`; its header uses `<Logo size="sm" />`; nav renders with `variant="light"`. Keep all aria-labels and routes.

- [ ] **Step 3.5: Update the dashboard shell**

`(dashboard)/layout.tsx`: wrapper `bg-canvas` instead of `bg-zinc-50`; Suspense fallbacks become `border-sidebar-border bg-sidebar` (sidebar) and `border-border bg-canvas` (header). Keep `max-w-6xl`, paddings, and `AuthGate`.

- [ ] **Step 3.6: Verify**

Run: `npm run lint`, `npm run build` → both clean.
Manual: at 375 px open the mobile nav (sheet readable, active item obvious); at 1280 px tab through sidebar — focus ring visible on cream; scroll a long page — header stays legible over content and does not visibly stutter; confirm `/dashboard`, `/files`, `/settings` still navigate.

- [ ] **Step 3.7: Commit**

```bash
git add frontend/components/brand frontend/components/layout "frontend/app/(dashboard)/layout.tsx"
git commit -m "feat(ui): rebuild app shell with cream sidebar and glass header"
```

---

### Task 4: Kopi mascot slot component

**Files:**
- Create: `frontend/components/mascot/kopi.tsx`, `frontend/components/mascot/kopi-note.tsx`
- Modify: `frontend/components/ui/empty-state.tsx`, `frontend/components/layout/auth-gate.tsx`
- Modify: `frontend/app/dev/ui/page.tsx` (mascot gallery)

**Interfaces:**
- Produces:
  ```ts
  export type KopiPose =
    | "welcome" | "empty-files" | "empty-courses" | "empty-assignments"
    | "upload" | "success" | "duplicate" | "search-empty"
    | "review" | "overdue" | "error" | "loading";
  export type KopiSize = "sm" | "md" | "lg";
  export function Kopi(props: { pose: KopiPose; size?: KopiSize; className?: string }): React.ReactElement;
  export function KopiNote(props: { children: React.ReactNode; pose?: KopiPose; className?: string }): React.ReactElement;
  ```
- Produces: `EmptyState` gains optional `mascot?: KopiPose`; when set, the circle icon is replaced by `<Kopi pose={mascot} size="md" />`. `icon` stays required for backward compatibility.

- [ ] **Step 4.1: Implement the staged placeholder**

`Kopi` renders a `<div role="img">`-free decorative element: `aria-hidden`, `data-pose={pose}`, `data-mascot="kopi"`, and a `bg-mascot-spotlight` circle containing a lucide `Cat` silhouette (`text-coral-400/70`) sized by variant. Sizes: `sm` 56 px, `md` 120 px, `lg` 180 px. Wrap in `aspect-square` with `shrink-0` so later `<img>` insertion cannot shift layout. **Do not** render an `<img>` or reference `/mascot/*` yet — assets are deferred. Add a short comment naming the future file convention (`/mascot/kopi-<pose>.webp`).

- [ ] **Step 4.2: Implement `KopiNote`**

`glass-soft rounded-xl p-4` with `<Kopi pose={pose} size="sm" />` on the left and children in `text-sm leading-relaxed text-fg-secondary`. It is a static note, not a chat input.

- [ ] **Step 4.3: Wire `EmptyState` and auth loading**

`EmptyState`: replace `rounded-xl border-dashed bg-white/70` with `rounded-xl border-dashed border-border-strong bg-surface/70`; when `mascot` is provided render `<Kopi pose={mascot} />` above the title and drop the icon tile; otherwise keep the icon tile with `bg-coral-50 text-brand`.

`AuthGate`: keep the skeleton block but prepend `<Kopi pose="loading" size="sm" />` above the first skeleton line, and change the redirect message to `text-fg-muted` with the same Indonesian copy. Do not change the auth logic or redirect timing.

- [ ] **Step 4.4: Add the mascot gallery to `/dev/ui`**

Render all 12 poses at `md`, one `lg`, one `sm`, and one `KopiNote` sample with Indonesian copy: "Tiga kata kunci cocok dengan Kalkulus I. Tinjau sebelum diterapkan."

- [ ] **Step 4.5: Verify**

Run: `npm run lint`, `npm run build` → clean.
Manual: `/dev/ui` shows 12 consistent stages, none overflowing, no broken image icon; screen reader (or DOM inspection) confirms stages are `aria-hidden` and no text is lost.

- [ ] **Step 4.6: Commit**

```bash
git add frontend/components/mascot frontend/components/ui/empty-state.tsx frontend/components/layout/auth-gate.tsx frontend/app/dev/ui/page.tsx
git commit -m "feat(ui): add Kopi mascot slot component with CSS stage fallback"
```

---

### Task 5: Dashboard redesign

**Files:**
- Create: `frontend/components/dashboard/welcome-hero.tsx`, `frontend/components/dashboard/organizer-queue.tsx`
- Modify: `frontend/components/dashboard/stat-card.tsx`, `frontend/app/(dashboard)/dashboard/page.tsx`

**Interfaces:**
- Consumes: `Kopi`, `KopiNote`, `Badge`, `Button`, `Card`, `EmptyState` from earlier tasks.
- Produces:
  ```ts
  export function WelcomeHero(props: {
    firstName?: string;
    totalFiles: number;
    totalCourses: number;
    pendingClassifications: number;
  }): React.ReactElement;
  export function OrganizerQueue(props: { pending: number }): React.ReactElement;
  ```
  `StatCard` keeps `{ label, value, icon, hint?, className? }` and gains optional `tone?: "default" | "focus"`.

- [ ] **Step 5.1: Build `WelcomeHero`**

`bg-mesh-hero rounded-xl border border-border/60 p-6 lg:p-8` two-column layout: left has eyebrow "Ruang belajar", greeting `font-display text-2xl lg:text-3xl` with `firstName ? `Selamat datang, ${firstName}.` : "Selamat datang."`, a summary line using the three counts, and two actions (`Unggah berkas` default CTA, `Buat tugas` secondary linking `/assignments`). Right holds `<Kopi pose="welcome" size="lg" />`, hidden below `sm` (`hidden sm:block`). No third gradient in the hero.

- [ ] **Step 5.2: Rebuild `StatCard`**

Solid `Card` with icon tile `bg-coral-50 text-brand` (focus tone: `bg-coral-100`), label `text-xs uppercase tracking-wide text-fg-muted`, value `text-2xl font-semibold tabular-nums text-fg`, hint `text-xs text-fg-muted`. Add `tone` prop; dashboard uses `tone="focus"` on the pending-classification card only.

- [ ] **Step 5.3: Build `OrganizerQueue`**

When `pending > 0`: `glass-tint rounded-xl p-4` (glass is allowed here per spec §5) with `<Kopi pose="review" size="sm" />`, copy "{n} rekomendasi menunggu tinjauan.", and a `Tinjau sekarang` link to `/smart-organizer`. When `pending === 0`: solid `Card` with `KopiNote` copy "Antrean telaah kosong. Unggah berkas baru untuk memulai analisis." No button when empty.

- [ ] **Step 5.4: Recompose the dashboard page**

Replace `PageHeader` with `WelcomeHero` (the hero already carries the greeting, so no duplicate header), keep the error banner (already `border-red-200 bg-red-50 text-red-700`, verify contrast), update the loading skeleton heights to match the new blocks, and restyle the `isEmpty` onboarding card (add `<Kopi pose="welcome" size="md" />`, steps use coral icon tiles and `text-brand` links), the stat grid, the overdue banner (solid amber tints), `OrganizerQueue`, recent files (`EmptyState mascot="empty-files"`), upcoming assignments (`EmptyState mascot="empty-assignments"`), and the course grid (course dot keeps `course.color`; hover `border-coral-200 bg-coral-50/40`). Section links become `text-brand hover:text-brand-hover`.

- [ ] **Step 5.5: Verify with real data**

Run: `npm run lint`, `npm run build` → clean.
Manual with backend running and `demo@campusvault.local` / `demo12345`:
1. `/dashboard` shows one hero gradient, four solid stat cards, tinted queue, solid lists.
2. Register a fresh account → onboarding card with Kopi and no fake numbers.
3. Stop the backend and reload → error banner appears with a working "Coba lagi".
4. View at 375 px → Kopi stage hidden in hero, cards stack, no horizontal scroll.

- [ ] **Step 5.6: Commit**

```bash
git add frontend/components/dashboard "frontend/app/(dashboard)/dashboard/page.tsx"
git commit -m "feat(ui): redesign dashboard with gradient hero and Kopi"
```

---

### Task 6: Auth stage, 404, and error boundary

**Files:**
- Modify: `frontend/app/(auth)/layout.tsx`, `frontend/app/(auth)/login/page.tsx`, `frontend/app/(auth)/register/page.tsx`
- Modify: `frontend/app/not-found.tsx`
- Create: `frontend/app/error.tsx`

**Interfaces:**
- Produces: `app/error.tsx` default export `Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void })`, a client component.

- [ ] **Step 6.1: Build the auth stage**

`(auth)/layout.tsx` becomes a two-panel layout on `lg` (left `bg-mesh-hero` panel with `<Logo size="md" />`, headline "Ruang belajar yang rapi, tanpa API eksternal.", three short bullet lines, `<Kopi pose="welcome" size="lg" />`; right panel holds `GuestGate`). Below `lg`, the gradient panel collapses to a compact header (logo + one line) and the form card remains centered. Footer line stays "Penyimpanan lokal · Tanpa API eksternal". Login/register cards become `rounded-xl border-border bg-surface shadow-warm-lg`; change `text-indigo-*` links to `text-brand`.

- [ ] **Step 6.2: Rebuild 404**

`bg-canvas`, centered `<Kopi pose="error" size="lg" />`, eyebrow "Kesalahan 404" in `text-brand`, title `font-display`, description `text-fg-muted`, CTA to `/dashboard`. Keep it a server component.

- [ ] **Step 6.3: Add the error boundary**

Client component: `bg-canvas`, `<Kopi pose="error" size="md" />`, title "Terjadi kesalahan", description "Muat ulang halaman ini. Jika masalah berlanjut, periksa koneksi ke server lokal.", two buttons: `Coba lagi` calling `reset()`, and a link to `/dashboard`. Do not print `error.message` to the UI; log it with `console.error(error)`.

- [ ] **Step 6.4: Verify**

Run: `npm run lint`, `npm run build` → clean.
Manual: `/login` and `/register` at 375 px and 1280 px; `/halaman-tidak-ada` shows the 404; temporarily throw in a page (revert after) or use dev overlay to confirm the error boundary renders with a functioning reset.

- [ ] **Step 6.5: Commit**

```bash
git add "frontend/app/(auth)" frontend/app/not-found.tsx frontend/app/error.tsx
git commit -m "feat(ui): add gradient auth stage, 404 and error boundary"
```

---

### Task 7: Feature sweep A — courses, folders, and files

**Files:**
- Modify: `frontend/app/(dashboard)/courses/page.tsx`, `frontend/app/(dashboard)/courses/[courseId]/page.tsx`
- Modify: `frontend/components/courses/course-card.tsx`, `course-dialog.tsx`, `course-files.tsx`, `semester-dialog.tsx`
- Modify: `frontend/app/(dashboard)/files/page.tsx`
- Modify: `frontend/components/files/file-table.tsx`, `file-icon.tsx`, `folder-tree.tsx`, `folder-dialog.tsx`, `file-dialogs.tsx`, `file-detail-dialog.tsx`, `file-preview-dialog.tsx`, `status-badge.tsx`, `extraction-badge.tsx`

**Interfaces:**
- Consumes: all Task 1–4 tokens and components. No prop signature changes; `FileTable`, `FolderTree`, and dialog components keep their current props.

- [ ] **Step 7.1: Re-tint course surfaces**

Course cards: `rounded-xl border-border bg-surface shadow-warm hover:shadow-warm-lg hover:-translate-y-0.5 transition-[box-shadow,transform]`; colour dot 12 px; file/storage meta `text-fg-muted`; empty state gains `mascot="empty-courses"`. Course detail header uses course colour as a 10% tinted band via inline `style={{ backgroundColor: `${color}14` }}`, never as text colour.

- [ ] **Step 7.2: Keep files solid and scannable**

`FileTable`: container `rounded-xl border-border bg-surface`; header row `bg-surface-tint text-fg-muted`; row hover `bg-surface-tint`; selected row `bg-coral-50`; keep all columns and actions. Replace `text-indigo-*`/`hover:text-indigo-700` with `text-brand`/`hover:text-brand-hover`. `status-badge`/`extraction-badge` map to `success`/`warning`/`danger`/`secondary` variants only. Folder tree active node `bg-coral-100 text-coral-800`.

- [ ] **Step 7.3: Replace remaining legacy classes in this scope**

Run: `Select-String -Path <listed files> -Pattern "indigo-|bg-white|border-zinc-|text-zinc-"` and replace with semantic equivalents: `bg-white` → `bg-surface`; `border-zinc-200` → `border-border`; `text-zinc-900` → `text-fg`; `text-zinc-500` → `text-fg-muted`; `text-zinc-400` → `text-fg-subtle`; `bg-zinc-50` → `bg-surface-tint`. Do not blanket-replace inside `bg-mesh-hero`/glass files.

- [ ] **Step 7.4: Verify scope**

Run: `Select-String -Path <listed files> -Pattern "indigo-"` → expected no matches.
Run: `npm run lint`, `npm run build` → clean.
Manual: `/courses`, a course detail, `/files` with demo data — rows readable, selected/hover states distinct, thumbnail/preview dialogs still open, keyboard focus visible on folder tree.

- [ ] **Step 7.5: Commit**

```bash
git add "frontend/app/(dashboard)/courses" "frontend/app/(dashboard)/files" frontend/components/courses frontend/components/files
git commit -m "feat(ui): migrate course and file surfaces to warm tokens"
```

---

### Task 8: Feature sweep B — upload, organizer, assignments, search, settings, overlays

**Files:**
- Modify: `frontend/app/(dashboard)/uploads/page.tsx`, `uploads-content.tsx`, `frontend/components/upload/upload-dropzone.tsx`
- Modify: `frontend/app/(dashboard)/smart-organizer/page.tsx`, `frontend/components/classification/classification-card.tsx`, `classification-dialog.tsx`
- Modify: `frontend/app/(dashboard)/assignments/page.tsx`, `frontend/components/assignments/assignment-detail-dialog.tsx`
- Modify: `frontend/app/(dashboard)/search/page.tsx`, `frontend/components/search/search-input.tsx`, `search-result-card.tsx`
- Modify: `frontend/app/(dashboard)/settings/page.tsx`, `frontend/components/settings/account-forms.tsx`
- Modify: `frontend/components/ui/dialog.tsx`, `dropdown-menu.tsx`, `tabs.tsx`, `tooltip.tsx`, `sonner.tsx`, `data-table.tsx`, `filter-bar.tsx`, `pagination.tsx`, `confirm-dialog.tsx`

**Interfaces:**
- Consumes: Tasks 1–4. No prop changes anywhere; `Toaster` keeps its zero-prop API.

- [ ] **Step 8.1: Upload feedback**

Dropzone: `rounded-xl border-2 border-dashed border-border-strong bg-surface hover:border-coral-300 hover:bg-coral-50/40`, with `<Kopi pose="upload" size="sm" />` in the corner. Success panel uses `bg-peach-glow` band + `<Kopi pose="success" size="md" />`. Duplicate warning uses solid `bg-amber-50 border-amber-200` + `<Kopi pose="duplicate" size="sm" />` and keeps both existing actions. Progress panel keeps the real per-file status list (no fake progress).

- [ ] **Step 8.2: Smart Organizer**

Classification card: solid white with `border-border`, score shown as a `Badge` + short method label (`Aturan kata kunci` / `Model lokal`), explanation text `text-fg-muted`; card header shows `<Kopi pose="review" size="sm" />` only when the card is the first pending item. Keep accept/edit/reject actions and their labels unchanged.

- [ ] **Step 8.3: Assignments, search, settings**

Assignments: status/priority badges use existing variants; overdue rows get `border-l-4 border-amber-400 bg-amber-50/60`; empty state `mascot="empty-assignments"`, overdue nudge `mascot="overdue"`. Search: input becomes `glass-soft rounded-lg`, results solid white, no-results `EmptyState mascot="search-empty"`. Settings: keep forms on solid `bg-surface`; section headers `font-display`.

- [ ] **Step 8.4: Overlays and toasts**

`DialogOverlay` → `glass-scrim` (solid fallback covered by Task 1). `DialogContent` stays solid `bg-surface` (never glass) with `rounded-xl shadow-warm-lg`. Dropdown/Tooltip/Select content: `bg-surface border-border shadow-warm-lg`. `Tabs` active `bg-surface text-fg shadow-warm`, list `bg-surface-muted`. `Sonner` toast: `rounded-lg border border-border bg-surface text-fg shadow-warm-lg`, keep `richColors` and `closeButton`.

- [ ] **Step 8.5: Verify scope**

Run: `Select-String -Path frontend\app,frontend\components -Include *.tsx -Recurse -Pattern "indigo-"` → expected no matches anywhere.
Run: `npm run lint`, `npm run build` → clean.
Manual: upload one real PDF end-to-end (duplicate warning, success state), accept one classification, create/edit an assignment, run a search with no hits, open settings forms, open every dialog type — confirm no transparency behind body text and no unreadable label.

- [ ] **Step 8.6: Commit**

```bash
git add frontend/app frontend/components
git commit -m "feat(ui): migrate upload, organizer, assignment, search and settings surfaces"
```

---

### Task 9: Final audit, docs, and regression evidence

**Files:**
- Modify: `docs/design-visual-kopi.md` (status line), `README.md` (UI section), `docs/architecture.md` (UI layer note)
- Modify: any file with remaining hardcoded colour found by the audit

**Interfaces:** none produced.

- [ ] **Step 9.1: Audit hardcoded colour**

Run: `Select-String -Path frontend\app,frontend\components -Include *.tsx -Recurse -Pattern "#[0-9a-fA-F]{6}"` → expected: only course colour handling from API and intentional gradient/mask usage in `globals.css`-driven classes; fix anything else to use tokens.

- [ ] **Step 9.2: Audit glass placement**

Run: `Select-String -Path frontend\components -Include *.tsx -Recurse -Pattern "glass-(strong|soft|tint)"` → expected files limited to header, mobile sheet, hero, queue, dropzone, search input, mascot note. If glass appears on a table, form, or text panel, replace with a solid surface.

- [ ] **Step 9.3: Run full gates**

Run (frontend): `npm run lint` → clean; `npm run build` → success.
Run (backend, unchanged sanity): `.\.venv\Scripts\python -m pytest tests/ --no-header -rN` in `backend/` → 155 passed (or the current baseline count).
Record the actual output in the task report; do not claim success without it.

- [ ] **Step 9.4: Responsive and state matrix**

Manual pass at 375 / 768 / 1280 px for: login, dashboard (empty + populated), courses, course detail, files, uploads, smart organizer, assignments, search, settings, 404. For each, check: no horizontal scroll, one gradient max, Kopi not duplicated in a section, tables solid, focus visible.

- [ ] **Step 9.5: Update docs**

`docs/design-visual-kopi.md`: add a "Status" line under the title — implemented, mascot image assets pending.
`README.md`: one short paragraph on the coral/peach design system and that the UI is Bahasa Indonesia.
`docs/architecture.md`: note that colours come from `frontend/app/globals.css` tokens and that legacy scales are compatibility aliases.

- [ ] **Step 9.6: Commit**

```bash
git add docs README.md frontend
git commit -m "docs(ui): document warm design system and record redesign verification"
```

---

## Self-Review Notes

- **Spec coverage:** tokens (§3), gradients (§4), glass (§5), mascot poses and rules (§6), typography/radius (§7), dashboard (§8), per-page integration (§9), accessibility (§10), impact order (§11), acceptance criteria (§12) — each maps to Tasks 1–9.
- **Deliberate deviations from the spec text, recorded:** `fg-subtle` uses `#8A716A` for placeholder contrast; solid brand is `coral-700` and the CTA gradient is `coral-700 → coral-800`; legacy scales remain as a remapped compatibility layer instead of being deleted (deleting them turns missed classes into invisible text without a build error). All three are already reflected in `docs/design-visual-kopi.md`.
- **Deferred:** mascot image assets and the render pipeline (§6.4) are out of scope until assets are approved; Task 4 ships the stage and slot only.
