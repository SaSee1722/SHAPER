#!/usr/bin/env python3
"""
Hand-authored vector generator for the SHAPER superhero mascot ("Apex"),
cloned 1:1 from stitch_shaper_3d_superhero_mascot/screen.png.

All geometry is written as clean Bezier paths (M/L/C/Z only) on a 420x740 canvas
(centre line x = 210), with zero traced pixels and zero embedded <image> tags.

Run:  python3 assets/mascot/tools/build_hero_svg.py
"""
import re
from pathlib import Path

W, H = 420, 740
CX2 = 420  # mirror axis: x' = 420 - x (centre line x = 210)

INK = '#080B11'
SUIT = '#171C24'
SUIT_D = '#0F131A'
SUIT_L = '#242B37'
ARMOR = '#38404D'
ARMOR_D = '#272D37'
ARMOR_L = '#525E70'
ARMOR_LL = '#738296'
CYAN = '#00F2FE'
CYAN_M = '#00C8E0'
CYAN_L = '#B5FDFF'
SKIN = '#F6BC92'
SKIN_H = '#FCD1AF'
SKIN_S = '#E09D72'
SKIN_D = '#C47B52'
HAIR = '#252A32'
HAIR_D = '#161A20'
HAIR_L = '#3C4452'

FACE = (
    'M 136 140 C 135 104 166 88 210 88 C 254 88 285 104 284 140 '
    'C 283 176 278 200 263 213 C 248 226 229 232 210 232 '
    'C 191 232 172 226 157 213 C 142 200 137 176 136 140 Z'
)


# --------------------------------------------------------------------------- helpers
def mirror_d(d: str) -> str:
    out, idx = [], 0
    for tok in re.findall(r'[MLCZ]|-?\d+\.?\d*', d):
        if tok in 'MLCZ':
            out.append(tok)
            idx = 0
        else:
            v = float(tok)
            out.append(f'{CX2 - v:g}' if idx % 2 == 0 else f'{v:g}')
            idx += 1
    return ' '.join(out)


def attrs(**kw):
    return ' '.join(f'{k.replace("_", "-")}="{v}"' for k, v in kw.items() if v is not None)


def path(d, fill='none', stroke=None, sw=None, extra=None, mirror=False):
    base = dict(fill=fill, stroke=stroke, stroke_width=sw)
    if stroke:
        base.update(stroke_linejoin='round', stroke_linecap='round')
    if extra:
        base.update(extra)
    dd = mirror_d(d) if mirror else d
    return f'<path d="{dd}" {attrs(**base)}/>'


def both(d, **kw):
    return [path(d, **kw), path(d, mirror=True, **kw)]


def circle(cx, cy, r, mirror=False, **kw):
    x = CX2 - cx if mirror else cx
    return f'<circle cx="{x:g}" cy="{cy:g}" r="{r:g}" {attrs(**kw)}/>'


def ellipse(cx, cy, rx, ry, mirror=False, **kw):
    x = CX2 - cx if mirror else cx
    return f'<ellipse cx="{x:g}" cy="{cy:g}" rx="{rx:g}" ry="{ry:g}" {attrs(**kw)}/>'


def group(gid, items, extra=''):
    inner = '\n    '.join(i for i in items if i)
    return f'  <g id="{gid}"{extra}>\n    {inner}\n  </g>'


