#!/usr/bin/env python3
"""
PHASE 2 - rig-ready vector build for the SHAPER superhero mascot ("Apex"),
cloned 1:1 from stitch_shaper_3d_superhero_mascot/screen.png.

Reads the Phase-1 hand-authored geometry from build_hero_svg.py and re-assembles it as:
  * assets/mascot/shaper_mascot_rig.svg      layered/nested master (default pose identical to Phase 1)
  * assets/mascot/parts/<part>.svg           every part exported alone, same viewBox => perfectly aligned
  * assets/mascot/rig/pivots.json            pivot (transform-origin) of every part
  * assets/mascot/rig/hierarchy.json         parent/child tree

Run:  python3 assets/mascot/tools/build_rig_svg.py
"""
import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_hero_svg as H  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
PARTS_DIR = ROOT / 'parts'
RIG_DIR = ROOT / 'rig'
PARTS_DIR.mkdir(exist_ok=True)
RIG_DIR.mkdir(exist_ok=True)

INK, ARMOR, ARMOR_D, ARMOR_L, ARMOR_LL, SUIT, CYAN = (
    H.INK, H.ARMOR, H.ARMOR_D, H.ARMOR_L, H.ARMOR_LL, H.SUIT, H.CYAN
)

PIVOTS: dict[str, tuple[float, float]] = {}
PARENT: dict[str, str | None] = {}
STANDALONE: dict[str, str] = {}


def mx(x):
    return H.CX2 - x


def g(gid, items=(), children=(), pivot=None, hidden=False, standalone=True):
    own = '\n'.join(i for i in items if i)
    if standalone and own:
        STANDALONE[gid] = f'<g id="{gid}">\n{own}\n</g>'
    if pivot:
        PIVOTS[gid] = pivot
    attr = f' id="{gid}"'
    if pivot:
        attr += f' data-pivot="{pivot[0]:g},{pivot[1]:g}"'
    if hidden:
        attr += ' display="none"'
    body = '\n'.join(x for x in [own, *children] if x)
    body = '\n'.join('  ' + ln for ln in body.split('\n'))
    return f'<g{attr}>\n{body}\n</g>'


def register_parent(parent, *kids):
    for k in kids:
        PARENT[k] = parent


# ============================================================================ CAPE
cape_left = g('cape-left', [
    H.path(H.CAPE_OUT, fill='url(#gCapeOuter)'),
    H.path('M 94 398 C 76 472 54 556 54 634 L 68 646 L 67 604 C 68 548 84 470 104 398 Z',
           fill='#151920', extra=dict(opacity=0.72)),
    H.path(H.CAPE_OUT_EDGE, stroke=INK, sw=3.8),
    H.path(H.CAPE_IN, fill='url(#gCapeLining)'),
    H.path('M 126 300 C 112 384 96 486 92 598 L 126 607 C 128 498 138 394 146 300 Z',
           fill='url(#gCapeFold)', extra=dict(opacity=0.65)),
    H.path(H.CAPE_IN_EDGE, stroke=INK, sw=3.2),
    H.path('M 76 490 C 70 535 67 572 68 598', stroke=H.CYAN_L, sw=2.2, extra=dict(opacity=0.75)),
], pivot=(145, 258))

cape_right = g('cape-right', [
    H.path(H.CAPE_OUT.replace('213', '207.5'), fill='url(#gCapeOuter)', mirror=True),
    H.path('M 94 398 C 76 472 54 556 54 634 L 68 646 L 67 604 C 68 548 84 470 104 398 Z',
           fill='#151920', extra=dict(opacity=0.72), mirror=True),
    H.path(H.CAPE_OUT_EDGE, stroke=INK, sw=3.8, mirror=True),
    H.path(H.CAPE_IN, fill='url(#gCapeLining)', mirror=True),
    H.path('M 126 300 C 112 384 96 486 92 598 L 126 607 C 128 498 138 394 146 300 Z',
           fill='url(#gCapeFold)', extra=dict(opacity=0.65), mirror=True),
    H.path(H.CAPE_IN_EDGE, stroke=INK, sw=3.2, mirror=True),
    H.path('M 76 490 C 70 535 67 572 68 598', stroke=H.CYAN_L, sw=2.2, extra=dict(opacity=0.75), mirror=True),
], pivot=(mx(145), 258))

