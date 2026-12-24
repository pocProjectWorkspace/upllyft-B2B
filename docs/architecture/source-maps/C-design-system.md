# C — Design System & Visual/UX Language (upllyft-parent, read-only survey)

Source repo: `C:/Users/UdayaSampanthan/Projects/upllyft-parent` (pnpm + Turborepo; `apps/web-main` = Next.js 16.1.6 / React 19.2.3 / Tailwind v4 / Radix UI; shared UI = `packages/ui` (`@upllyft/ui`); shared config = `packages/config`).
Everything below cites a file path. Anything not literally in the repo is marked **(inferred)**.

---

## 1. Design tokens

### 1.1 Token sources (there are four, and they overlap)

| # | File | Role |
|---|------|------|
| 1 | `packages/config/tailwind.config.js` | Legacy Tailwind v3-style preset (teal scale + `fontFamily.sans`). **Not referenced by web-main's Tailwind v4 CSS pipeline** — web-main has no `tailwind.config.*` and `apps/web-main/postcss.config.mjs` only loads `@tailwindcss/postcss`. (inferred: kept for the older `apps/web-*` satellites) |
| 2 | `apps/web-main/src/app/globals.css` | **Canonical for the hub app.** `@import "tailwindcss"` + `@theme inline { … }` + body defaults + OneVoice theme override + merged screening/admin CSS |
| 3 | `packages/ui/src/styles.css` | Shared utility classes (`.card-hover`, `.glass`, `.gradient-*`, `.nav-active`, `.sidebar-active`, `.fade-in`); imported by globals.css |
| 4 | `docs/design-system.html` | Static Tailwind-CDN mock-up (1259 lines) with its own `tailwind.config` teal scale and `<style>` utilities — see §9 for divergences |

### 1.2 Tailwind v4 entry (verbatim) — `apps/web-main/src/app/globals.css` lines 1–38

```css
@import "tailwindcss";
@import "../../../../packages/ui/src/styles.css";
@plugin "tailwindcss-animate";
@source "../../../../packages/ui/src/**/*.{ts,tsx}";

@theme inline {
  --color-teal-50: #f0fdfa;
  --color-teal-100: #ccfbf1;
  --color-teal-200: #99f6e4;
  --color-teal-300: #5eead4;
  --color-teal-400: #2dd4bf;
  --color-teal-500: #14b8a6;
  --color-teal-600: #0d9488;
  --color-teal-700: #0f766e;
  --color-teal-800: #115e59;
  --color-teal-900: #134e4a;

  --color-pink-50: #fdf2f8;
  --color-pink-100: #fce7f3;
  --color-pink-200: #fbcfe8;
  --color-pink-300: #f9a8d4;
  --color-pink-400: #f472b6;
  --color-pink-500: #ec4899;
  --color-pink-600: #db2777;
  --color-pink-700: #be185d;
  --color-pink-800: #9d174d;
  --color-pink-900: #831843;

  --color-rose-500: #f43f5e;
  --color-rose-600: #e11d48;

  --font-sans: "Inter", system-ui, sans-serif;
}

body {
  font-family: var(--font-sans);
  background: #f8fafb;
  color: #171717;
}
```

Notes:
- The teal/pink/rose values are identical to Tailwind's stock palette; the `@theme inline` block pins them (and is what the `@source` line needs so classes in `packages/ui` are generated).
- Body background is **`#f8fafb`** (a custom near-white, not a Tailwind gray), body text `#171717` (= Tailwind `neutral-900`).
- Gray scale, green/amber/red/blue/purple/yellow etc. are **Tailwind v4 defaults** — no override anywhere in the repo (inferred from absence; grep of `--color-gray` returns nothing).

### 1.3 Legacy preset (verbatim) — `packages/config/tailwind.config.js`

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        teal: {
          50: '#f0fdfa', 100: '#ccfbf1', 200: '#99f6e4', 300: '#5eead4', 400: '#2dd4bf',
          500: '#14b8a6', 600: '#0d9488', 700: '#0f766e', 800: '#115e59', 900: '#134e4a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
};
```

### 1.4 Shared utility classes (verbatim) — `packages/ui/src/styles.css`

```css
.card-hover { transition: transform 200ms ease, box-shadow 200ms ease; }
.card-hover:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 25px -5px rgba(13, 148, 136, 0.15),
              0 4px 10px -6px rgba(13, 148, 136, 0.1);
}
.glass { background: rgba(255, 255, 255, 0.8); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); }

