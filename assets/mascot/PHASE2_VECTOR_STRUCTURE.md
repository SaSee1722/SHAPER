# PHASE 2 – Vector Character Development (SHAPER "Apex")

Phase 1 art was split into rig-ready, named, nested vector groups. The default pose is visually identical to
`shaper_superhero_design.svg` (pixel-diffed: 48 of 1,960,000 px differ, a sliver at the cape's bottom centre).

## Deliverables
| Path | What it is |
| :--- | :--- |
| `shaper_mascot_rig.svg` | Layered master. 72 groups, nested for rigging. `data-pivot="x,y"` on every group. Hidden variant groups use `display="none"`. Optional `rig-pivots` marker layer (hidden). |
| `parts/*.svg` | **53 standalone parts.** Same `viewBox 0 0 420 740` as the master, so every part stays perfectly aligned when imported into Rive/Figma. |
| `rig/pivots.json` | Transform-origin of every group (design coordinates). |
| `rig/hierarchy.json` | Parent → child map (bone tree for Phase 3). |
| `tools/build_rig_svg.py` | Regenerates all of the above from the Phase 1 geometry (`tools/build_hero_svg.py`). |

## Requested elements → groups
| Requested | Group id(s) |
| :--- | :--- |
| Head | `head-rig` (`face`, `ear-left/right`, `cheeks`, `nose`) |
| Eyes | `eye-left`, `eye-right` → `*-open` (`sclera`, `iris`, `highlights`, `upper-lid`), `*-closed-happy`, `*-closed-relaxed` |
| Eyebrows | `brow-left`, `brow-right` |
| Mouth | `mouth` → `mouth-smile` (default), `-open`, `-sad`, `-neutral`, `-smirk`, `-o`, `-sleep` |
| Torso | `torso`, `neck`, `belt` |
| Arms | `upper-arm-left/right` (sleeve + shoulder pad), `forearm-left/right` (gauntlet) |
| Hands | `hand-left/right` → `-fist` (default), `-open` (wave/greet), `-point` |
| Legs | `leg-left`, `leg-right` (incl. knee guard) |
| Boots | `boot-left`, `boot-right` |
| Cape | `cape-left`, `cape-right` (outer + lining + fold) |
| Chest emblem | `chest-emblem` (glow + core) |
| Lightning | `fx-lightning` → `bolt-1` … `bolt-5` (hidden) |

## Hierarchy and pivots (x, y)
```
shaper-mascot  (210, 722)
  ground-shadow  (210, 722)
  cape  (210, 346)
    cape-left  (160, 350)
    cape-right  (260, 350)
  legs  (210, 552)
    leg-left  (186, 552)
    leg-right  (234, 552)
  boots  (210, 672)
    boot-left  (168, 672)
    boot-right  (252, 672)
  body  (210, 548)
    torso  (210, 540)
    neck  (210, 346)
    chest-emblem  (210, 396)
    belt  (210, 532)
    arm-left  (104, 372)
      upper-arm-left  (104, 372)
        forearm-left  (58, 458)
          hand-left  (118, 512)
            hand-left-fist  (118, 512)
            hand-left-open  (118, 512)
            hand-left-point  (118, 512)
    arm-right  (316, 372)
      upper-arm-right  (316, 372)
        forearm-right  (362, 458)
          hand-right  (302, 512)
            hand-right-fist  (302, 512)
            hand-right-open  (302, 512)
            hand-right-point  (302, 512)
  head-rig  (210, 324)
    ear-left  (112, 246)
    ear-right  (308, 246)
    face  (210, 324)
    cheeks  (210, 270)
    nose  (210, 254)
    mouth  (213, 284)
      mouth-smile  (213, 284)
      mouth-open  (213, 284)
      mouth-sad  (213, 288)
      mouth-neutral  (213, 288)
      mouth-smirk  (213, 284)
      mouth-o  (213, 290)
      mouth-sleep  (213, 290)
    eyes  (210, 227)
      eye-left  (160, 227)
        eye-left-open  (160, 227)
          eye-left-sclera  (160, 227)
          eye-left-iris  (161, 229)
          eye-left-highlights  (160, 227)
          eye-left-upper-lid  (160, 223)
        eye-left-closed-happy  (160, 227)
        eye-left-closed-relaxed  (160, 227)
      eye-right  (260, 227)
        eye-right-open  (260, 227)
          eye-right-sclera  (260, 227)
          eye-right-iris  (261, 229)
          eye-right-highlights  (260, 227)
          eye-right-upper-lid  (260, 223)
        eye-right-closed-happy  (260, 227)
        eye-right-closed-relaxed  (260, 227)
    eyebrows  (210, 181)
      brow-left  (158, 181)
      brow-right  (262, 181)
    hair  (210, 150)
  fx-lightning  (210, 300)
    bolt-1  (50, 200)
    bolt-2  (363, 176)
    bolt-3  (36, 358)
    bolt-4  (382, 332)
    bolt-5  (80, 112)
```

## Rules followed
- Pure vector: **0** `<image>` tags. Only 4 `transform` attributes, all on hidden hand-gesture groups.
- Right side parts are exact numeric mirrors of the left around `x = 210`.
- Stroke colour `#0A0F1C`, same palette as Phase 1, so appearance is consistent in every state.
- Nesting follows the limb chain (arm → upper arm → forearm → hand), so rotating a parent carries its children.

## Notes for Phase 3
- `cape-left/right` standalone parts are cut at the centre line (`x = 210`), by design.
- Hand gesture variants (`open`, `point`) are drawn small and scaled 1.4× to match the fist.
- Pivots: shoulders at pad centre, elbows at gauntlet start, wrists at fist centre, hips at leg top, ankles at boot cuff, head at neck base (210, 324).