cape = g('cape', children=[cape_left, cape_right], pivot=(210, 254), standalone=False)
register_parent('cape', 'cape-left', 'cape-right')

# ============================================================================ LEGS & BOOTS
leg_left = g('leg-left', H.leg(False), pivot=(168, 418))
leg_right = g('leg-right', H.leg(True), pivot=(mx(168), 418))
legs = g('legs', children=[leg_left, leg_right], pivot=(210, 418), standalone=False)
register_parent('legs', 'leg-left', 'leg-right')

boot_left = g('boot-left', H.boot(False), pivot=(132, 570))
boot_right = g('boot-right', H.boot(True), pivot=(mx(132), 570))
boots = g('boots', children=[boot_left, boot_right], pivot=(210, 570), standalone=False)
register_parent('boots', 'boot-left', 'boot-right')

# ============================================================================ TORSO / NECK / EMBLEM / BELT
neck_items = H.torso_items[:10]
torso_items = H.torso_items[10:]
neck = g('neck', neck_items, pivot=(210, 250))
torso = g('torso', torso_items, pivot=(210, 410))
emblem = g('chest-emblem', [
    H.path(H.SHIELD_OUTER, fill='#071924', stroke=INK, sw=5),
    H.path(H.SHIELD_OUTER, stroke=CYAN, sw=7.5, extra=dict(opacity=0.55, filter='url(#fGlow)')),
    H.path(H.SHIELD_INNER, fill='#092230', stroke=CYAN, sw=3.4),
    H.path(H.SHIELD_S, stroke=CYAN, sw=9, extra=dict(opacity=0.55, filter='url(#fGlow)')),
    H.path(H.SHIELD_S, stroke=CYAN, sw=6.6),
    H.path(H.SHIELD_S, stroke=H.CYAN_L, sw=2.8),
], pivot=(210, 294))
belt = g('belt', H.belt_items, pivot=(210, 408))


# ============================================================================ HANDS (fist + gesture variants)
def hand_matrix(mirror):
    th = math.radians(126)
    k = 1.05
    c, s = k * math.cos(th), k * math.sin(th)
    wx, wy = 122, 398
    if not mirror:
        return f'matrix({c:.4f} {s:.4f} {-s:.4f} {c:.4f} {wx} {wy})'
    return f'matrix({-c:.4f} {s:.4f} {s:.4f} {c:.4f} {mx(wx)} {wy})'


def finger(x, y0, y1, w=5.6):
    d = f'M {x} {y0} L {x} {y1}'
    return [H.path(d, stroke=INK, sw=w + 3), H.path(d, stroke=ARMOR_D, sw=w)]


def open_hand_local():
    items = [
        H.path('M -13 -10 C -15 -24 -14 -30 -12 -34 L 12 -34 C 14 -30 15 -24 13 -10 Z',
               fill=ARMOR_D, stroke=INK, sw=3),
    ]
    for x, y1 in ((-9.5, -50), (-3.2, -55), (3.2, -52), (9.5, -46)):
        items += finger(x, -28, y1)
    items += [
        H.path('M -11 -14 L -23 -28', stroke=INK, sw=8.8),
        H.path('M -11 -14 L -23 -28', stroke=ARMOR_D, sw=5.6),
        H.path('M -10 -29 L 10 -29 L 9 -20 L -9 -20 Z', fill=ARMOR, stroke=INK, sw=1.8),
        H.path('M -14 -2 L 14 -2 L 13 -11 L -13 -11 Z', fill=ARMOR, stroke=INK, sw=2.4),
        H.path('M -8 -6.5 L 8 -6.5', stroke=CYAN, sw=1.8),
    ]
    return items