# --------------------------------------------------------------------------- defs
DEFS = f'''  <defs>
    <linearGradient id="gCapeLining" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#077B94"/>
      <stop offset="0.38" stop-color="#00B8D4"/>
      <stop offset="1" stop-color="#00F2FE"/>
    </linearGradient>
    <linearGradient id="gCapeFold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#065E73"/>
      <stop offset="1" stop-color="#00C4D8"/>
    </linearGradient>
    <linearGradient id="gCapeOuter" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2E3642"/>
      <stop offset="1" stop-color="#1B2028"/>
    </linearGradient>
    <linearGradient id="gIris" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0B0E14"/>
      <stop offset="0.55" stop-color="#1B222C"/>
      <stop offset="1" stop-color="#3E4959"/>
    </linearGradient>
    <linearGradient id="gChest" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#475263"/>
      <stop offset="1" stop-color="#282F3A"/>
    </linearGradient>
    <linearGradient id="gArmor" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#556173"/>
      <stop offset="0.55" stop-color="#38404D"/>
      <stop offset="1" stop-color="#252B35"/>
    </linearGradient>
    <linearGradient id="gBoot" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#586477"/>
      <stop offset="0.45" stop-color="#3B4351"/>
      <stop offset="1" stop-color="#222730"/>
    </linearGradient>
    <filter id="fGlow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="4.2"/>
    </filter>
    <clipPath id="cFace"><path d="{FACE}"/></clipPath>
  </defs>'''

# --------------------------------------------------------------------------- CAPE (Wide Heroic Flare: x = 36..384)
CAPE_OUT = (
    'M 122 252 C 102 330 74 422 48 524 C 38 564 34 596 36 618 '
    'C 42 630 56 640 68 646 L 67 604 C 82 595 104 597 126 607 '
    'C 156 620 184 627 213 627 L 213 252 Z'
)
CAPE_OUT_EDGE = CAPE_OUT.rsplit(' L 213 252', 1)[0]
CAPE_IN = (
    'M 132 272 C 114 348 92 434 72 534 C 67 560 65 584 66 604 '
    'C 82 595 104 597 126 607 C 156 620 184 627 213 627 L 213 272 Z'
)
CAPE_IN_EDGE = CAPE_IN.rsplit(' L 213 272', 1)[0]

cape = group('cape', [
    *both(CAPE_OUT, fill='url(#gCapeOuter)'),
    *both('M 94 398 C 76 472 54 556 54 634 L 68 646 L 67 604 C 68 548 84 470 104 398 Z',
          fill='#151920', extra=dict(opacity=0.72)),
    *both(CAPE_OUT_EDGE, stroke=INK, sw=3.8),
    *both(CAPE_IN, fill='url(#gCapeLining)'),
    *both('M 126 300 C 112 384 96 486 92 598 L 126 607 C 128 498 138 394 146 300 Z',
          fill='url(#gCapeFold)', extra=dict(opacity=0.65)),
    *both(CAPE_IN_EDGE, stroke=INK, sw=3.2),
    *both('M 76 490 C 70 535 67 572 68 598', stroke=CYAN_L, sw=2.2, extra=dict(opacity=0.75)),
])

# --------------------------------------------------------------------------- LEGS & BOOTS
LEG_INNER = (
    'M 138 412 L 213 412 L 213 460 C 201 460 192 476 182 508 '
    'C 173 536 164 558 158 576 L 116 576 C 120 522 128 466 138 412 Z'
)
LEG_OUTER_PANEL = (
    'M 141 414 L 160 414 C 151 446 143 474 138 500 L 121 512 '
    'C 125 478 132 444 141 414 Z'
)
KNEE_PAD = (
    'M 128 514 L 148 514 L 158 529 L 155 554 L 138 566 L 121 554 L 119 529 Z'
)


def leg(mirror):
    m = dict(mirror=mirror)
    return [
        path(LEG_INNER, fill=SUIT, stroke=INK, sw=3.6, **m),
        path('M 186 448 C 196 457 204 460 213 460', stroke=INK, sw=2.8, **m),
        path(LEG_OUTER_PANEL, fill='url(#gArmor)', stroke=INK, sw=3, **m),
        path('M 145 424 C 138 450 132 476 127 502', stroke=ARMOR_LL, sw=2.2, extra=dict(opacity=0.65), **m),
        # Glowing cyan thigh conduit line
        path('M 160 416 C 151 446 143 474 138 500 L 121 512',
             stroke=CYAN, sw=6, extra=dict(opacity=0.5, filter='url(#fGlow)'), **m),
        path('M 160 416 C 151 446 143 474 138 500 L 121 512', stroke=CYAN, sw=3, **m),
        path('M 160 416 C 151 446 143 474 138 500 L 121 512', stroke=CYAN_L, sw=1.3, **m),
        # Sculpted hexagonal knee guard
        path(KNEE_PAD, fill=ARMOR, stroke=INK, sw=3.4, **m),
        path('M 130 519 L 146 519 L 151 531 L 149 550 L 138 559 L 127 550 L 125 531 Z',
             fill='#465161', **m),
        path('M 131 521 L 145 521', stroke=ARMOR_LL, sw=2.2, **m),
    ]


