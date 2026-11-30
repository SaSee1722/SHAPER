# PHASE 1 – SHAPER Superhero Mascot ("Apex") Character Design

## Assets
| File | Purpose |
| :--- | :--- |
| `shaper_superhero_design.svg` | **Master character** – hand-authored pure vector (157 Bezier paths, no `<image>`, no traced pixels, no body-part transforms). `viewBox="0 0 420 740"`. |
| `shaper_superhero_preview.png` | 1400×1400 render of the SVG for quick review only. |
| `shaper_superhero_reference.jpg` | Your 9-pose reference sheet (visual guide only – not embedded in the SVG). |
| `tools/build_hero_svg.py` | Generator that writes the SVG. Edit shapes/colors here, re-run to rebuild. |
| `tools/render_preview.py` | Renders a full-view PNG preview (macOS Quick Look). |

## SVG layer structure (bottom → top)
`ground-shadow`, `cape`, `legs`, `boots`, `torso`, `chest-emblem`, `belt`, `arm-left`, `arm-right`, `head`, `eyes` (`eye-left`, `eye-right`), `eyebrows`, `hair`, `fx-lightning` (hidden, `display="none"`).

Left/right limbs are exact numeric mirrors around `x = 210`, so the character is symmetric and consistent across poses.

## Palette
| Element | Colors |
| :--- | :--- |
| Matte black suit | `#1A2136` `#111726` `#262F4A` |
| Charcoal armor | `#4C5163` `#8A90A2` `#C0C5D2` |
| Cyan energy / emblem | `#43E4F7` `#A6F7FF` `#22C7EE` |
| Cape | outer `#232A3E→#161B2B`, lining `#14566F→#32CFCB` |
| Knee guards | `#4C93F5→#2459BD` |
| Skin / hair | `#F9C7A1` `#EBA77D` / `#1D2230` `#313A50` |
| Outline | `#0A0F1C` (2–3 px) |

## Notes
- Earlier traced/cropped assets (`poses/`, raster-derived PNG/SVG) were removed.
- Phase 2 will split this master into separate rig-ready parts (hands, mouth, eyelids, forearms, etc.) with pivots.