def point_hand_local():
    items = [
        H.path('M -13 -10 C -15 -24 -14 -30 -12 -34 L 12 -34 C 14 -30 15 -24 13 -10 Z',
               fill=ARMOR_D, stroke=INK, sw=3),
        *finger(-6.5, -28, -58),
        *finger(0, -28, -35), *finger(6.5, -28, -34), *finger(12, -26, -32, 5),
        H.path('M -12 -14 L -18 -25', stroke=INK, sw=8.4),
        H.path('M -12 -14 L -18 -25', stroke=ARMOR_D, sw=5.4),
        H.path('M -10 -28 L 10 -28 L 9 -20 L -9 -20 Z', fill=ARMOR, stroke=INK, sw=1.8),
        H.path('M -14 -2 L 14 -2 L 13 -11 L -13 -11 Z', fill=ARMOR, stroke=INK, sw=2.4),
        H.path('M -8 -6.5 L 8 -6.5', stroke=CYAN, sw=1.8),
    ]
    return items


def hand_group(side):
    mir = side == 'right'
    arm_items = H.arm(mir)
    fist_items = arm_items[7:11]
    wrist = (mx(122) if mir else 122, 398)
    mat = hand_matrix(mir)
    fist = g(f'hand-{side}-fist', fist_items, pivot=wrist)
    open_h = g(f'hand-{side}-open', [f'<g transform="{mat}">'] + open_hand_local() + ['</g>'], pivot=wrist, hidden=True)
    point = g(f'hand-{side}-point', [f'<g transform="{mat}">'] + point_hand_local() + ['</g>'], pivot=wrist, hidden=True)
    return g(f'hand-{side}', children=[fist, open_h, point], pivot=wrist, standalone=False), (
        f'hand-{side}-fist', f'hand-{side}-open', f'hand-{side}-point'
    )


def arm_group(side):
    mir = side == 'right'
    a = H.arm(mir)
    shoulder = (mx(114) if mir else 114, 274)
    elbow = (mx(62) if mir else 62, 355)
    hand, hand_variants = hand_group(side)
    forearm = g(f'forearm-{side}', a[2:7], children=[hand], pivot=elbow)
    upper = g(f'upper-arm-{side}', [a[0], a[1], a[11], a[12], a[13], a[14]], children=[forearm], pivot=shoulder)
    arm = g(f'arm-{side}', children=[upper], pivot=shoulder, standalone=False)
    register_parent(f'arm-{side}', f'upper-arm-{side}')
    register_parent(f'upper-arm-{side}', f'forearm-{side}')
    register_parent(f'forearm-{side}', f'hand-{side}')
    register_parent(f'hand-{side}', *hand_variants)
    return arm


arm_left = arm_group('left')
arm_right = arm_group('right')

body = g('body', children=[neck, torso, emblem, belt, arm_left, arm_right], pivot=(210, 412), standalone=False)
register_parent('body', 'neck', 'torso', 'chest-emblem', 'belt', 'arm-left', 'arm-right')

# ============================================================================ HEAD RIG
hi = H.head_items
ear_left = g('ear-left', hi[0:2], pivot=(138, 168))
ear_right = g('ear-right', hi[2:4], pivot=(mx(138), 168))
face = g('face', hi[4:10], pivot=(210, 230))
cheeks = g('cheeks', hi[10:12], pivot=(210, 184))
nose = g('nose', hi[12:14], pivot=(210, 180))