legs = group('legs', [*leg(False), *leg(True)])

BOOT_GREAVE = (
    'M 111 556 L 136 576 L 161 562 C 158 600 150 638 143 674 '
    'L 101 668 C 104 632 107 594 111 556 Z'
)
BOOT_FOOT = (
    'M 101 664 L 143 668 L 146 707 C 122 719 88 722 68 714 '
    'C 65 703 73 690 88 682 Z'
)


def boot(mirror):
    m = dict(mirror=mirror)
    return [
        # Boot foot & thick sole
        path(BOOT_FOOT, fill=ARMOR, stroke=INK, sw=3.6, **m),
        # Boot ankle & toe segmentation
        path('M 101 664 L 125 662 L 136 686 L 123 705 C 109 692 92 688 76 694 L 101 664 Z',
             fill='#4A5566', stroke=INK, sw=2.8, **m),
        path('M 68 703 C 88 711 122 709 146 697 L 146 708 C 122 720 88 722 68 714 Z',
             fill=SUIT_D, stroke=INK, sw=3, **m),
        path('M 78 697 C 88 692 103 693 113 700', stroke=ARMOR_LL, sw=2.2, **m),
        # Shin greave armor
        path(BOOT_GREAVE, fill='url(#gBoot)', stroke=INK, sw=3.6, **m),
        # Dark inner shin facet
        path('M 132 578 L 159 565 C 156 600 148 638 141 672 L 122 669 C 125 636 129 604 132 578 Z',
             fill=ARMOR_D, **m),
        # Center shin seam & highlight
        path('M 132 578 L 121 666', stroke=INK, sw=2.8, **m),
        path('M 117 578 L 109 660', stroke=ARMOR_LL, sw=2.6, extra=dict(opacity=0.75), **m),
        # Glowing cyan top boot V-rim
        path('M 112 558 L 117 573 L 136 579 L 160 564',
             stroke=CYAN, sw=5.5, extra=dict(opacity=0.5, filter='url(#fGlow)'), **m),
        path('M 112 558 L 117 573 L 136 579 L 160 564', stroke=CYAN, sw=2.8, **m),
    ]


boots = group('boots', [*boot(False), *boot(True)])

# --------------------------------------------------------------------------- TORSO, DIAMOND-S EMBLEM & BELT
COLLAR_CAPE = 'M 128 252 C 134 234 156 226 178 226 L 184 252 Z'
TORSO_BASE = (
    'M 130 248 L 213 248 L 213 422 L 148 422 '
    'C 143 392 136 364 128 338 C 125 308 127 278 130 248 Z'
)
CHEST_PLATE = (
    'M 131 252 C 154 244 182 246 213 254 L 213 330 '
    'C 188 332 162 324 131 308 C 129 290 129 270 131 252 Z'
)

# Diamond-Pentagon Shield + Geometric S on Chest (x=166..254, y=266..325)
SHIELD_OUTER = 'M 182 266 L 238 266 L 254 285 L 210 326 L 166 285 Z'
SHIELD_INNER = 'M 186 272 L 234 272 L 246 285 L 210 319 L 174 285 Z'
SHIELD_S = (
    'M 235 284 L 224 276 L 194 276 L 184 285 L 191 293 L 225 299 '
    'L 228 303 L 217 311 L 196 305 L 188 300'
)

