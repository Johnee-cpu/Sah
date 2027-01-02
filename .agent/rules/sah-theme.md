---
trigger: always_on
---

# SAH Chess — Handcrafted Wood & Engraved Serif Design System

Every UI surface in SAH Chess must follow this classic chess-club aesthetic with 5 switchable wood themes (`data-wood-theme`: `walnut`, `oak`, `maple`, `ebony`, `mahogany`) while preserving WCAG AAA High Contrast accessibility (`data-theme="high-contrast"`) as a free accessibility override.

## 1. Typography
- **Display / Headings / Buttons / Nav (`font-display`)**: Google Font `Cinzel`, uppercase/small-caps, `font-weight: 600–700`, `letter-spacing: 0.04em–0.08em`.
  - Screen titles: `20px–24px`
  - Section headers: `12px–13px`
  - Buttons: `12px–14px`
  - Bottom nav labels: `10px`
  - Board coordinates: `10px` inside bezel
- **Body / Subtitles / Descriptions (`font-body`)**: Google Font `Crimson Pro`, sentence case, `14px–15px`, `line-height: 1.35`.
- **Clocks & Move Lists (`sah-clock`, `font-mono-num`)**: `font-variant-numeric: tabular-nums`.

## 2. Shared Accent & Parchment Tokens (All 5 Wood Themes)
- `--parchment`: `#EDE3CE` (Default buttons, time-control tiles, move-history strip, info cards)
- `--parchment-alt`: `#DFD2B5` (Recessed surfaces: inactive clock box, hashtag pills, dividers)
- `--forest`: `#1E4632` (Active selection states: Standard, 3+2 Blitz, Rated, active player clock, active bottom nav tab)
- `--brass`: `#B5945B` (`1.5px` outer border on all parchment cards, buttons, and board frames)
- `--brass-bright`: `#D4B475` (Active nav tab top accent bar, active button border, splash emblem trim, last-move square border)
- `--ink`: `#1E1915` (Primary text and icons on light parchment surfaces)

## 3. 5 Switchable Wood Theme Palettes (`data-wood-theme`, persisted in `localStorage`)
1. **Classic Walnut (`walnut` — Default)**:
   - `--wood-deep: #23150D` | `--wood-mid: #3A2315` | `--wood-bezel: #3A2315`
   - `--text-on-wood: #F5EBD6` | `--text-muted-wood: #C6B293`
   - `--board-light: #E6D5B8` (Maple/Boxwood) | `--board-dark: #7A4B2A` (Walnut)
2. **Golden English Oak (`oak`)**:
   - `--wood-deep: #5E3A18` | `--wood-mid: #8B5A2B` | `--wood-bezel: #8B5A2B`
   - `--text-on-wood: #F5EBD6` | `--text-muted-wood: #E2CCA8`
   - `--board-light: #F2E5CE` (Cream Maple) | `--board-dark: #A86F38` (Honey Oak)
3. **Nordic Pale Maple (`maple` — Daylight Mode)**:
   - `--wood-deep: #C2A47C` | `--wood-mid: #D8C09E` | `--wood-bezel: #9E7B52`
   - `--text-on-wood: #261B12` | `--text-muted-wood: #4A3726`
   - `--board-light: #F7EFE0` (Ivory Birch) | `--board-dark: #B58958` (Golden Maple)
4. **Midnight Ebony (`ebony` — Ultra-Dark OLED Mode)**:
   - `--wood-deep: #141312` | `--wood-mid: #22201E` | `--wood-bezel: #22201E`
   - `--text-on-wood: #F5EBD6` | `--text-muted-wood: #C6B293`
   - `--board-light: #E8DEC8` (Boxwood Ivory) | `--board-dark: #363330` (Macassar Ebony)
5. **Royal Red Mahogany (`mahogany`)**:
   - `--wood-deep: #3B1410` | `--wood-mid: #541E17` | `--wood-bezel: #541E17`
   - `--text-on-wood: #F5EBD6` | `--text-muted-wood: #D8BCA8`
   - `--board-light: #EFE0C9` (Satinwood Cream) | `--board-dark: #78281F` (Cuban Mahogany)

## 4. Signature Component Rules
- **Woodgrain Backdrop (`sah-wood-bg`)**: `--wood-deep` with subtle vertical woodgrain striping (`--wood-mid` at `25%–35%` opacity) and soft edge vignette.
- **Double-Ruled Parchment Cards & Buttons (`sah-card`, `sah-btn`)**: `#EDE3CE` fill, `#1E1915` text/icons, `4px` corner radius (no rounded pills), `1.5px solid #B5945B` outer border, `1px solid rgba(181, 148, 91, 0.45)` inner hairline inset by `3px`, and `0 2px 4px rgba(0,0,0,0.45)` shadow.
- **Active / Selected State (`sah-btn-active`)**: `var(--forest)` fill, `var(--accent-fg)` text/icons (never hardcoded `#F5EBD6` so High Contrast yellow buttons stay black-on-yellow), `1.5px solid #D4B475` border.
- **Wood Accent & Contrast**: Always use `var(--wood-accent)` for icons/accents directly on wood backgrounds (dark forest green on Pale Maple, bright gold on dark wood themes) so accents never blend into light wood.
- **Collapsed Sidebar Flyouts**: Bridge hover flyouts flush with `left-full pl-*` (zero dead-air gap, plus click-to-toggle) so moving the cursor from the sidebar icon into the flyout menu never drops hover.
- **Piece Sets**: All sets (`staunton`, `dubrovnik`, `merida`, `modern`, `classic`) use carved antique ivory (light) and stained dark ebony (dark) with contrasting tops on Kings, Queens, and Bishops (`dubrovnik` replaces legacy `ivory-ebony`).
  - **Centering Invariant**: Whenever resizing, regenerating, or editing piece PNGs in `client/public/assets/blender/pieces/`, always center each piece's cropped bounding box both horizontally **and** vertically inside the `256×256` canvas (`x = (256 - w) // 2`, `y = (256 - h) // 2`)—never bottom-align. Always bump `CACHE_NAME` in `client/public/sw.js` afterwards.
  - **Sprite Sheet Slicing**: Generate chess piece sprite sheets on a flat muted slate-blue (`#4E6E85`) background instead of dark charcoal so flood-fill transparency never eats into dark ebony pieces, and apply 1px edge blue-despill before centering at `228px` max dimension inside `256×256` PNGs.

## 5. Screen & Shell Specs
- **Top Header Bar**: `--wood-deep`, bottom `1.5px solid #B5945B`, brass-framed knight emblem + `SAH` (`Cinzel` Bold `--text-on-wood`) + `SF19` badge (`var(--forest)` fill, `var(--accent-fg)` text, `#D4B475` border) on left; `--text-muted-wood` line icons on right.
- **Bottom Nav Bar**: `--wood-deep`, top `1.5px solid #B5945B`; active tab uses `var(--forest)` fill, `var(--accent-fg)` icon/label, and `2px` `#D4B475` top highlight bar.
- **Splash Screen**: Full-bleed woodgrain (`--wood-deep`), `1.5px` `#B5945B` perimeter frame, centered brass-and-parchment knight medallion, large `SAH` title, `STOCKFISH 19 & MAIA` forest-green badge, and brass-framed loading bar.
- **Active Game & Analyze Boards**: Dynamic `--board-light` / `--board-dark` squares inside a `--wood-bezel` brass-ruled bezel with `10px` `Cinzel` coordinates inside the bezel, translucent forest-green (`rgba(30, 70, 50, 0.55)`) + `#D4B475` last-move highlights, `#DFD2B5` inactive clock, `#1E4632` active clock.