# ---- mouth variants (centred at (211, 198))
mouth_smile = g('mouth-smile', hi[14:17], pivot=(211, 198))
mouth_open = g('mouth-open', [
    H.path('M 184 192 C 194 220 228 220 238 192 C 224 199 198 199 184 192 Z', fill='#3A1520', stroke=INK, sw=2.8),
    H.path('M 189 194 C 201 199 221 199 233 194 L 231 199 C 220 203 202 203 191 199 Z', fill='#FFFFFF'),
    H.path('M 200 211 C 205 205 217 205 222 211 C 217 216 205 216 200 211 Z', fill='#E4707A'),
], pivot=(211, 198), hidden=True)
mouth_sad = g('mouth-sad', [
    H.path('M 190 206 C 202 195 220 195 232 206', stroke=INK, sw=3),
], pivot=(211, 200), hidden=True)
mouth_neutral = g('mouth-neutral', [
    H.path('M 193 200 C 205 202 217 202 229 200', stroke=INK, sw=3),
], pivot=(211, 200), hidden=True)
mouth_smirk = g('mouth-smirk', [
    H.path('M 190 200 C 206 204 224 200 238 190', stroke=INK, sw=3),
    H.path('M 236 188 L 240 192', stroke=INK, sw=2.6),
], pivot=(211, 198), hidden=True)
mouth_o = g('mouth-o', [
    H.ellipse(211, 201, 7.5, 9, fill='#3A1520', stroke=INK, stroke_width=2.8),
    H.ellipse(211, 206, 4, 2.8, fill='#E4707A'),
], pivot=(211, 201), hidden=True)
mouth_sleep = g('mouth-sleep', [
    H.path('M 198 200 C 207 205 215 205 224 200', stroke=INK, sw=2.6),
], pivot=(211, 201), hidden=True)

mouth = g('mouth', children=[mouth_smile, mouth_open, mouth_sad, mouth_neutral, mouth_smirk, mouth_o, mouth_sleep],
          pivot=(211, 198), standalone=False)
register_parent('mouth', 'mouth-smile', 'mouth-open', 'mouth-sad', 'mouth-neutral', 'mouth-smirk', 'mouth-o', 'mouth-sleep')


def eye_group(side, cx, cy=160):
    mir = side == 'right'
    e = H.eye(cx, cy, mirror=mir)  # sclera(0), iris(1), ring(2), pupil(3), hl1(4), hl2(5), lash(6)
    sclera = g(f'eye-{side}-sclera', [e[0]], pivot=(cx, cy))
    iris = g(f'eye-{side}-iris', [e[1], e[2], e[3]], pivot=(cx, cy))
    highlights = g(f'eye-{side}-highlights', [e[4], e[5]], pivot=(cx, cy))
    lid = g(f'eye-{side}-upper-lid', [e[6]], pivot=(cx, cy - 3))
    open_g = g(f'eye-{side}-open', children=[sclera, iris, highlights, lid], pivot=(cx, cy), standalone=False)
    happy = g(f'eye-{side}-closed-happy', [
        H.path(f'M {cx-17} {cy+4} C {cx-10} {cy-11} {cx+10} {cy-11} {cx+17} {cy+4}', stroke=INK, sw=4.6),
    ], pivot=(cx, cy), hidden=True)
    relaxed = g(f'eye-{side}-closed-relaxed', [
        H.path(f'M {cx-17} {cy-2} C {cx-10} {cy+10} {cx+10} {cy+10} {cx+17} {cy-2}', stroke=INK, sw=4.6),
        H.path(f'M {cx-12} {cy+5} L {cx-15} {cy+9} M {cx} {cy+7} L {cx} {cy+11} M {cx+12} {cy+5} L {cx+15} {cy+9}',
               stroke=INK, sw=2),
    ], pivot=(cx, cy), hidden=True)
    grp = g(f'eye-{side}', children=[open_g, happy, relaxed], pivot=(cx, cy), standalone=False)
    register_parent(f'eye-{side}', f'eye-{side}-open', f'eye-{side}-closed-happy', f'eye-{side}-closed-relaxed')
    register_parent(f'eye-{side}-open', f'eye-{side}-sclera', f'eye-{side}-iris', f'eye-{side}-highlights',
                    f'eye-{side}-upper-lid')
    return grp


eye_left = eye_group('left', 171)
eye_right = eye_group('right', 249)
eyes = g('eyes', children=[eye_left, eye_right], pivot=(210, 160), standalone=False)
register_parent('eyes', 'eye-left', 'eye-right')