torso_items = [
    # Ribbed cape clasps on shoulders
    *both(COLLAR_CAPE, fill=ARMOR_D, stroke=INK, sw=3.2),
    *both('M 142 233 L 152 250 M 156 229 L 166 250', stroke=INK, sw=2.6),
    # High-tech neck collar
    path('M 174 220 L 246 220 L 250 256 L 170 256 Z', fill=SUIT, stroke=INK, sw=3.4),
    path('M 194 222 L 226 222 L 222 256 L 198 256 Z', fill=ARMOR_D, stroke=INK, sw=2.6),
    *both('M 176 225 L 192 238 L 197 256', stroke=CYAN, sw=5, extra=dict(opacity=0.5, filter='url(#fGlow)')),
    *both('M 176 225 L 192 238 L 197 256', stroke=CYAN, sw=2.8),
    # Torso core
    *both(TORSO_BASE, fill=SUIT),
    *both(TORSO_BASE.rsplit(' L 213 248', 1)[0], stroke=INK, sw=3.6),
    # Center abdominal armor panel
    *both('M 173 344 L 213 336 L 213 402 L 179 402 Z', fill=ARMOR, stroke=INK, sw=2.8),
    path('M 210 336 L 210 402', stroke=INK, sw=2.6),
    # Under-chest dark V plates
    *both('M 130 308 C 158 322 184 330 213 330 L 213 340 L 173 346 L 152 332 L 129 336 Z',
          fill=ARMOR_D, stroke=INK, sw=3),
    # Sculpted upper chest plates
    *both(CHEST_PLATE, fill='url(#gChest)'),
    *both('M 135 255 C 158 248 184 249 210 256', stroke=ARMOR_LL, sw=2.8),
    *both('M 131 252 C 154 244 182 246 213 254 L 213 330 C 188 332 162 324 131 308', stroke=INK, sw=3.4),
    # Glowing cyan rib conduit channels
    *both('M 152 334 L 170 349 L 177 398', stroke=CYAN, sw=6, extra=dict(opacity=0.5, filter='url(#fGlow)')),
    *both('M 152 334 L 170 349 L 177 398', stroke=CYAN, sw=3),
    *both('M 152 334 L 170 349 L 177 398', stroke=CYAN_L, sw=1.2),
]
torso = group('torso', torso_items)

emblem = group('chest-emblem', [
    path(SHIELD_OUTER, fill='#071924', stroke=INK, sw=5),
    path(SHIELD_OUTER, stroke=CYAN, sw=7.5, extra=dict(opacity=0.55, filter='url(#fGlow)')),
    path(SHIELD_INNER, fill='#092230', stroke=CYAN, sw=3.4),
    path(SHIELD_S, stroke=CYAN, sw=9, extra=dict(opacity=0.55, filter='url(#fGlow)')),
    path(SHIELD_S, stroke=CYAN, sw=6.6),
    path(SHIELD_S, stroke=CYAN_L, sw=2.8),
])

belt_items = [
    # Angled side belt segments
    *both('M 142 390 L 192 400 L 190 418 L 145 408 Z', fill=ARMOR, stroke=INK, sw=3.2),
    *both('M 146 393 L 188 401', stroke=ARMOR_LL, sw=2),
    # Glowing cyan belt notch on left & right
    *both('M 164 395 L 159 412', stroke=CYAN, sw=2.8),
    # Central hexagonal belt buckle
    path('M 193 396 L 227 396 L 235 409 L 226 424 L 194 424 L 185 409 Z',
         fill=ARMOR, stroke=INK, sw=3.6),
    path('M 196 400 L 224 400 L 230 409 L 223 420 L 197 420 L 190 409 Z',
         fill='#465060'),
    path('M 197 401 L 223 401', stroke=ARMOR_LL, sw=2.2),
]
belt = group('belt', belt_items)