.gradient-teal   { background: linear-gradient(135deg, #14b8a6, #0f766e); }
.gradient-blue   { background: linear-gradient(135deg, #60a5fa, #2563eb); }
.gradient-purple { background: linear-gradient(135deg, #c084fc, #9333ea); }
.gradient-pink   { background: linear-gradient(135deg, #f472b6, #ec4899); }
.gradient-orange { background: linear-gradient(135deg, #f97316, #ea580c); }
.gradient-dark   { background: linear-gradient(135deg, #1e293b, #0f172a); }

.nav-active { background-color: #f0fdfa; /* teal-50 */ color: #0f766e; /* teal-700 */ font-weight: 500; }

.sidebar-active { position: relative; background-color: #f0fdfa; color: #0f766e; font-weight: 500; }
.sidebar-active::before {
  content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
  background: linear-gradient(to bottom, #14b8a6, #0f766e); border-radius: 0 2px 2px 0;
}
.progress-ring { transform: rotate(-90deg); }
.hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.hide-scrollbar::-webkit-scrollbar { display: none; }

@keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
.fade-in { animation: fadeIn 300ms ease-out forwards; }
```

**Divergence:** `globals.css` lines 246–249 re-declare `.sidebar-active` (merged from the old web-admin) and, because it is imported *after* styles.css, it **wins**:

```css
/* ── Merged from web-admin (clinic admin sidebar) ─────────────── */
.sidebar-active {
  background: linear-gradient(90deg, rgba(13, 148, 136, 0.1) 0%, transparent 100%);
  border-left: 3px solid #0d9488;
}
```
In practice neither `.sidebar-active` nor `.nav-active` is used by the live sidebars — they all use inline Tailwind `bg-teal-50 text-teal-700` (see §4).

### 1.5 Mira motion keyframes — `apps/web-main/src/app/globals.css` lines 39–51

```css
@keyframes mira-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes mira-ping  { 0% { transform: scale(1); opacity: 0.75; } 75%, 100% { transform: scale(1.6); opacity: 0; } }
.scrollbar-hide::-webkit-scrollbar { display: none; }
.scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
```
Used by the FAB pulse: `style={{ animation: 'mira-ping 3s cubic-bezier(0, 0, 0.2, 1) infinite' }}` (`apps/web-main/src/components/mira/mira-fab.tsx` line 43).

### 1.6 Progress ring CSS (merged from web-screening) — `globals.css` lines 157–172

```css
.progress-ring { transform: rotate(-90deg); }
.progress-ring__circle-bg { fill: none; stroke: #e5e7eb; stroke-width: 6; }
.progress-ring__circle { fill: none; stroke-width: 6; stroke-linecap: round; transition: stroke-dashoffset 0.6s ease; }
```

### 1.7 Typography

- Font family token: `--font-sans: "Inter", system-ui, sans-serif;` (`globals.css` line 32) → `body { font-family: var(--font-sans) }`.
- **Inter is never loaded** in web-main: `grep -rnE "next/font|fonts.googleapis|@font-face" apps/web-main/src` returns nothing; `apps/web-main/src/app/layout.tsx` has no font import and `<body className="antialiased">` only. So in production the UI renders in **system-ui** unless Inter is installed locally (inferred consequence). `docs/design-system.html` line 8 *does* load it: `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap`.
- `apps/landing/app/layout.tsx` lines 2–12 uses a different pairing via `next/font/google`: `Playfair_Display` (`--font-playfair`) + `DM_Sans` (`--font-dm-sans`) — landing-only, not the app brand.
- No custom type scale; Tailwind defaults. Observed conventions (grep histogram over `apps/web-main/src`):
  - Page title: `text-2xl font-bold text-gray-900` (107 uses) — e.g. `apps/web-main/src/app/admin/users/page.tsx` line 119
  - Page subtitle: `text-gray-500 mt-1` / `text-sm text-gray-500 mt-1` (`admin/users/page.tsx` line 120; `clinic/patients/page.tsx` line 141)
  - Card/section title: `text-lg font-semibold text-gray-900` (75) + `mb-4` (28) / `mb-2` (20)
  - Secondary title: `text-xl font-bold text-gray-900` (36), `text-xl font-semibold text-gray-900` (32)
  - Stat value: `text-2xl font-bold text-gray-900` (`packages/ui/src/components/StatCard.tsx`)
  - Table header: `text-xs font-medium text-gray-500 uppercase tracking-wider` (`clinic/patients/page.tsx` line 353) or `font-medium text-gray-500` (`packages/ui/src/components/table.tsx` line 66)
  - Eyebrow/label: `text-xs font-semibold text-gray-500 uppercase tracking-wide` (`packages/ui/src/components/select.tsx` line 108)
  - Body: `text-sm text-gray-700`; muted: `text-sm text-gray-500`; faint: `text-xs text-gray-400`

### 1.8 Spacing, radius, shadow, breakpoints, z-index, motion

- **Spacing:** Tailwind defaults; no custom scale (inferred from absence).
- **Radius** (histogram over `apps/web-main/src` + `packages/ui/src`): `rounded-xl` 922, `rounded-full` 556, `rounded-2xl` 554, `rounded-lg` 470, `rounded` 71, `rounded-md` 39, `rounded-[10px]` 12, `rounded-[18px]` 9, `rounded-sm` 7, `rounded-[14px]` 6.
  Convention: **cards `rounded-2xl`**, **controls/buttons/inputs/menus `rounded-xl`**, **menu items/tabs/pills `rounded-lg`**, **badges/avatars `rounded-full`**.
- **Shadow:** `shadow-sm` 144 (cards), `shadow-md` 39 (primary button), `shadow-lg` 38 (popovers/dialogs), `hover:shadow-md` 33 (card hover), `shadow-xl` 24, `hover:shadow-lg` 16, `shadow-2xl` 2 (Mira panel). Custom teal-tinted shadow in `.card-hover` (§1.4).
- **Breakpoints:** Tailwind v4 defaults — sm 40rem/640px, md 48rem/768px, lg 64rem/1024px, xl 80rem/1280px, 2xl 96rem/1536px (inferred; no `--breakpoint-*` override). `md` (768px) is the header's collapse point: `if (window.innerWidth >= 768) setMobileNavOpen(false);` (`packages/ui/src/layouts/AppHeader.tsx` line 63).
- **Z-index** (histogram): `z-50` 46 (header, dialogs, dropdowns, FAB), `z-10` 23, `z-40` 8 (fixed sidebars, clinic header), `z-20` 3, `z-[100]` 2 (toast viewport), `z-30` 2, `z-[49]` 1 (Mira backdrop), `z-[200]` 1 (Select content, `select.tsx` line 73).
  Layering: sidebar 40 < sticky header 50 = dialog/dropdown/FAB 50 < toast 100 < select popover 200.
- **Motion:** `transition-colors` 420, `transition-all` 100, `transition-shadow` 35, `transition-transform` 15, `transition-opacity` 10; `duration-200` 32, `duration-300` 6, `duration-500` 6, `duration-150` 1. Enter/exit animations come from `tailwindcss-animate` (`@plugin "tailwindcss-animate"`, `apps/web-main/package.json` `"tailwindcss-animate": "^1.0.7"`) using `data-[state=open]:animate-in … fade-in-0 zoom-in-95 slide-in-from-*`. `framer-motion ^12.34.2` is used only in 4 files (Mira FAB/panel) and loaded via `next/dynamic` (`apps/web-main/src/app/providers.tsx` lines 14–15).
- **Reduced motion:** none. `grep prefers-reduced-motion|motion-reduce|useReducedMotion` → 0 hits.

### 1.9 Gradient recipes (the brand)

| Use | Class string | Source |
|-----|--------------|--------|
| Primary button | `bg-gradient-to-r from-teal-500 to-teal-600 text-white hover:from-teal-600 hover:to-teal-700 shadow-md hover:shadow-lg` | `packages/ui/src/components/Button.tsx` |
| AlertDialog action | `bg-gradient-to-r from-teal-500 to-teal-600 text-white hover:from-teal-600 hover:to-teal-700 shadow-md` | `packages/ui/src/components/alert-dialog.tsx` line 88 |
| Mira FAB | `w-14 h-14 rounded-full bg-gradient-to-r from-teal-500 to-teal-600 shadow-lg hover:shadow-xl text-white` | `apps/web-main/src/components/mira/mira-fab.tsx` line 55 |
| Mira panel header | `h-16 bg-gradient-to-r from-teal-500 to-teal-600 px-4 flex items-center gap-3` | `apps/web-main/src/components/mira/mira-panel.tsx` ~line 111 |
| MiraNudge banner | `rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 p-4 sm:p-5 text-white` | `packages/ui/src/mira-nudge.tsx` line 56 |
| Avatar fallback (teal) | `bg-gradient-to-br from-teal-400 to-teal-600` | `packages/ui/src/components/Avatar.tsx` |
| Icon tile | `w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center` | 4 uses in `apps/web-main/src` |
| CSS utility | `.gradient-teal { linear-gradient(135deg, #14b8a6, #0f766e) }` | `packages/ui/src/styles.css` |
| Hero CTA | `bg-gradient-to-r from-teal-400 to-teal-600 text-white rounded-xl px-8 py-3 font-semibold shadow-md` | 4 uses in `apps/web-main/src` |
| Org brand | `--org-gradient: linear-gradient(to right, ${primary}, ${secondary})` | `apps/web-main/src/components/org/org-theme.ts` |

CLAUDE.md line 145: "Brand: teal gradient (teal-400 → teal-600), rounded corners, subtle shadows." In code the dominant button gradient is **teal-500 → teal-600**; teal-400 → teal-600 is used for avatars/icon tiles/hero CTAs.

### 1.10 Dark mode

**None.** `grep -rhoE 'dark:[a-z-]+'` over web-main + ui → 0; no `prefers-color-scheme`, no `darkMode` config, no theme toggle. The only "theme" mechanism is the **OneVoice SSO re-skin**: `html[data-theme="onevoice"]` selectors in `globals.css` (lines 52–155, 174–245) remap every `bg-/text-/border-/from-/to-teal-*` and `pink-*` utility to Tailwind blue (`#eff6ff … #1e3a8a`, accent `#2563eb`) and body bg to `#f5f7fa`. Set by `packages/api-client` AuthProvider when `user.ssoSource === "onevoice"` (comment in globals.css lines 56–57). Per-org theming uses CSS vars from `org-theme.ts` (§4.3).

---

## 2. `packages/ui` (@upllyft/ui)

### 2.1 package.json (verbatim deps) — `packages/ui/package.json`

```json
"exports": { ".": "./src/index.ts", "./styles.css": "./src/styles.css" },
"peerDependencies": { "react": "^18.0.0 || ^19.0.0", "react-dom": "^18.0.0 || ^19.0.0", "react-hook-form": "^7.0.0" },
"dependencies": {
  "@radix-ui/react-alert-dialog": "^1.1.15", "@radix-ui/react-checkbox": "^1.3.3", "@radix-ui/react-dialog": "^1.1.15",
  "@radix-ui/react-dropdown-menu": "^2.1.16", "@radix-ui/react-label": "^2.1.8", "@radix-ui/react-popover": "^1.1.15",
  "@radix-ui/react-progress": "^1.1.8", "@radix-ui/react-radio-group": "^1.3.8", "@radix-ui/react-scroll-area": "^1.2.10",
  "@radix-ui/react-select": "^2.2.6", "@radix-ui/react-separator": "^1.1.8", "@radix-ui/react-slider": "^1.3.6",
  "@radix-ui/react-slot": "^1.2.4", "@radix-ui/react-switch": "^1.2.6", "@radix-ui/react-tabs": "^1.1.13",
  "@radix-ui/react-toast": "^1.2.15", "@radix-ui/react-tooltip": "^1.2.8",
  "class-variance-authority": "^0.7.1", "clsx": "^2.1.1", "lucide-react": "^0.563.0", "tailwind-merge": "^3.4.0",
  "@upllyft/api-client": "workspace:*"
}
```
Ships **source TS** (no build; `main`/`types` → `./src/index.ts`). Consumers must `@source` it (globals.css line 4).

### 2.2 File listing — `find packages/ui/src -type f | sort`

```
components/Avatar.tsx  Badge.tsx  Button.tsx  Card.tsx  CommandPalette.tsx  Input.tsx  ModuleCard.tsx  NavLink.tsx
components/NotificationBell.tsx  PageSkeleton.tsx  PostCard.tsx  ProgressRing.tsx  SOSButton.tsx  StatCard.tsx
components/TherapistCard.tsx  WorksheetCard.tsx  alert-dialog.tsx  alert.tsx  checkbox.tsx  dialog.tsx  dropdown-menu.tsx
components/form.tsx  label.tsx  popover.tsx  progress.tsx  radio-group.tsx  scroll-area.tsx  select.tsx  separator.tsx
components/sheet.tsx  skeleton.tsx  slider.tsx  switch.tsx  table.tsx  tabs.tsx  textarea.tsx  toast.tsx  toaster.tsx  tooltip.tsx
hooks/use-command-palette.ts  use-debounce.ts  use-intersection-observer.ts  use-toast.ts
index.ts
layouts/AppHeader.tsx  PageContainer.tsx  Sidebar.tsx
lib/utils.ts
mira-nudge.tsx
styles.css
```
Naming split: PascalCase files = hand-written Upllyft primitives (template strings, no `cn`); kebab-case files = shadcn-derived Radix wrappers (use `cn`, some `cva`).

### 2.3 `cn()` helper — `packages/ui/src/lib/utils.ts` (verbatim)

```ts
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }
```
`cva` is used in: `label.tsx`, `sheet.tsx`, `toast.tsx`, `alert.tsx` only. Button/Badge/Avatar use plain object maps.

### 2.4 `src/index.ts` exports (verbatim, condensed)

```ts
export { cn } from './lib/utils';
export { Button, type ButtonProps } ...; Card, CardProps; Avatar, AvatarProps; Badge, BadgeProps; Input, InputProps; Label;
Textarea, TextareaProps; Separator; Skeleton; Progress; Checkbox; Switch; Slider; RadioGroup, RadioGroupItem;
NotificationBell; SOSButton, SOSButtonProps;
ProgressRing; StatCard; ModuleCard; TherapistCard; WorksheetCard; PostCard (+ PostCardAuthor);
Dialog, DialogPortal, DialogOverlay, DialogClose, DialogTrigger, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription;
AlertDialog, AlertDialogPortal, AlertDialogOverlay, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter,
AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel;
DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuRadioItem,
DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuGroup, DropdownMenuPortal, DropdownMenuSub,
DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuRadioGroup;
Select, SelectGroup, SelectValue, SelectTrigger, SelectContent, SelectLabel, SelectItem, SelectSeparator, SelectScrollUpButton, SelectScrollDownButton;
Tabs, TabsList, TabsTrigger, TabsContent;
ToastProps, ToastActionElement, ToastProvider, ToastViewport, Toast, ToastTitle, ToastDescription, ToastClose, ToastAction; Toaster;
Tooltip, TooltipTrigger, TooltipContent, TooltipProvider; Popover, PopoverTrigger, PopoverContent; ScrollArea, ScrollBar;
Sheet, SheetPortal, SheetOverlay, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetFooter, SheetTitle, SheetDescription;
Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption;
Alert, AlertTitle, AlertDescription;
useFormField, Form, FormItem, FormLabel, FormControl, FormDescription, FormMessage, FormField;
useToast, toast; useDebounce; useIntersectionObserver; useCommandPalette;
CommandPalette, CommandPaletteProvider, useCommandPaletteContext (+ types);
MiraNudge, MiraNudgeProps;
AppHeader, AppHeaderProps, NavItem; Sidebar, SidebarProps, SidebarItem; PageContainer, PageContainerProps;
NavLink, NavLinkProps; PageSkeleton, PageSkeletonProps;
```

### 2.5 Component-by-component recipes

**Button** — `packages/ui/src/components/Button.tsx` (no Radix, no cva)
```ts
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary'|'secondary'|'outline'|'ghost'; size?: 'sm'|'md'|'lg'; }
```
```
base:      inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed
primary:   bg-gradient-to-r from-teal-500 to-teal-600 text-white hover:from-teal-600 hover:to-teal-700 shadow-md hover:shadow-lg
secondary: bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200
outline:   border border-gray-300 text-gray-700 hover:bg-gray-50
ghost:     text-gray-600 hover:bg-gray-100 hover:text-gray-900
sm: px-3 py-1.5 text-sm   md: px-4 py-2 text-sm   lg: px-6 py-3 text-base
```
No `destructive` variant (CLAUDE.md line 163); pages compose it ad hoc: `variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50"` (`admin/users/page.tsx` line ~243). **No focus-visible ring on Button.**

**Card** — `Card.tsx`: `interface CardProps extends HTMLAttributes<HTMLDivElement> { children: ReactNode; hover?: boolean }`
```
bg-white rounded-2xl border border-gray-100 shadow-sm
hover → + hover:shadow-md hover:-translate-y-0.5 transition-[box-shadow,transform] duration-200
```
Plain div, no sub-components (CLAUDE.md line 161). Padding is the caller's (`p-4` filters, `p-5` stats, `p-6` panels).

**Badge** — `Badge.tsx`: `interface BadgeProps { children; color?: 'teal'|'green'|'yellow'|'red'|'blue'|'purple'|'gray'; className? }`
```
base: inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
teal: bg-teal-100 text-teal-700   green: bg-green-100 text-green-700   yellow: bg-yellow-100 text-yellow-700
red: bg-red-100 text-red-700      blue: bg-blue-100 text-blue-700      purple: bg-purple-100 text-purple-700   gray: bg-gray-100 text-gray-700
```

**Avatar** — `Avatar.tsx`: `interface AvatarProps { src?: string; name?: string | null; size?: 'sm'|'md'|'lg'|'xl'; className? }`
```
sizes: sm w-8 h-8 text-xs | md w-10 h-10 text-sm | lg w-12 h-12 text-base | xl w-16 h-16 text-lg
img:  {size} rounded-full object-cover            (plain <img>, not next/image)
fallback: {size} rounded-full bg-gradient-to-br {gradient} flex items-center justify-center text-white font-semibold
gradients: from-teal-400 to-teal-600 | from-blue-400 to-blue-600 | from-purple-400 to-purple-600 | from-pink-400 to-pink-600 | from-amber-400 to-amber-600
```
Initials: `name.trim().split(/\s+/).map(n=>n[0]).join('').toUpperCase().slice(0,2)`; gradient index = sum of charCodes % 5; empty name → `'User'`.

**Input** — `Input.tsx`: `interface InputProps extends InputHTMLAttributes { label?: string; error?: string; variant?: 'default'|'search' }` — wraps in `<div className="w-full">`, label `block text-sm font-medium text-gray-700 mb-1`, inline SVG search icon `absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400`.
```
w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none transition-colors
search: + pl-10      error: + border-red-300 focus:border-red-500 focus:ring-red-500/20
error msg: <p className="mt-1 text-xs text-red-500">
```

**Textarea** — `textarea.tsx`: `flex min-h-[80px] w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/20 focus-visible:border-teal-500 disabled:cursor-not-allowed disabled:opacity-50`

**Label** — `label.tsx` (Radix Label + cva): `text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70`

**Skeleton** — `skeleton.tsx`: `animate-pulse rounded-xl bg-gray-100`

**Separator** — `separator.tsx` (Radix): `shrink-0 bg-gray-200` + `h-[1px] w-full` | `h-full w-[1px]`

**Progress** — `progress.tsx` (Radix): root `relative h-4 w-full overflow-hidden rounded-full bg-gray-100`; indicator `h-full w-full flex-1 bg-teal-600 transition-all` with `translateX(-${100-value}%)`

**Checkbox** — `checkbox.tsx` (Radix, lucide `Check h-3.5 w-3.5`): `peer h-4 w-4 shrink-0 rounded border border-gray-300 ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-teal-600 data-[state=checked]:border-teal-600 data-[state=checked]:text-white`

**Switch** — `switch.tsx` (Radix): root `peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-teal-600 data-[state=unchecked]:bg-gray-200`; thumb `pointer-events-none block h-5 w-5 rounded-full bg-white shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0`

**RadioGroup** — `radio-group.tsx` (Radix): root `grid gap-2`; item `aspect-square h-4 w-4 rounded-full border border-gray-300 text-teal-600 ring-offset-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50`; indicator lucide `Circle h-2.5 w-2.5 fill-current`

**Slider** — `slider.tsx` (Radix): track `relative h-2 w-full grow overflow-hidden rounded-full bg-gray-200`; range `absolute h-full bg-teal-600`; thumb `block h-5 w-5 rounded-full border-2 border-teal-600 bg-white ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50`

**Select** — `select.tsx` (Radix Select; lucide ChevronDown/ChevronUp/Check)
```
trigger: flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm text-gray-900 shadow-sm transition-colors placeholder:text-gray-400 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1
content: relative z-[200] max-h-96 min-w-[8rem] overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-900 shadow-lg + animate-in/out fade/zoom/slide
viewport: p-1.5 ; popper: h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]
label:   px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide
item:    relative flex w-full cursor-pointer select-none items-center rounded-lg py-2.5 pl-3 pr-9 text-sm outline-none transition-colors hover:bg-gray-50 focus:bg-teal-50 focus:text-teal-900 data-[highlighted]:bg-teal-50 data-[highlighted]:text-teal-900 data-[disabled]:pointer-events-none data-[disabled]:opacity-50
item check: absolute right-3 … <Check className="h-4 w-4 text-teal-600" />
separator: my-1 h-px bg-gray-100
```
Note: Select trigger is `h-11` (44px) while Input is `py-2.5` (~42px) — slight height mismatch when placed side by side (inferred).

**Dialog** — `dialog.tsx` (Radix Dialog; lucide X)
```
overlay: fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0
content: fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-white p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] rounded-2xl
close:   absolute right-4 top-4 rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-gray-100  (+ <X className="h-4 w-4" /><span className="sr-only">Close</span>)
header:  flex flex-col space-y-1.5 text-center sm:text-left
footer:  flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2
title:   text-lg font-semibold leading-none tracking-tight       description: text-sm text-gray-500
```

**AlertDialog** — `alert-dialog.tsx` (Radix AlertDialog): overlay/content identical to Dialog (content `rounded-2xl`); header `flex flex-col space-y-2 text-center sm:text-left`; title `text-lg font-semibold`; description `text-sm text-gray-500`;
```
action: inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-medium bg-gradient-to-r from-teal-500 to-teal-600 text-white hover:from-teal-600 hover:to-teal-700 shadow-md transition-all disabled:opacity-50 disabled:pointer-events-none
cancel: inline-flex items-center justify-center rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-all disabled:opacity-50 disabled:pointer-events-none mt-2 sm:mt-0
```

**Sheet** — `sheet.tsx` (Radix Dialog + cva `sheetVariants`)
```
base: fixed z-50 gap-4 bg-white p-6 shadow-lg transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:duration-500
top:    inset-x-0 top-0 border-b …slide-in-from-top       bottom: inset-x-0 bottom-0 border-t …slide-in-from-bottom
left:   inset-y-0 left-0 h-full w-3/4 border-r …slide-in-from-left sm:max-w-sm
right:  inset-y-0 right-0 h-full w-3/4 border-l …slide-in-from-right sm:max-w-sm   (default)
title: text-lg font-semibold text-gray-900
```

**DropdownMenu** — `dropdown-menu.tsx` (Radix): content `z-50 min-w-[8rem] overflow-hidden rounded-xl border bg-white p-1 shadow-lg` + animate-in/out; item `relative flex cursor-default select-none items-center rounded-lg px-2 py-1.5 text-sm outline-none transition-colors focus:bg-gray-100 focus:text-gray-900 data-[disabled]:pointer-events-none data-[disabled]:opacity-50`; label `px-2 py-1.5 text-sm font-semibold`; separator `-mx-1 my-1 h-px bg-gray-100`; shortcut `ml-auto text-xs tracking-widest opacity-60`.

**Popover** — `popover.tsx` (Radix): `z-50 w-72 rounded-xl border bg-white p-4 shadow-lg outline-none` + animate-in/out.

**Tooltip** — `tooltip.tsx` (Radix): `z-50 overflow-hidden rounded-lg border bg-white px-3 py-1.5 text-sm shadow-md animate-in fade-in-0 zoom-in-95 …` (light tooltip; the Mira FAB uses a dark ad-hoc one `bg-gray-900 text-white text-xs rounded-lg`).

**Tabs** — `tabs.tsx` (Radix Tabs)
```
list:    inline-flex h-10 items-center justify-center rounded-xl bg-gray-100 p-1 text-gray-500
trigger: inline-flex items-center justify-center whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ring-offset-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm
content: mt-2 ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2
```

**Table** — `table.tsx` (plain HTML, shadcn-style)
```
wrapper: <div className="relative w-full overflow-auto">   table: w-full caption-bottom text-sm
thead: [&_tr]:border-b      tbody: [&_tr:last-child]:border-0     tfoot: border-t bg-gray-100/50 font-medium [&>tr]:last:border-b-0
tr:  border-b transition-colors hover:bg-gray-100/50 data-[state=selected]:bg-gray-100
th:  h-12 px-4 text-left align-middle font-medium text-gray-500 [&:has([role=checkbox])]:pr-0
td:  p-4 align-middle [&:has([role=checkbox])]:pr-0      caption: mt-4 text-sm text-gray-500
```

**Toast / Toaster / useToast** — `toast.tsx`, `toaster.tsx`, `hooks/use-toast.ts` (Radix Toast + cva; shadcn memory-store pattern, `TOAST_LIMIT = 1`, `TOAST_REMOVE_DELAY = 1000000`)
```
viewport: fixed top-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]
root:     group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-xl border p-6 pr-8 shadow-lg transition-all data-[swipe=…] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-top-full data-[state=open]:sm:slide-in-from-bottom-full
default: border bg-white text-gray-900   destructive: destructive group border-red-500 bg-red-500 text-white   success: border-teal-500 bg-teal-500 text-white
title: text-sm font-semibold   description: text-sm opacity-90
close: absolute right-2 top-2 rounded-md p-1 text-gray-900/50 opacity-0 transition-opacity hover:text-gray-900 focus:opacity-100 focus:outline-none focus:ring-2 group-hover:opacity-100 …
```
Mounted once: `apps/web-main/src/app/toast-provider.tsx` → `<Toaster />` inside `layout.tsx`. Usage: `toast({ title: 'Failed to ban user', variant: 'destructive' })` (`admin/users/page.tsx` line 112). 100 files use `useToast`/`toast(`; **sonner is not used** (0 refs).

**Alert** — `alert.tsx` (cva): base `relative w-full rounded-xl border p-4 [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-gray-900`; `default: bg-white text-gray-900`; `destructive: border-red-500/50 text-red-600 [&>svg]:text-red-600`; `success: border-teal-500/50 bg-teal-50 text-teal-800 [&>svg]:text-teal-600`; `warning: border-yellow-500/50 bg-yellow-50 text-yellow-800 [&>svg]:text-yellow-600`. `role="alert"`.

**Form** — `form.tsx` (react-hook-form + Radix Slot; shadcn verbatim). `FormItem` `space-y-2`; `FormLabel` adds `text-red-500` on error; `FormControl` sets `aria-describedby` / `aria-invalid`; `FormDescription` `text-sm text-gray-500`; `FormMessage` `text-sm font-medium text-red-500`. **Unused in web-main** (0 imports of `react-hook-form` in `apps/web-main/src` despite it being a dependency).

**ScrollArea** — `scroll-area.tsx` (Radix): thumb `relative flex-1 rounded-full bg-gray-200`.

**StatCard** — `StatCard.tsx`: `interface StatCardProps { icon: ReactNode; value: string|number; label: string; trend?: { value: number; isPositive: boolean }; className? }`
```
<Card className="p-5">  icon tile: p-2 bg-teal-50 rounded-xl text-teal-600   trend: text-xs font-medium text-green-600|text-red-600 (+N%)
value: mt-3 text-2xl font-bold text-gray-900     label: text-sm text-gray-500
```

**ModuleCard** — `ModuleCard.tsx`: `{ icon, title, description, href, gradient: string }` → `<Card hover className="p-6 group">`, icon tile `w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white mb-4`, title `text-lg font-semibold text-gray-900 group-hover:text-teal-600 transition-colors`, desc `mt-1 text-sm text-gray-500`.

**ProgressRing** — `ProgressRing.tsx`: `{ value, max=100, size=80, strokeWidth=6, color='#14b8a6', label }`; SVG `-rotate-90`, track `#e5e7eb`, `strokeLinecap="round"`, `transition-all duration-500`; value text `mt-1 text-lg font-bold text-gray-900`.

**PageSkeleton** — `PageSkeleton.tsx` (quoted in §5.1).

**PageContainer** — `layouts/PageContainer.tsx`: `max-w-7xl mx-auto px-4 sm:px-6 py-6`.

**Sidebar** — `layouts/Sidebar.tsx` (collapsible, generic): `interface SidebarItem { label; href; icon: ReactNode; active? }`
```
aside: {collapsed ? 'w-16' : 'w-60'} bg-white border-r border-gray-100 flex flex-col transition-all duration-200
nav: flex-1 px-2 space-y-1
item: flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors  + active ? 'bg-teal-50 text-teal-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
```
(Uses `<a href>` — hard navigation; live shells re-implement this with `next/link`, §4.)

**AppHeader** — `layouts/AppHeader.tsx` (388 lines; see §3.1).

**NavLink** — `NavLink.tsx`: renders host app's `Link` from `useNavigation()` (`@upllyft/api-client`), falls back to `<a>`.

**SOSButton** — `SOSButton.tsx`: `{ onActivate?; compact?; className? }`; compact: `flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors`; floating variant has `animate-ping` white dot.

**NotificationBell** — `NotificationBell.tsx` (293 lines): trigger `relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors`; count badge `absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white leading-none`; panel `absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-lg border border-gray-100 z-50 overflow-hidden`; spinner `h-6 w-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin`; unread dot `h-2 w-2 rounded-full bg-teal-500`; empty state `flex flex-col items-center justify-center py-12 px-4` + icon `h-10 w-10 text-gray-300 mb-3` + `text-sm text-gray-500 font-medium`.

**CommandPalette** — `CommandPalette.tsx` (Dialog-based, `sm:max-w-lg p-0 gap-0 overflow-hidden`): input `flex-1 py-3 px-3 text-sm text-gray-900 placeholder:text-gray-400 bg-transparent border-none outline-none focus:ring-0`; kbd hint `hidden sm:inline-flex items-center rounded-md border border-gray-200 px-1.5 py-0.5 text-[10px] font-mono text-gray-400`; group label `px-4 py-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider`.

**MiraNudge** — `mira-nudge.tsx`: teal gradient banner (§1.9); chip `inline-flex items-center gap-1.5 px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full text-sm font-medium text-white transition-colors`; avatar `/Mira.png` `w-10 h-10 rounded-full object-cover shadow-lg`.

**TherapistCard / WorksheetCard / PostCard** — consumer-domain cards; PostCard root `bg-white rounded-2xl border border-gray-100 shadow-sm p-5`; footer dividers `mt-4 pt-3 border-t border-gray-100`; verified check `w-4 h-4 text-teal-500`; tag chips `text-[10px] text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded`.

---

## 3. Composite / layout components in `apps/web-main/src/components`

Top-level files: `app-frame.tsx`, `app-image.tsx`, `child-form-wizard.tsx`, `sign-out-button.tsx`, `skeletons.tsx`; dirs `dashboard/ feed/ intake/ legal/ library-resources/ mira/ moments/ onboarding/ org/ profile/`.

### 3.1 AppFrame + AppHeader (global chrome)
- `apps/web-main/src/components/app-frame.tsx`: mounts `<AppHeader currentApp>` once in root layout; hides it for `NO_HEADER_PREFIXES = ['/login','/register','/forgot-password','/reset-password','/callback','/accept-invitation','/onboarding','/admin','/org']`; maps merged sections (`/community`, `/screening`, `/booking`, `/resources`, `/cases`, `/clinic`→`admin`, `/clinic-portal`→`portal`) to the active nav pill.
- Header bar (`packages/ui/src/layouts/AppHeader.tsx`):
```
header: sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100
inner:  max-w-7xl mx-auto px-4 sm:px-6  >  flex items-center justify-between h-14 md:h-16
logo:   <img src="/logo.png" alt="Upllyft" className="h-7 md:h-8 w-auto" />
nav (desktop): hidden md:flex items-center gap-1 min-w-0 overflow-hidden
nav pill: px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap + active ? 'bg-teal-50 text-teal-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
divider between global/local nav: w-px h-5 bg-gray-200 mx-1
hamburger (mobile): md:hidden p-2 -ml-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors  aria-label="Toggle navigation menu"
right cluster: flex items-center gap-1.5 sm:gap-3 flex-shrink-0 relative z-10  (SOS, messages, NotificationBell, user menu)
user menu button: flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-50 transition-colors  + Avatar size="sm" + hidden sm:block text-sm font-medium text-gray-700 max-w-[120px] truncate
user dropdown: absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50
dropdown item: flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-teal-50 transition-colors  (icon w-4 h-4 text-teal-600)
sign out: flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors
mobile drawer: md:hidden border-t border-gray-100 bg-white/95 backdrop-blur-md > nav max-w-7xl mx-auto px-4 py-3 space-y-1 ; item block px-3 py-2.5 rounded-lg text-sm font-medium
loading placeholder: same header with aria-busy="true" and pulse bars h-6 rounded-lg bg-gray-100 animate-pulse
```

### 3.2 Page container
- `packages/ui/src/layouts/PageContainer.tsx`: `max-w-7xl mx-auto px-4 sm:px-6 py-6`.
- Skeleton frames use `max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6` (`components/skeletons.tsx`, `PageSkeleton.tsx`).
- Other container widths seen (histogram): `max-w-md mx-auto` 14, `max-w-sm mx-auto` 10, `max-w-3xl mx-auto space-y-6` 8, `max-w-3xl mx-auto px-4 sm:px-6 py-8` 8 (forms/detail), `max-w-4xl mx-auto` 6, `max-w-lg mx-auto px-4 py-16 text-center` 4 (empty/error pages).

### 3.3 Page header recipe (observed, no shared component)
```tsx
<div className="space-y-6">                                        // admin/users/page.tsx 117
  <div>
    <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
    <p className="text-gray-500 mt-1">Search, filter, and manage platform users</p>
  </div>
```
With actions (`clinic/patients/page.tsx` 138–160): `flex items-center justify-between` → title block + `flex items-center gap-2` buttons; toggle chip `flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl transition-colors` + active `bg-amber-100 text-amber-800` / inactive `bg-white border border-gray-200 text-gray-600 hover:bg-gray-50`.

### 3.4 Stat cards
`StatCard` from `@upllyft/ui` (§2.5) in a grid: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4` (`app/admin/page.tsx` line 44); clickable wrapper `block rounded-2xl hover:shadow-md transition-shadow` (line 55). Loading: `<Card className="p-5">` with Skeletons. Panels below: `grid grid-cols-1 lg:grid-cols-2 gap-6` + `<Card className="p-6">`.

### 3.5 Data tables
Two flavours:
1. `@upllyft/ui` `<Table>` inside `<Card>` (`admin/users/page.tsx` 150–273) — see §2.5; empty row `<TableCell colSpan={6} className="text-center py-8 text-gray-400">No users found</TableCell>`; loading rows of `<Skeleton className="h-5 w-40" />`.
2. Hand-rolled (`clinic/patients/page.tsx` 348–380):
```
wrapper: bg-white rounded-2xl border border-gray-100 overflow-hidden > overflow-x-auto > table.w-full
thead tr: border-b border-gray-100 ; th: text-left px-5 py-3.5 text-xs font-medium text-gray-500 uppercase tracking-wider
tbody: divide-y divide-gray-50 ; tr: hover:bg-gray-50/50 transition-colors ; td: px-5 py-3.5
```

### 3.6 Filter bars
- Card filter bar: `<Card className="p-4"><div className="flex flex-col sm:flex-row gap-3"> <Input placeholder="Search by name or email..."/> <SelectTrigger className="w-40">` (`admin/users/page.tsx` 124–147).
- Chip filter panel: `bg-white border border-gray-200 rounded-xl p-4 space-y-3`; chips `px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors`; "Clear all" `text-xs text-teal-600 hover:text-teal-700 font-medium` (`clinic/patients/page.tsx` 200–215).

### 3.7 Dialogs / sheets
Radix Dialog/AlertDialog/Sheet from `@upllyft/ui` (§2.5). Mira panel is a custom slide-over: backdrop `fixed inset-0 bg-black/20 z-[49]`, panel `fixed top-0 right-0 h-full w-full sm:w-[440px] z-50 flex flex-col bg-white shadow-2xl`, header `h-16 bg-gradient-to-r from-teal-500 to-teal-600 px-4 flex items-center gap-3 flex-shrink-0`, header text `text-white font-semibold text-lg leading-tight` / `text-teal-100 text-xs`, icon button `p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors` (`components/mira/mira-panel.tsx` 100–130).

### 3.8 Form controls
`Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `RadioGroup` from `@upllyft/ui`; forms are hand-managed state (no react-hook-form usage in web-main). Error styling see §5.5.

### 3.9 Mira FAB — `components/mira/mira-fab.tsx`
```
wrapper: fixed bottom-6 right-6 sm:bottom-6 sm:right-6 bottom-4 right-4 z-50
tooltip: absolute bottom-full right-0 mb-2 px-3 py-1.5 bg-gray-900 text-white text-xs rounded-lg whitespace-nowrap pointer-events-none  ("Talk to Mira")
pulse:   absolute inset-0 rounded-full bg-teal-400 opacity-75  style animation: 'mira-ping 3s cubic-bezier(0, 0, 0.2, 1) infinite'  (stops after 10 s)
button:  relative w-14 h-14 rounded-full bg-gradient-to-r from-teal-500 to-teal-600 shadow-lg hover:shadow-xl text-white flex items-center justify-center transition-shadow duration-300
motion:  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}; icon swap rotate ±90°, duration 0.2
```
Loaded with `next/dynamic(..., { ssr: false })` in `app/providers.tsx`.

### 3.10 SignOutButton — `components/sign-out-button.tsx`
```
sidebar: flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors   (LogOut w-5 h-5)
compact: inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-red-500 transition-colors
link:    inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-red-500 transition-colors
```

### 3.11 AppImage — `components/app-image.tsx`
`next/image` wrapper; `unoptimized` for hosts not in `next.config.ts` `images.remotePatterns` (`**.supabase.co`, `lh3.googleusercontent.com`, `flagcdn.com`, localhost in dev).

---

## 4. Visual shells: /admin, /clinic, /org

### 4.1 Admin console — `apps/web-main/src/app/admin/layout.tsx` (client component, role gate ADMIN/SUPERADMIN, inline Heroicons-style SVGs `w-5 h-5`)
```
root:    min-h-screen flex bg-gray-50/50
aside:   w-60 bg-white border-r border-gray-100 flex flex-col fixed inset-y-0 left-0 z-40
brand:   p-4 border-b border-gray-100 > <Image src="/logo.png" alt="Upllyft" className="h-8 w-auto" width={59} height={32} priority /> + <p className="mt-1 text-xs text-gray-500">Admin Console</p>
nav:     flex-1 px-2 py-3 space-y-1 overflow-y-auto
item:    flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors + isActive ? 'bg-teal-50 text-teal-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
count badge: ml-auto min-w-5 h-5 px-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold flex items-center justify-center
footer:  p-3 border-t border-gray-100 space-y-1  ("Back to App" link same item classes; <SignOutButton />)
main:    flex-1 ml-60 > max-w-7xl mx-auto px-6 py-8
loading: <DashboardSkeleton /> until role resolved
```
Active match = longest matching href prefix (comment lines 208–209). No mobile variant (sidebar is always `fixed w-60`; `ml-60` on main) — admin is desktop-only (inferred).

### 4.2 Clinic section — `app/clinic/layout.tsx` + `src/clinic/components/admin-sidebar.tsx` (lucide icons `w-5 h-5`: LayoutDashboard, Users, Stethoscope, ClipboardList, TrendingUp, MessageSquare, CreditCard, Settings)
```
layout:  flex flex-col min-h-[calc(100vh-64px)] > flex flex-1 overflow-hidden > <AdminSidebar/> + <main className="flex-1 p-6 min-w-0 overflow-y-auto">
aside:   w-60 bg-white border-r border-gray-100 flex flex-col min-h-screen sticky top-0
nav:     flex-1 px-3 py-4 space-y-1
item:    (same) flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors + bg-teal-50 text-teal-700 | text-gray-600 hover:bg-gray-50 hover:text-gray-900
disabled: flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-300 cursor-not-allowed + pill ml-auto text-[10px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded-full ("Soon")
footer:  p-4 border-t border-gray-100 > text-xs text-gray-400 text-center ("Admin Access" / "Therapist Access")
page inner: max-w-7xl mx-auto space-y-5   (clinic/patients/page.tsx 136)
```
Global `AppHeader` stays mounted above (currentApp="admin"). Legacy `clinic/components/admin-header.tsx` recipe: `h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 sticky top-0 z-40`.
`clinic-portal/layout.tsx` (parent-facing): `min-h-screen bg-gray-50/50`.

### 4.3 Org workspace — `app/org/[slug]/layout.tsx` (per-org brand via CSS vars from `components/org/org-theme.ts`)
```
root:    min-h-screen flex bg-gray-50/50   style={orgThemeVars(org)}
aside:   hidden md:flex w-64 bg-white border-r border-gray-100 flex-col fixed inset-y-0 left-0 z-40
brand:   p-4 border-b border-gray-100 > org logo w-8 h-8 rounded-lg object-cover  | fallback w-8 h-8 rounded-lg  style backgroundColor var(--org-primary-soft), initial font-bold text-sm color var(--org-primary)
nav:     flex-1 px-2 py-3 space-y-1 overflow-y-auto
item:    flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ; active → style={{ backgroundColor: 'var(--org-primary-soft)', color: 'var(--org-primary)' }} ; inactive 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
main:    flex-1 md:ml-64
mobile header: md:hidden flex items-center gap-3 p-4 bg-white border-b border-gray-100  (+ <SignOutButton variant="compact" className="ml-auto" />)
mobile nav: md:hidden flex gap-1 overflow-x-auto bg-white border-b border-gray-100 px-2 py-2 ; chip shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium
content: max-w-6xl mx-auto px-4 sm:px-6 py-6
```
`org-theme.ts` (verbatim defaults): `ORG_COLOR_DEFAULTS = { primary: '#14b8a6', secondary: '#0d9488', accent: '#f59e0b' }`; vars `--org-primary`, `--org-secondary`, `--org-accent`, `--org-primary-soft` (12% alpha), `--org-primary-border` (35%), `--org-on-primary` (WCAG luminance → `#111827` or `#ffffff`), `--org-gradient`.

### 4.4 Shell summary
| Shell | Sidebar width | Sidebar bg/border | Active item | Page bg | Content container |
|------|---------------|-------------------|-------------|---------|-------------------|
| /admin | `w-60` fixed | `bg-white border-r border-gray-100` | `bg-teal-50 text-teal-700` | `bg-gray-50/50` | `max-w-7xl mx-auto px-6 py-8` |
| /clinic | `w-60` sticky | same | same | body `#f8fafb` | `p-6` → `max-w-7xl mx-auto space-y-5` |
| /org/[slug] | `w-64` fixed, `hidden md:flex` | same | org CSS vars (teal by default) | `bg-gray-50/50` | `max-w-6xl mx-auto px-4 sm:px-6 py-6` |
| ui `Sidebar` | `w-60` / `w-16` collapsed | same | `bg-teal-50 text-teal-700` | — | — |

---

## 5. UX state patterns

### 5.1 Loading
- Rule (CLAUDE.md line 152): "No full-screen spinner gates. Use `loading.tsx` and content skeletons."
- `app/loading.tsx`, `app/clinic-portal/loading.tsx`, `app/resources/loading.tsx` → `<PageSkeleton />`.
- `packages/ui/src/components/PageSkeleton.tsx` (verbatim body):
```tsx
<div className={`max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 ${className}`} aria-busy="true" aria-live="polite">
  <div className="space-y-2">
    <Skeleton className="h-7 w-56 rounded-lg" />
    <Skeleton className="h-4 w-80 rounded-lg" />
  </div>
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
  </div>
  {Array.from({ length: blocks }).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
</div>
```
- `apps/web-main/src/components/skeletons.tsx` exports `DashboardSkeleton`, `LinesSkeleton`, `RowsSkeleton`, `ListSkeleton`, `DetailSkeleton`, `FormSkeleton`, `CardsSkeleton`, `ThreadSkeleton`, each with `bare` prop (drops page padding inside shells) and `aria-busy="true" aria-live="polite"`. `RowsSkeleton` row: `flex items-center gap-3 bg-white rounded-xl border border-gray-100 p-4` + `h-10 w-10 rounded-full` + `h-4 w-1/3` / `h-3 w-1/2` + `h-8 w-20 rounded-lg`.
- Inline spinner (rare): `h-6 w-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin` (`NotificationBell.tsx` line 250).

### 5.2 Empty states (no shared component — each page defines one)
Canonical shape (`app/clinic/patients/page.tsx` 277–297):
```tsx
<div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
  <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
    <Users className="w-8 h-8 text-teal-600" />
  </div>
  <h3 className="text-lg font-semibold text-gray-900 mb-2">No patients yet</h3>
  <p className="text-sm text-gray-500 max-w-md mx-auto">Patients will appear here once …</p>
  <button className="mt-4 text-sm text-teal-600 hover:text-teal-700 font-medium">Clear filters</button>
</div>
```
Lighter variant (`app/booking/bookings/page.tsx` `function EmptyState`): `text-center py-16` + icon `w-12 h-12 text-gray-300 mx-auto mb-4` + `text-lg font-semibold text-gray-700` + `text-gray-500 mt-1 max-w-sm mx-auto`. Dashed variant: `rounded-2xl border border-dashed border-gray-200 bg-white py-16 text-center`. Local `EmptyState` functions exist in 8 files (booking x2, clinic x4, screening, resources).

### 5.3 Error states
- **No `error.tsx` / `global-error.tsx` anywhere** in `apps/web-main/src/app` (find → 0). `react-error-boundary ^6.1.1` is a dep but used in only 1 file (`app/booking/invoices/page.tsx`).
- Inline error banner recipe (histogram): `p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl` (3) / `bg-red-50 text-red-600 text-sm rounded-xl px-4 py-3 border border-red-100` (3+2).
- Error toasts: `toast({ title: '…', variant: 'destructive' })`.
- Full-page error/not-found: `max-w-lg mx-auto px-4 py-16 text-center` (4 uses).

### 5.4 Toasts
Radix Toast via `@upllyft/ui` `useToast`/`toast` (§2.5); single `<Toaster />` in `app/toast-provider.tsx`; `TOAST_LIMIT = 1`; variants `default | destructive | success`; viewport bottom-right on `sm+`, top on mobile. No sonner.

### 5.5 Confirm dialog
`AlertDialog` (10 files, e.g. `admin/users/page.tsx` 310–329):
```tsx
<AlertDialog open={!!banTarget} onOpenChange={() => setBanTarget(null)}>
  <AlertDialogContent>
    <AlertDialogHeader><AlertDialogTitle>Ban User</AlertDialogTitle>
      <AlertDialogDescription>Are you sure you want to ban <strong>…</strong>? This action can be reversed later.</AlertDialogDescription></AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
      <AlertDialogAction onClick={handleBan} className="bg-red-600 hover:bg-red-700">{ban.isPending ? 'Banning...' : 'Ban User'}</AlertDialogAction>
```
Destructive = override action with `bg-red-600 hover:bg-red-700` (twMerge drops the gradient). `window.confirm(` still appears 7 times.
Edit dialog pattern: `<Dialog>` + `<DialogFooter><Button variant="outline">Cancel</Button><Button disabled={isPending}>{isPending ? 'Saving...' : 'Save'}</Button>`.

### 5.6 Form field errors
- Primitive: `Input error="…"` → `border-red-300 focus:border-red-500 focus:ring-red-500/20` + `<p className="mt-1 text-xs text-red-500">`. (`Input.tsx`) — but **0 pages pass `error=`**.
- Observed page pattern (`app/community/communities/create/page.tsx` 218–221):
```tsx
className={errors.description ? 'border-red-300 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}
{errors.description && <p className="mt-1 text-xs text-red-500">{errors.description}</p>}
```
- `FormMessage` (`text-sm font-medium text-red-500`) exists but is unused in web-main.

### 5.7 Table pagination (`admin/users/page.tsx` 253–271; identical in `admin/banner-ads/page.tsx` 331)
```tsx
<div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
  <span className="text-sm text-gray-500">Page {page} of {data.pages}</span>
  <Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage(p => p + 1)}>Next</Button>
</div>
```
Lists elsewhere use infinite scroll via `useIntersectionObserver` (`app/bookmarks/page.tsx` 33–45).

### 5.8 Status → colour mappings
- `admin/users/page.tsx` 44–57 (Badge `color`):
```ts
roleBadgeColor = { USER:'gray', THERAPIST:'teal', EDUCATOR:'blue', ORGANIZATION:'purple', ADMIN:'red', MODERATOR:'yellow' }
statusBadgeColor = { ACTIVE:'green', BANNED:'red', PENDING:'yellow' }
```
- `src/clinic/components/patient-status-badge.tsx` (bordered 50-tint variant, verbatim):
```ts
INTAKE:     'bg-amber-50 text-amber-700 border-amber-200'
ACTIVE:     'bg-green-50 text-green-700 border-green-200'
ON_HOLD:    'bg-gray-50 text-gray-600 border-gray-200'
DISCHARGED: 'bg-red-50 text-red-600 border-red-200'
// span: inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border {…}
```
- Sidebar pending-count badge: `bg-amber-100 text-amber-800` (`admin/layout.tsx`). Semantic convention: green=active/success, amber/yellow=pending/intake, red=banned/discharged/error, gray=inactive, teal=brand/primary role, blue/purple=secondary roles.

### 5.9 Avatar fallback
See §2.5 Avatar: two-letter initials, deterministic gradient from name hash, `'?'`/`'User'` fallbacks.

---

## 6. Icons, images, fonts, licences

### 6.1 Icons
- **lucide-react `^0.563.0`** (`packages/ui/package.json`, `apps/web-main/package.json`); 96 files import it. Older code (AppHeader, admin/layout, org layout, Input search icon) uses **inline Heroicons-outline SVG paths** (`fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}`).
- Size conventions (histogram): `w-4 h-4` 199 + `h-4 w-4` 74 (inline/button icons, 16px), `w-5 h-5` 150 (nav/sidebar, 20px), `w-3.5 h-3.5` 62 + `h-3.5 w-3.5` 14 (badges, 14px), `w-3 h-3` 38, `w-6 h-6` 24 (FAB/hero, 24px), `w-8 h-8` in empty-state tiles.
- Icon tile: `p-2 bg-teal-50 rounded-xl text-teal-600` (StatCard) / `w-12 h-12 rounded-xl bg-gradient-to-br … text-white` (ModuleCard) / `w-16 h-16 bg-teal-50 rounded-2xl` (empty state).

### 6.2 Images / brand assets (`ls -la`)
`apps/web-main/public/`: `Mira.png` 33,853 B (Mira avatar; CLAUDE.md line 171 "must exist in any app that renders the avatar"; cut from 1.6 MB), `favicon.ico` 4,286 B, `logo.png` 54,058 B (header/admin logo, rendered `h-7 md:h-8 w-auto`, intrinsic 59×32 per `admin/layout.tsx` `width={59} height={32}`), plus Next boilerplate `file.svg` 391, `globe.svg` 1,035, `next.svg` 1,375, `vercel.svg` 128, `window.svg` 385, and `google62a82064c13c4161.html` 55 (Search Console verification).
Repo-root `public/`: `Mira.png` 33,853, `Upllyft_favicon.ico` 4,286, `logo.png` 54,058 (duplicates).
`packages/ui` ships **no** image/font assets (find → none); it references `/logo.png` and `/Mira.png` by absolute URL, so a consuming app must copy them into its own `public/`.
No illustration set; empty states use lucide icons in tinted tiles.

### 6.3 Fonts
- Declared: Inter (`globals.css` `--font-sans`, `packages/config/tailwind.config.js`). **Not loaded** in web-main (no `next/font`, no Google Fonts link) → system-ui fallback in practice. Inter is OFL-licensed (inferred — licence not stated in repo).
- `docs/design-system.html` loads Inter 400/500/600/700/800 from Google Fonts.
- `apps/landing/app/layout.tsx`: `Playfair_Display` + `DM_Sans` via `next/font/google` (landing only).
- API worksheet PDFs: Nunito via Google Fonts (`apps/api/src/worksheets/templates/styles*.css`) — not UI.

### 6.4 Licences
- **No LICENSE file** at repo root (`ls LICENSE*` → none; `find -maxdepth 3 -iname LICENSE*` outside node_modules → none). All packages `"private": true`.
- No third-party asset licence notes anywhere in the repo (inferred from absence). lucide-react is ISC; Radix MIT; Inter/Nunito/DM Sans/Playfair OFL (inferred, standard upstream licences — not recorded in repo).

---

## 7. Responsiveness

- **Header collapse**: `packages/ui/src/layouts/AppHeader.tsx` — desktop nav `hidden md:flex`, hamburger `md:hidden`, drawer `md:hidden` rendered below header; height `h-14 md:h-16`; resize listener closes drawer at `>= 768`.
- **Admin sidebar**: not responsive (always `fixed w-60`, `main ml-60`).
- **Clinic sidebar**: `w-60 … sticky top-0`, no mobile variant.
- **Org sidebar**: `hidden md:flex w-64`; mobile gets a `p-4` header strip + horizontal scroll chip nav (`org/[slug]/layout.tsx` 200–240).
- **Toast viewport**: top on mobile, `sm:bottom-0 sm:right-0 … md:max-w-[420px]`.
- **Dialog footer**: `flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2`; header text `text-center sm:text-left`.
- **Sheet**: `w-3/4 … sm:max-w-sm`. **Mira panel**: `w-full sm:w-[440px]`.
- **Grid patterns** (histogram over web-main): `grid-cols-2` 48, `grid-cols-1 sm:grid-cols-2` 38, `grid-cols-1 md:grid-cols-2` 30, `grid-cols-1 md:grid-cols-2 lg:grid-cols-3` 21, `grid-cols-1 sm:grid-cols-3` 15, `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` 14, `grid-cols-1 lg:grid-cols-2` 12; stats `grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4` (admin) / `grid gap-4 sm:grid-cols-2 lg:grid-cols-4` (PageSkeleton) / `grid-cols-2 lg:grid-cols-4` (DashboardSkeleton). Gap: `gap-4` for card grids, `gap-6` for panel grids, `gap-3` for filter rows.
- **Containers**: `max-w-7xl` (hub/admin/clinic), `max-w-6xl` (org), `max-w-3xl` (forms/detail), `max-w-md`/`max-w-sm` (auth cards). Horizontal gutter always `px-4 sm:px-6` (`px-6` fixed in admin).
- `PageContainer` and skeleton frames give `py-6`/`py-8` vertical padding.

---

## 8. Accessibility

- **Focus ring recipe** (Radix wrappers): `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2` (+ `ring-offset-white` on Tabs/Textarea/Checkbox/Switch/Radio/Slider). Subtle variant for text fields: `focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none` (Input) / `focus-visible:ring-teal-500/20 focus-visible:border-teal-500` (Textarea). Select trigger and Dialog close use `focus:` (not `focus-visible:`) `ring-2 ring-teal-500 ring-offset-2`. **`Button`, `Badge`, `Card`, the hand-written `Sidebar`, `AppHeader` pills and admin/clinic/org nav links have no focus ring classes** — they rely on the browser default outline (inferred gap).
- **ARIA** (histogram, ui + web-main): `aria-label` 62, `aria-pressed` 7, `aria-checked` 6, `aria-busy` 6, `aria-selected` 5, `aria-live` 5, `aria-labelledby` 4, `aria-expanded` 2, `aria-controls` 2, `aria-modal` 1, `aria-invalid` 1 (FormControl), `aria-hidden` 1; `sr-only` 5 (Dialog/Sheet close "Close"); roles: `tablist` 5, `tab` 5, `switch` 4, `status` 3, `tabpanel` 2, `radiogroup` 2, `alert` (Alert component). Skeleton frames: `aria-busy="true" aria-live="polite"`. Header hamburger `aria-label="Toggle navigation menu"`; messages link `aria-label="Messages (N unread)"`.
- **Keyboard**: Dialog/AlertDialog/Sheet/DropdownMenu/Select/Tabs/Popover/Tooltip/Toast are Radix → focus trap, Esc to close, arrow-key navigation, typeahead (Select), swipe-to-dismiss (Toast) come for free. Custom header user menu uses `mousedown` outside-click only (no Esc handling) (`AppHeader.tsx` 47–56). CommandPalette has `useCommandPalette` hook (keyboard shortcut) and Dialog-based focus trap.
- **Contrast** (inferred): `text-gray-500` on white ≈ 4.6:1 (passes AA for body); `text-gray-400` (`#9ca3af`) ≈ 2.8:1 — used for tertiary text/icons, fails AA for text; white on teal-500 `#14b8a6` ≈ 2.6:1 — primary button gradient (teal-500→600) is below AA for normal text, borderline for bold; teal-700 on teal-50 (badges/nav active) ≈ 6:1 passes. `org-theme.ts` `contrastOn()` picks `#111827`/`#ffffff` by WCAG luminance for org brand colours.
- **Reduced motion**: none (`prefers-reduced-motion` 0 hits); `animate-pulse`, `animate-ping`, framer-motion and `tailwindcss-animate` always run.
- Avatar `<img alt={safeName}>`; logo `alt="Upllyft"`.

---

## 9. `docs/design-system.html`

A 1,259-line single-file **Tailwind-CDN mock-up**, not a token reference: `<script src="https://cdn.tailwindcss.com">`, inline `tailwind.config` (same teal 50–900 as code, `fontFamily.sans: ['Inter','sans-serif']`), Inter from Google Fonts, and a `<style>` block of utilities. Body: `<body class="bg-gray-50 min-h-screen">`.
Contents: a persistent header mock (`bg-white border-b border-gray-200 sticky top-0 z-50`, `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`, `h-16`, logo tile `w-10 h-10 bg-gradient-to-br from-teal-500 to-teal-700 rounded-xl`, nav pills `px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100` + `.nav-active`), a dark "Preview" page-switcher bar (demo only), then five page mock-ups: **Dashboard** ("Welcome back, Ananya!", module cards Screening/Book Session/Learning/Community, Upcoming Sessions, Clinical Insights), **Community** (left `aside hidden lg:block w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-64px)] sticky top-16` with `.sidebar-active rounded-r-lg` items, right `aside hidden xl:block w-80 p-6` — Suggested Groups / Trending Topics), **Screening** (progress rings `stroke="#14b8a6"` / `#f59e0b` on `#e5e7eb`), **Booking** (therapist cards), **Learning** (worksheets). There is **no token table and no component gallery** — it is a visual reference of composed pages.

Divergences from code (doc → code):
| Item | docs/design-system.html | Code |
|------|-------------------------|------|
| `.gradient-teal` | `linear-gradient(135deg, #0d9488 0%, #0f766e 100%)` | `linear-gradient(135deg, #14b8a6, #0f766e)` (`packages/ui/src/styles.css`) |
| `.gradient-blue` | `#3b82f6 → #1d4ed8` | `#60a5fa → #2563eb` |
| `.gradient-purple` | `#8b5cf6 → #6d28d9` | `#c084fc → #9333ea` |
| `.gradient-pink` | `#ec4899 → #db2777` | `#f472b6 → #ec4899` |
| `.gradient-dark` | `#1f2937 → #111827` | `#1e293b → #0f172a` |
| `.card-hover` shadow | `0 12px 24px -8px rgba(13,148,136,0.2)`, `transition: all 0.2s` | two-layer teal shadow, `transform/box-shadow 200ms` |
| `.glass` blur | `blur(10px)` | `blur(12px)` |
| `.fade-in` | `translateY(10px)`, no `forwards` | `translateY(8px)`, `forwards` |
| `.sidebar-active` | `linear-gradient(90deg, rgba(13,148,136,.1), transparent)` + `border-left: 3px solid #0d9488` | same text in `globals.css` (merged), but `styles.css` version is teal-50 bg + 3px gradient `::before` bar; live sidebars use neither |
| Body bg | `bg-gray-50` (`#f9fafb`) | `#f8fafb` (globals.css) / `bg-gray-50/50` in shells |
| Borders | `border-gray-200` | `border-gray-100` everywhere in code |
| Header | `h-16`, logo = gradient tile + wordmark | `h-14 md:h-16`, `bg-white/80 backdrop-blur-md`, `logo.png` |
| Primary button | `bg-teal-500 hover:bg-teal-400 rounded-xl` / `gradient-teal` | gradient `from-teal-500 to-teal-600 hover:…600/700 shadow-md` |
| Badges | `bg-green-100 text-green-700` etc. | identical to `Badge` colour map |
| Pink accent (community) | `gradient-pink` CTA, `hover:text-pink-600` | still present as pink scale in `@theme` + OneVoice remap |

---

## 10. Token sheet & component recipe sheet

### 10.1 Token sheet

| Token | Value | Source |
|-------|-------|--------|
| `--color-teal-50` | `#f0fdfa` | `apps/web-main/src/app/globals.css` (also `packages/config/tailwind.config.js`) |
| `--color-teal-100` | `#ccfbf1` | same |
| `--color-teal-200` | `#99f6e4` | same |
| `--color-teal-300` | `#5eead4` | same |
| `--color-teal-400` | `#2dd4bf` | same |
| `--color-teal-500` | `#14b8a6` | same — **primary brand** |
| `--color-teal-600` | `#0d9488` | same — gradient end / solid accents |
| `--color-teal-700` | `#0f766e` | same — active nav text |
| `--color-teal-800` | `#115e59` | same |
| `--color-teal-900` | `#134e4a` | same |
| `--color-pink-50…900` | `#fdf2f8 #fce7f3 #fbcfe8 #f9a8d4 #f472b6 #ec4899 #db2777 #be185d #9d174d #831843` | `globals.css` |
| `--color-rose-500/600` | `#f43f5e` / `#e11d48` | `globals.css` |
| gray / green / amber / yellow / red / blue / purple | Tailwind v4 defaults (inferred) | — |
| body background | `#f8fafb` | `globals.css` `body{}` |
| shell background | `bg-gray-50/50` | `admin/layout.tsx`, `org/[slug]/layout.tsx`, `clinic-portal/layout.tsx` |
| body text | `#171717` | `globals.css` |
| heading text | `text-gray-900` | histogram |
| muted text | `text-gray-500`; faint `text-gray-400` | histogram |
| border default | `border-gray-100` (cards, sidebars, dividers); `border-gray-200` (inputs, select) | components |
| `--font-sans` | `"Inter", system-ui, sans-serif` (Inter not loaded) | `globals.css` |
| landing fonts | Playfair Display + DM Sans (`--font-playfair`, `--font-dm-sans`) | `apps/landing/app/layout.tsx` |
| radius: card | `rounded-2xl` (16px) | `Card.tsx` |
| radius: control | `rounded-xl` (12px) | `Button.tsx`, `Input.tsx`, `select.tsx`, menus |
| radius: menu item / tab / pill | `rounded-lg` (8px) | `dropdown-menu.tsx`, `tabs.tsx`, `AppHeader.tsx` |
| radius: badge / avatar / switch | `rounded-full` | `Badge.tsx`, `Avatar.tsx` |
| shadow: card | `shadow-sm` → hover `shadow-md` | `Card.tsx` |
| shadow: primary button | `shadow-md` → hover `shadow-lg` | `Button.tsx` |
| shadow: popover/dialog/menu | `shadow-lg` | `dialog.tsx`, `dropdown-menu.tsx`, `popover.tsx` |
| shadow: tooltip | `shadow-md` | `tooltip.tsx` |
| shadow: slide-over | `shadow-2xl` | `mira-panel.tsx` |
| shadow: card-hover (teal) | `0 8px 25px -5px rgba(13,148,136,.15), 0 4px 10px -6px rgba(13,148,136,.1)` | `packages/ui/src/styles.css` |
| overlay | `bg-black/80` (dialogs) / `bg-black/20` (Mira) | `dialog.tsx`, `mira-panel.tsx` |
| glass | `rgba(255,255,255,.8)` + `blur(12px)`; header `bg-white/80 backdrop-blur-md` | `styles.css`, `AppHeader.tsx` |
| gradient: primary | `bg-gradient-to-r from-teal-500 to-teal-600` (hover `from-teal-600 to-teal-700`) | `Button.tsx` |
| gradient: avatar/tile | `bg-gradient-to-br from-teal-400 to-teal-600` | `Avatar.tsx` |
| gradient: css util | `linear-gradient(135deg, #14b8a6, #0f766e)` | `styles.css` |
| focus ring | `focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2` ; soft `ring-teal-500/20` | Radix wrappers / `Input.tsx` |
| transition default | `transition-colors` (420) ; `transition-all duration-200` (buttons) | histogram, `Button.tsx` |
| enter/exit anim | `tailwindcss-animate` `animate-in fade-in-0 zoom-in-95 slide-in-from-*` | `dialog.tsx` etc. |
| fade-in keyframe | `fadeIn 300ms ease-out` (8px rise) | `styles.css` |
| Mira pulse | `mira-ping 3s cubic-bezier(0,0,0.2,1) infinite` (scale 1→1.6) | `globals.css`, `mira-fab.tsx` |
| breakpoints | Tailwind v4 defaults; nav collapse at `md` (768px) | `AppHeader.tsx` |
| z: sidebar | `z-40` | `admin/layout.tsx` |
| z: header/dialog/dropdown/FAB | `z-50` | `AppHeader.tsx`, `dialog.tsx`, `mira-fab.tsx` |
| z: toast | `z-[100]` | `toast.tsx` |
| z: select content | `z-[200]` | `select.tsx` |
| header height | `h-14 md:h-16` (app) / `h-16` (clinic admin-header, Mira panel) | `AppHeader.tsx` |
| sidebar width | `w-60` (admin, clinic, ui Sidebar; collapsed `w-16`) / `w-64` (org) | layouts |
| content container | `max-w-7xl mx-auto px-4 sm:px-6 py-6` (hub) / `px-6 py-8` (admin) / `max-w-6xl` (org) | `PageContainer.tsx`, layouts |
| grid gap | `gap-4` cards, `gap-6` panels, `gap-3` filter rows | pages |
| icon sizes | 16px `w-4 h-4`, 20px `w-5 h-5` (nav), 14px `w-3.5 h-3.5`, 24px `w-6 h-6` | histogram |
| org brand defaults | primary `#14b8a6`, secondary `#0d9488`, accent `#f59e0b`; soft = 12% alpha, border = 35% | `components/org/org-theme.ts` |
| OneVoice theme | `html[data-theme="onevoice"]` → teal/pink → blue `#2563eb` family, body `#f5f7fa` | `globals.css` |
| dark mode | none | — |
| reduced motion | none | — |

### 10.2 Component recipe sheet

| Component | Variant / part | className |
|-----------|----------------|-----------|
| Button | base | `inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed` |
| Button | primary | `bg-gradient-to-r from-teal-500 to-teal-600 text-white hover:from-teal-600 hover:to-teal-700 shadow-md hover:shadow-lg` |
| Button | secondary | `bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200` |
| Button | outline | `border border-gray-300 text-gray-700 hover:bg-gray-50` |
| Button | ghost | `text-gray-600 hover:bg-gray-100 hover:text-gray-900` |
| Button | destructive (ad hoc) | `variant="outline"` + `text-red-600 hover:text-red-700 hover:bg-red-50` |
| Button | sm / md / lg | `px-3 py-1.5 text-sm` / `px-4 py-2 text-sm` / `px-6 py-3 text-base` |
| Card | default | `bg-white rounded-2xl border border-gray-100 shadow-sm` |
| Card | hover | `+ hover:shadow-md hover:-translate-y-0.5 transition-[box-shadow,transform] duration-200` |
| Card | paddings | `p-4` filter bar · `p-5` stat · `p-6` panel · `p-12` empty state |
| Badge | base | `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium` |
| Badge | teal/green/yellow/red/blue/purple/gray | `bg-{c}-100 text-{c}-700` |
| Status badge (bordered) | intake/active/on-hold/discharged | `bg-amber-50 text-amber-700 border-amber-200` / `bg-green-50 text-green-700 border-green-200` / `bg-gray-50 text-gray-600 border-gray-200` / `bg-red-50 text-red-600 border-red-200` + `border` |
| Count badge | sidebar | `ml-auto min-w-5 h-5 px-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold flex items-center justify-center` |
| Count badge | header icon | `absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white leading-none` |
| Avatar | sm/md/lg/xl | `w-8 h-8 text-xs` / `w-10 h-10 text-sm` / `w-12 h-12 text-base` / `w-16 h-16 text-lg` + `rounded-full` |
| Avatar | fallback | `rounded-full bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center text-white font-semibold` |
| Input | field | `w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none transition-colors` |
| Input | label | `block text-sm font-medium text-gray-700 mb-1` |
| Input | error | `border-red-300 focus:border-red-500 focus:ring-red-500/20` + `<p class="mt-1 text-xs text-red-500">` |
| Textarea | | `flex min-h-[80px] w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/20 focus-visible:border-teal-500 disabled:cursor-not-allowed disabled:opacity-50` |
| Label | | `text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70` |
| Select | trigger | `flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm text-gray-900 shadow-sm transition-colors hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50` |
| Select | content | `relative z-[200] max-h-96 min-w-[8rem] overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-900 shadow-lg` |
| Select | item | `relative flex w-full cursor-pointer select-none items-center rounded-lg py-2.5 pl-3 pr-9 text-sm outline-none transition-colors hover:bg-gray-50 focus:bg-teal-50 focus:text-teal-900 data-[highlighted]:bg-teal-50 data-[highlighted]:text-teal-900` |
| Checkbox | | `peer h-4 w-4 shrink-0 rounded border border-gray-300 … data-[state=checked]:bg-teal-600 data-[state=checked]:border-teal-600 data-[state=checked]:text-white` |
| Switch | root / thumb | `h-6 w-11 rounded-full border-2 border-transparent data-[state=checked]:bg-teal-600 data-[state=unchecked]:bg-gray-200` / `h-5 w-5 rounded-full bg-white shadow-lg data-[state=checked]:translate-x-5` |
| Radio | item | `aspect-square h-4 w-4 rounded-full border border-gray-300 text-teal-600 …` |
| Slider | track/range/thumb | `h-2 rounded-full bg-gray-200` / `bg-teal-600` / `h-5 w-5 rounded-full border-2 border-teal-600 bg-white` |
| Progress | root / bar | `relative h-4 w-full overflow-hidden rounded-full bg-gray-100` / `h-full bg-teal-600 transition-all` |
| Skeleton | | `animate-pulse rounded-xl bg-gray-100` |
| Separator | | `shrink-0 bg-gray-200` + `h-[1px] w-full` |
| Tabs | list / trigger active | `inline-flex h-10 items-center justify-center rounded-xl bg-gray-100 p-1 text-gray-500` / `rounded-lg px-3 py-1.5 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm` |
| Table | th / td / tr | `h-12 px-4 text-left align-middle font-medium text-gray-500` / `p-4 align-middle` / `border-b transition-colors hover:bg-gray-100/50` |
| Table (hand) | wrapper / th / tbody / tr | `bg-white rounded-2xl border border-gray-100 overflow-hidden` / `text-left px-5 py-3.5 text-xs font-medium text-gray-500 uppercase tracking-wider` / `divide-y divide-gray-50` / `hover:bg-gray-50/50 transition-colors` |
| Pagination | bar | `flex items-center justify-between px-4 py-3 border-t border-gray-100` + outline sm buttons + `text-sm text-gray-500` |
| Dialog | overlay / content | `fixed inset-0 z-50 bg-black/80` / `fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-white p-6 shadow-lg duration-200 rounded-2xl` + animate-in/out |
| Dialog | title / desc / footer | `text-lg font-semibold leading-none tracking-tight` / `text-sm text-gray-500` / `flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2` |
| AlertDialog | action / cancel | `inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-medium bg-gradient-to-r from-teal-500 to-teal-600 text-white hover:from-teal-600 hover:to-teal-700 shadow-md transition-all` / `… rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50` |
| AlertDialog | destructive action | `+ className="bg-red-600 hover:bg-red-700"` |
| Sheet | right | `fixed z-50 gap-4 bg-white p-6 shadow-lg inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm` |
| DropdownMenu | content / item | `z-50 min-w-[8rem] overflow-hidden rounded-xl border bg-white p-1 shadow-lg` / `flex items-center rounded-lg px-2 py-1.5 text-sm outline-none focus:bg-gray-100 focus:text-gray-900` |
| Popover | content | `z-50 w-72 rounded-xl border bg-white p-4 shadow-lg outline-none` |
| Tooltip | content | `z-50 overflow-hidden rounded-lg border bg-white px-3 py-1.5 text-sm shadow-md` |
| Toast | viewport / default / destructive / success | `fixed top-0 z-[100] … sm:bottom-0 sm:right-0 sm:top-auto md:max-w-[420px]` / `border bg-white text-gray-900` / `border-red-500 bg-red-500 text-white` / `border-teal-500 bg-teal-500 text-white` (root `rounded-xl border p-6 pr-8 shadow-lg`) |
| Alert | default/destructive/success/warning | `relative w-full rounded-xl border p-4` + `bg-white text-gray-900` / `border-red-500/50 text-red-600` / `border-teal-500/50 bg-teal-50 text-teal-800` / `border-yellow-500/50 bg-yellow-50 text-yellow-800` |
| Error banner | inline | `p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl` |
| StatCard | tile / value / label / trend | `p-2 bg-teal-50 rounded-xl text-teal-600` / `mt-3 text-2xl font-bold text-gray-900` / `text-sm text-gray-500` / `text-xs font-medium text-green-600|text-red-600` |
| Stat grid | | `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4` (admin) · `grid gap-4 sm:grid-cols-2 lg:grid-cols-4` |
| Page title | h1 / subtitle | `text-2xl font-bold text-gray-900` / `text-gray-500 mt-1` (or `text-sm text-gray-500 mt-1`) |
| Section title | h2/h3 | `text-lg font-semibold text-gray-900 mb-4` |
| Empty state | container / tile / title / body | `bg-white rounded-2xl border border-gray-100 p-12 text-center` / `w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-4` + icon `w-8 h-8 text-teal-600` / `text-lg font-semibold text-gray-900 mb-2` / `text-sm text-gray-500 max-w-md mx-auto` |
| Filter bar | card | `<Card className="p-4">` + `flex flex-col sm:flex-row gap-3` + Input + `SelectTrigger className="w-40"` |
| Filter chip | toggle | `px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors` |
| App header | bar / inner / pill active / pill idle | `sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100` / `max-w-7xl mx-auto px-4 sm:px-6 > flex items-center justify-between h-14 md:h-16` / `px-3 py-2 rounded-lg text-sm font-medium bg-teal-50 text-teal-700` / `text-gray-600 hover:text-gray-900 hover:bg-gray-50` |
| Header icon button | | `relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors` |
| User dropdown | panel / item / signout | `absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50` / `flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-teal-50 transition-colors` / `… text-red-500 hover:bg-red-50` |
| Admin shell | root / aside / nav / item active / item idle / main | `min-h-screen flex bg-gray-50/50` / `w-60 bg-white border-r border-gray-100 flex flex-col fixed inset-y-0 left-0 z-40` / `flex-1 px-2 py-3 space-y-1 overflow-y-auto` / `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors bg-teal-50 text-teal-700` / `text-gray-600 hover:bg-gray-50 hover:text-gray-900` / `flex-1 ml-60 > max-w-7xl mx-auto px-6 py-8` |
| Admin shell | brand block / footer | `p-4 border-b border-gray-100` (+ `mt-1 text-xs text-gray-500` caption) / `p-3 border-t border-gray-100 space-y-1` |
| Org shell | aside / main / content | `hidden md:flex w-64 bg-white border-r border-gray-100 flex-col fixed inset-y-0 left-0 z-40` / `flex-1 md:ml-64` / `max-w-6xl mx-auto px-4 sm:px-6 py-6` |
| Org shell | mobile header / mobile nav chip | `md:hidden flex items-center gap-3 p-4 bg-white border-b border-gray-100` / `shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium` |
| Clinic shell | layout / aside / main | `flex flex-col min-h-[calc(100vh-64px)]` / `w-60 bg-white border-r border-gray-100 flex flex-col min-h-screen sticky top-0` / `flex-1 p-6 min-w-0 overflow-y-auto` |
| Sign-out | sidebar | `flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors` |
| Page container | | `max-w-7xl mx-auto px-4 sm:px-6 py-6` |
| Skeleton frame | | `max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6` + `aria-busy="true" aria-live="polite"` |
| FAB | button / pulse | `w-14 h-14 rounded-full bg-gradient-to-r from-teal-500 to-teal-600 shadow-lg hover:shadow-xl text-white flex items-center justify-center transition-shadow duration-300` in `fixed bottom-6 right-6 z-50` / `absolute inset-0 rounded-full bg-teal-400 opacity-75` |
| Slide-over | panel / header | `fixed top-0 right-0 h-full w-full sm:w-[440px] z-50 flex flex-col bg-white shadow-2xl` / `h-16 bg-gradient-to-r from-teal-500 to-teal-600 px-4 flex items-center gap-3` |
| Icon tile (gradient) | | `w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center` |
| Focus ring | standard | `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2` |

### 10.3 Practical notes for the scaffolder
1. Reproduce `globals.css` lines 1–38 verbatim (minus the OneVoice block unless needed); add `@source` for whatever UI package path you use, and `@plugin "tailwindcss-animate"`.
2. Decide on Inter: either load it with `next/font/google` (fixing the latent gap) or accept system-ui to match production as it actually renders.
3. Copy `logo.png`, `favicon.ico` (and `Mira.png` only if Mira is used) into `public/`; `@upllyft/ui` references `/logo.png` and `/Mira.png` by absolute path.
4. Shell = admin recipe (§4.1) with `w-60` fixed white sidebar, `bg-gray-50/50` canvas, `max-w-7xl px-6 py-8`; add the org shell's `hidden md:flex` + mobile chip nav if phones matter.
5. Use `Badge color` (not `variant`), `Card` as a plain div, `Avatar src/name/size`, `Button primary|secondary|outline|ghost` — there is no `destructive`, no `CardHeader`, no `AvatarFallback`.
6. Known gaps to fix rather than copy: no focus ring on `Button`/nav links, no `error.tsx`, no reduced-motion handling, `FormMessage`/react-hook-form wired in ui but unused, `Select` trigger `h-11` vs `Input` `py-2.5`.