brow_left = g('brow-left', [H.path(H.BROW, fill=INK, stroke=INK, sw=2.2)], pivot=(169, 136))
brow_right = g('brow-right', [H.path(H.BROW, fill=INK, stroke=INK, sw=2.2, mirror=True)], pivot=(mx(169), 136))
eyebrows = g('eyebrows', children=[brow_left, brow_right], pivot=(210, 136), standalone=False)
register_parent('eyebrows', 'brow-left', 'brow-right')

hair = g('hair', H.hair_items, pivot=(210, 90))

head_rig = g('head-rig', children=[ear_left, ear_right, face, cheeks, nose, mouth, eyes, eyebrows, hair],
             pivot=(210, 230), standalone=False)
register_parent('head-rig', 'ear-left', 'ear-right', 'face', 'cheeks', 'nose', 'mouth', 'eyes', 'eyebrows', 'hair')

# ============================================================================ LIGHTNING FX
bolt_groups, bolt_ids = [], []
for n, b in enumerate(H.BOLTS, 1):
    nums = [float(v) for v in b.replace('M', ' ').replace('L', ' ').split()]
    xs, ys = nums[0::2], nums[1::2]
    piv = (round(sum(xs) / len(xs)), round(sum(ys) / len(ys)))
    bolt_groups.append(g(f'bolt-{n}', [
        H.path(b, stroke=CYAN, sw=9, extra=dict(opacity=0.45, filter='url(#fGlow)')),
        H.path(b, stroke=CYAN, sw=3.8),
        H.path(b, stroke='#EFFFFF', sw=1.5),
    ], pivot=piv))
    bolt_ids.append(f'bolt-{n}')
fx = g('fx-lightning', children=bolt_groups, pivot=(210, 240), hidden=True, standalone=False)
register_parent('fx-lightning', *bolt_ids)

shadow = g('ground-shadow', ['<ellipse cx="210" cy="720" rx="136" ry="8" fill="#080B11" opacity="0.22"/>'],
           pivot=(210, 720))

# ============================================================================ ROOT + EXPORT
root = g('shaper-mascot', children=[shadow, cape, legs, boots, body, head_rig, fx], pivot=(210, 720), standalone=False)
register_parent('shaper-mascot', 'ground-shadow', 'cape', 'legs', 'boots', 'body', 'head-rig', 'fx-lightning')

markers = []
for name, (px, py) in PIVOTS.items():
    markers.append(
        f'<g data-for="{name}"><circle cx="{px:g}" cy="{py:g}" r="3.2" fill="#FF2D95" stroke="#fff" stroke-width="1"/>'
        f'<path d="M {px-6:g} {py:g} L {px+6:g} {py:g} M {px:g} {py-6:g} L {px:g} {py+6:g}" stroke="#FF2D95" stroke-width="1.2"/></g>'
    )
pivot_layer = '<g id="rig-pivots" display="none">\n' + '\n'.join(markers) + '\n</g>'

HEAD = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {H.W} {H.H}" width="{H.W*2}" height="{H.H*2}">'
rig_svg = '\n'.join([HEAD, '  <title>SHAPER Mascot Rig (Phase 2 - Stitch Clone)</title>', H.DEFS, root, pivot_layer, '</svg>'])
(ROOT / 'shaper_mascot_rig.svg').write_text(rig_svg, encoding='utf-8')

for old in PARTS_DIR.glob('*.svg'):
    old.unlink()
for name, markup in STANDALONE.items():
    (PARTS_DIR / f'{name}.svg').write_text('\n'.join([HEAD, H.DEFS, markup, '</svg>']), encoding='utf-8')

(RIG_DIR / 'pivots.json').write_text(
    json.dumps({k: {'x': v[0], 'y': v[1]} for k, v in PIVOTS.items()}, indent=2), encoding='utf-8'
)
(RIG_DIR / 'hierarchy.json').write_text(json.dumps(PARENT, indent=2), encoding='utf-8')

print(f'rig svg: {len(rig_svg)//1024} KB | groups with pivots: {len(PIVOTS)} | standalone parts: {len(STANDALONE)}')