# --------------------------------------------------------------------------- ARMS, PAULDRONS, GAUNTLETS & GLOVES
SLEEVE = (
    'M 94 282 C 74 304 58 326 48 348 C 44 358 48 368 60 372 '
    'L 98 358 C 110 338 122 320 134 302 Z'
)
GAUNTLET = (
    'M 50 352 C 56 338 72 336 84 344 L 130 382 L 110 406 '
    'L 56 372 C 48 366 46 358 50 352 Z'
)
GLOVE = (
    'M 108 382 C 124 370 148 376 156 392 C 160 406 150 422 134 426 '
    'C 118 428 104 414 102 400 Z'
)
PAD_LOWER = (
    'M 84 284 C 86 262 114 246 140 252 C 146 270 138 292 118 300 '
    'C 100 304 86 298 84 284 Z'
)
PAD_UPPER = (
    'M 88 275 C 92 252 116 240 138 248 C 142 264 134 284 118 290 '
    'C 101 294 88 288 88 275 Z'
)


def arm(mirror):
    m = dict(mirror=mirror)
    return [
        # 0..1: Matte black upper arm sleeve
        path(SLEEVE, fill=SUIT, stroke=INK, sw=3.6, **m),
        path('M 92 300 C 78 316 68 332 60 346', stroke=SUIT_L, sw=3.4, **m),
        # 2..6: Forearm bracer gauntlet + glowing cyan gauntlet ridge
        path(GAUNTLET, fill='url(#gArmor)', stroke=INK, sw=3.6, **m),
        path('M 58 364 L 110 398', stroke=ARMOR_D, sw=3.2, **m),
        path('M 54 356 C 61 343 72 342 82 349 L 120 386',
             stroke=CYAN, sw=5.5, extra=dict(opacity=0.5, filter='url(#fGlow)'), **m),
        path('M 54 356 C 61 343 72 342 82 349 L 120 386', stroke=CYAN, sw=2.6, **m),
        path('M 54 356 C 61 343 72 342 82 349 L 120 386', stroke=CYAN_L, sw=1.1, **m),
        # 7..10: Gloved hand on hip + glowing cyan knuckle arc
        path(GLOVE, fill=ARMOR_D, stroke=INK, sw=3.6, **m),
        path('M 114 392 L 136 382 C 144 393 138 410 126 418 L 106 404 Z',
             fill=ARMOR, stroke=INK, sw=2.6, **m),
        path('M 116 394 L 136 383 C 142 394 137 409 126 417',
             stroke=CYAN, sw=5, extra=dict(opacity=0.5, filter='url(#fGlow)'), **m),
        path('M 116 394 L 136 383 C 142 394 137 409 126 417', stroke=CYAN, sw=2.4, **m),
        # 11..14: 2-tier sculpted shoulder pauldron
        path(PAD_LOWER, fill=ARMOR_D, stroke=INK, sw=3.4, **m),
        path(PAD_UPPER, fill='url(#gArmor)', stroke=INK, sw=3.4, **m),
        path('M 98 266 C 106 254 120 250 132 252', stroke=ARMOR_LL, sw=2.8, **m),
        path('M 92 283 C 104 291 120 289 132 278', stroke=ARMOR_L, sw=2.2, **m),
    ]


arm_left = group('arm-left', arm(False))
arm_right = group('arm-right', arm(True))

# --------------------------------------------------------------------------- HEAD, EARS, EYES, BROWS & HAIR
EAR_L = 'M 138 149 C 121 144 110 155 112 171 C 115 184 128 191 143 189 Z'


def eye(cx, cy=160, mirror=False):
    sclera_d = (
        f'M {cx-18} {cy+3} C {cx-18} {cy-11} {cx-6} {cy-15} {cx+2} {cy-14} '
        f'C {cx+13} {cy-13} {cx+18} {cy-4} {cx+17} {cy+5} '
        f'C {cx+14} {cy+12} {cx-13} {cy+12} {cx-18} {cy+3} Z'
    )
    lash_d = f'M {cx-19} {cy+2} C {cx-16} {cy-15} {cx+14} {cy-16} {cx+18} {cy+2}'
    ix = cx + (1.5 if not mirror else -1.5)
    return [
        path(sclera_d, fill='#FFFFFF', stroke=INK, sw=2.5),
        circle(ix, cy - 0.5, 11.2, fill='url(#gIris)', stroke=INK, stroke_width=1.6),
        path(f'M {ix-7.5} {cy+3.5} C {ix-3.5} {cy+8.5} {ix+3.5} {cy+8.5} {ix+7.5} {cy+3.5}',
             stroke='#6B788C', sw=2.2),
        circle(ix, cy - 0.5, 6.2, fill='#05070B'),
        circle(ix - 3.8, cy - 4.4, 3.8, fill='#FFFFFF'),
        circle(ix + 4.8, cy + 4.4, 1.6, fill='#FFFFFF', opacity=0.9),
        path(lash_d, stroke=INK, sw=4.6),
    ]


