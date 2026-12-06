# ENSP Maroua — Design System Documentation

## Overview

This design system defines the visual and interaction language for **ENSP Maroua — Gestion et vérification des diplômes** (National Advanced School of Engineering of Maroua). It covers two isolated experiences:
1. **Administration Portal** (for Administrators and Issuers): `260px` navy left sidebar, `1280px` max-width main content, slide-over drawer below `900px`.
2. **Public Offline Verifier** (for external verifiers): standalone single-column layout (`1120px` max-width) with no admin sidebar.

The visual direction is **modern institutional editorial**: restrained, high-contrast, legible, and calm.

---

## Brand & Assets

- **Logo**: `uploads/enspm-76959a.png` (ENSPM 2009 official crest, placed on a clean `#FFFFFF` surface container when seated on dark navy headers or sidebars).
- **Icons**: Clean inline `<svg>` line icons (`1.75px` stroke); no external icon fonts or stock imagery.

---

## Color Tokens

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `primary` | `#0B2E4F` | Deep institutional navy (sidebar, primary actions, public verifier header) |
| `on-primary` | `#FFFFFF` | Text/icons on `primary` |
| `secondary` | `#174A78` | Active blue (links, focus rings, secondary emphasis actions) |
| `on-secondary` | `#FFFFFF` | Text/icons on `secondary` |
| `accent` | `#F2B544` | Saffron accent (active nav indicator, institutional highlights) |
| `on-accent` | `#271900` | Text on `accent` |
| `success` / `success-container` | `#0F766E` / `#F2FFFC` | `VALIDE`, `SIGNÉ`, `Registre opérationnel` |
| `warning` / `warning-container` | `#B7791F` / `#FFEEDE` | `EN ATTENTE`, `REMPLACÉ`, unknown key, stale registry |
| `error` / `error-container` | `#B4232D` / `#FFEDEB` | `RÉVOQUÉ`, `VERROUILLÉ`, invalid signature, destructive actions |
| `background` | `#F3F6F8` | Page canvas background |
| `surface` | `#FFFFFF` | Cards, tables, forms, top bar |
| `surface-secondary` | `#EAF0F4` | Table headers, secondary callout panels |
| `on-surface` | `#142433` | Primary body and heading text |
| `muted` | `#56677A` | Secondary/helper text (adjusted from `#66778A` for WCAG AA >= 4.5:1 on `#F3F6F8`) |
| `outline` / `outline-strong` | `#D8E1E8` / `#B8C8DC` | Card borders and input borders |

---

## Typography

- **Headlines**: `Libre Franklin` (`display-lg` 34px, `display-lg-mobile` 26px, `headline-lg` 24px, `headline-md` 18px, `headline-sm` 15px)
- **Body & Controls**: `Source Sans 3` (`body-lg` 16px, `body-md` 14px, `body-sm` 13px, `label-lg` 14px, `label-md` 13px, `label-sm` 12px)
- **Monospace**: `IBM Plex Mono` (`mono-sm` 12px) for diploma numbers, matricules, Document IDs, JWS strings, and key identifiers.

---

## Shape, Spacing & Elevation

- **Corner Radius**: `10px` (`DEFAULT` / `md`) for inputs and buttons, `12px` (`lg`) for cards/panels, `6px` (`sm`) for status badges (never excessive pill shapes).
- **Spacing**: `4px` / `8px` / `16px` / `24px` / `32px` grid; minimum `44px–48px` target height for interactive controls.
- **Elevation**: Soft `1px` borders (`#D8E1E8`) with subtle shadows (`shadow-sm`), no `backdrop-blur` glassmorphism.
- **Accessibility**: Every status pairs text + icon/shape + color; semantic tables convert to labeled stacked records on narrow viewports; keyboard focus uses high-contrast `2px` rings (`#174A78`).

---

## Component Kit

Canonical component references live in `components/`:
- `components/button.html` (`button-primary`, `button-secondary`, `button-destructive`, `button-icon`, `button-with-icon`)
- `components/card.html` (`card-elevated`, `card-action`, `card-interactive`)
- `components/input-field.html` (`input-field-text`, `input-field-icon`)
- `components/table.html` (`table-standard`, `table-interactive`, `table-selectable`)
- `components/badge.html` (`badge-numeric`, `badge-status-valid`, `badge-status-warning`, `badge-status-error`, `badge-dot`)