head_items = [
    # Left Ear (0..1)
    path(EAR_L, fill=SKIN, stroke=INK, sw=3.6),
    path('M 124 157 C 118 162 120 176 132 180 M 134 166 C 128 168 128 175 135 177',
         stroke=SKIN_D, sw=2.5),
    # Right Ear (2..3)
    path(EAR_L, fill=SKIN, stroke=INK, sw=3.6, mirror=True),
    path('M 124 157 C 118 162 120 176 132 180 M 134 166 C 128 168 128 175 135 177',
         stroke=SKIN_D, sw=2.5, mirror=True),
    # Face & cel-shaded forehead/jaw depth (4..8)
    path(FACE, fill=SKIN, stroke=INK, sw=3.8),
    '<g clip-path="url(#cFace)">',
    path('M 136 96 L 284 96 L 284 132 C 266 116 240 108 210 108 C 180 108 154 116 136 132 Z',
         fill=SKIN_S, extra=dict(opacity=0.65)),
    path('M 284 134 C 283 176 278 200 263 213 C 248 226 229 232 210 232 '
         'C 238 222 260 202 267 168 C 271 150 271 128 265 110 Z',
         fill=SKIN_S, extra=dict(opacity=0.75)),
    '</g>',
    path(FACE, fill='none', stroke=INK, sw=3.8),
    # Cheek warmth (9..10)
    ellipse(154, 184, 12, 6.5, fill='#E88D6E', opacity=0.32),
    ellipse(266, 184, 12, 6.5, fill='#E88D6E', opacity=0.32),
    # Cartoon L-curve nose & shadow (11..12)
    path('M 201 184 C 203 191 218 191 220 184 Z', fill=SKIN_D, extra=dict(opacity=0.72)),
    path('M 204 172 C 198 180 199 186 207 186 M 214 185 C 216 184 218 183 218 181',
         stroke=INK, sw=2.8),
    # Confident smirk-smile (13..15)
    path('M 183 198 C 200 206 223 204 239 194', stroke=INK, sw=3.2),
    path('M 237 192 L 241 196 M 182 196 L 184 200', stroke=INK, sw=2.8),
    path('M 199 209 C 206 212 215 212 221 209', stroke=SKIN_D, sw=2.5),
]
head = group('head', head_items)

eyes = group('eyes', [
    group('eye-left', eye(171, 160, mirror=False)),
    group('eye-right', eye(249, 160, mirror=True)),
])

BROW = 'M 145 142 C 152 128 174 127 193 136 L 191 143 C 174 138 156 138 145 142 Z'
brows = group('eyebrows', [
    path(BROW, fill=INK, stroke=INK, sw=2.2),
    path(BROW, fill=INK, stroke=INK, sw=2.2, mirror=True),
])

# Hair with SOLID FILLED central forehead S-swoop lock (x=176..204, y=72..135)
HAIR_OUTER = (
    'M 136 164 C 126 146 119 126 121 108 '
    'C 108 108 98 103 93 94 C 103 95 112 94 119 90 '
    'C 104 88 94 80 92 69 C 102 73 114 73 123 69 '
    'C 109 65 100 57 101 45 C 114 53 130 53 144 47 '
    'C 136 40 134 32 138 25 C 150 33 166 33 184 28 '
    'C 204 22 226 21 245 27 C 240 21 238 18 242 19 '
    'C 260 23 276 35 284 50 C 296 48 308 52 314 60 '
    'C 306 60 300 61 295 64 C 310 69 318 79 321 92 '
    'C 315 90 310 90 305 92 C 314 100 320 110 323 117 '
    'C 315 117 309 116 304 114 C 303 132 296 150 284 164 '
    'C 283 140 280 118 271 102 C 258 92 238 92 214 98 '
    'C 204 94 196 100 194 110 C 193 118 195 126 198 135 '
    'C 182 126 173 108 179 90 C 168 104 154 114 139 116 '
    'C 136 130 136 146 136 164 Z'
)

hair_items = [
    path(HAIR_OUTER, fill=HAIR, stroke=INK, sw=3.8),
    # Deep inner hair shadow locks
    path('M 196 98 C 202 80 222 74 248 82 C 260 86 268 94 271 102 '
         'C 254 92 234 92 214 98 Z', fill=HAIR_D),
    path('M 121 108 C 127 114 134 116 139 116 C 136 130 136 146 136 164 '
         'C 126 146 119 126 121 108 Z', fill=HAIR_D),
    # Glossy cel-shaded upper hair highlights (#3C4452)
    path('M 156 46 C 186 29 230 27 260 46 C 234 41 194 43 164 58 Z', fill=HAIR_L),
    path('M 116 66 C 136 56 166 52 194 58 C 168 62 140 70 122 82 Z', fill=HAIR_L),
    path('M 181 106 C 180 86 196 70 220 72 C 202 78 190 92 192 114 Z', fill=HAIR_L),
    path('M 278 64 C 294 68 305 78 310 92 C 296 82 284 76 270 74 Z', fill=HAIR_L),
    # Signature forehead S-swoop lock & interior ink strand lines
    path('M 179 90 C 184 72 204 62 228 68 C 246 72 256 84 256 96', stroke=INK, sw=3.2),
    path('M 194 110 C 194 90 212 78 232 84', stroke=INK, sw=2.8),
    path('M 139 116 C 152 100 166 80 182 70', stroke=INK, sw=2.8),
    path('M 119 90 C 136 86 154 78 170 66', stroke=INK, sw=2.6),
    path('M 144 47 C 170 42 204 42 234 52', stroke=INK, sw=2.6),
    path('M 270 56 C 280 68 282 84 276 100', stroke=INK, sw=2.6),
]
hair = group('hair', hair_items)

# --------------------------------------------------------------------------- FX (hidden by default)
BOLTS = [
    'M 46 120 L 62 146 L 50 156 L 68 184 L 56 192 L 76 222',
    'M 374 116 L 360 142 L 374 150 L 358 180 L 370 188 L 352 222',
    'M 24 290 L 42 310 L 30 322 L 50 348',
    'M 396 280 L 378 306 L 390 316 L 372 346',
    'M 80 60 L 94 78 L 84 84 L 100 106',
]
fx_items = []
for b in BOLTS:
    fx_items.append(path(b, stroke=CYAN, sw=9, extra=dict(opacity=0.45, filter='url(#fGlow)')))
    fx_items.append(path(b, stroke=CYAN, sw=3.8))
    fx_items.append(path(b, stroke='#EFFFFF', sw=1.5))
fx = group('fx-lightning', fx_items, extra=' display="none"')

shadow = '<ellipse id="ground-shadow" cx="210" cy="720" rx="136" ry="8" fill="#080B11" opacity="0.22"/>'

# --------------------------------------------------------------------------- compose (z-order)
svg = '\n'.join([
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W*2}" height="{H*2}">',
    '  <title>SHAPER Superhero Mascot - Apex (Stitch 1:1 Vector Clone)</title>',
    DEFS,
    shadow,
    cape,
    legs,
    boots,
    torso,
    emblem,
    belt,
    arm_left,
    arm_right,
    head,
    eyes,
    brows,
    hair,
    fx,
    '</svg>',
])

if __name__ == '__main__':
    out = Path(__file__).resolve().parents[1] / 'shaper_superhero_design.svg'
    out.write_text(svg, encoding='utf-8')
    print('wrote', out, len(svg) // 1024, 'KB,', svg.count('<path'), 'paths')
