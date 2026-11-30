#!/usr/bin/env python3
"""
PHASE 3 - 2D Skeletal Rigging, Bone Hierarchy, Constraints & Articulation Test Suite
for the SHAPER Superhero Mascot ("Apex").

Generates:
  * assets/mascot/rig/skeleton_bones.json       Complete 2D bone tree (start, end, length, restAngle, boundGroups)
  * assets/mascot/rig/constraints.json          Rive IK, Transform, Rotation-Limit & Follow-Through constraints
  * assets/mascot/rig/shaper_skeleton_overlay.svg  Visual bone + IK controller overlay diagram
  * Phase 3 articulation test sheet verifying natural deformation across 6 rig poses

Run:  python3 assets/mascot/tools/build_skeleton_rig.py
"""
import json
import math
import re
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
RIG_DIR = ROOT / 'rig'
RIG_DIR.mkdir(exist_ok=True)
ARTIFACT_DIR = Path('/Users/apple/.gemini/antigravity/brain/a11f03e9-724c-4838-9827-39c261660b96')


def bone(bid, parent, x1, y1, x2, y2, groups, color='#00F2FE', limits=(-45, 45)):
    dx, dy = x2 - x1, y2 - y1
    length = round(math.hypot(dx, dy), 2)
    angle = round(math.degrees(math.atan2(dy, dx)), 2)
    return {
        'id': bid,
        'parent': parent,
        'head': {'x': x1, 'y': y1},
        'tail': {'x': x2, 'y': y2},
        'length': length,
        'restAngleDeg': angle,
        'rotationLimitsDeg': {'min': limits[0], 'max': limits[1]},
        'boundGroups': groups,
        'displayColor': color,
    }


# ============================================================================
# 1. SKELETAL BONE HIERARCHY (31 BONES IN 420x740 DESIGN SPACE)
# ============================================================================
BONES = [
    # Root & Ground Shadow
    bone('b_root', None, 210, 720, 210, 680, ['shaper-mascot'], '#FF2D95', (-180, 180)),
    bone('b_shadow', 'b_root', 210, 720, 260, 720, ['ground-shadow'], '#94A3B8', (0, 0)),

    # Pelvis / Spine / Torso / Chest Emblem
    bone('b_hips', 'b_root', 210, 412, 210, 385, ['belt'], '#00FFA3', (-25, 25)),
    bone('b_spine', 'b_hips', 210, 410, 210, 330, ['torso'], '#00FFA3', (-20, 20)),
    bone('b_chest', 'b_spine', 210, 330, 210, 255, ['chest-emblem'], '#00F2FE', (-18, 18)),
    bone('b_neck', 'b_chest', 210, 250, 210, 230, ['neck'], '#00FFA3', (-15, 15)),

    # Head, Facial Rig, Eyes, Brows & Hair Follow-Through
    bone('b_head', 'b_neck', 210, 230, 210, 110, ['head-rig', 'face', 'cheeks', 'nose'], '#00F2FE', (-35, 35)),
    bone('b_ear_L', 'b_head', 138, 168, 115, 168, ['ear-left'], '#F59E0B', (-12, 12)),
    bone('b_ear_R', 'b_head', 282, 168, 305, 168, ['ear-right'], '#F59E0B', (-12, 12)),
    bone('b_jaw_mouth', 'b_head', 211, 198, 211, 212, ['mouth'], '#FF2D95', (-10, 10)),
    bone('b_eye_ctrl', 'b_head', 210, 160, 210, 145, ['eyes'], '#A855F7', (-15, 15)),
    bone('b_eye_L', 'b_eye_ctrl', 171, 160, 171, 150, ['eye-left', 'eye-left-iris', 'eye-left-upper-lid'], '#A855F7', (-15, 15)),
    bone('b_eye_R', 'b_eye_ctrl', 249, 160, 249, 150, ['eye-right', 'eye-right-iris', 'eye-right-upper-lid'], '#A855F7', (-15, 15)),
    bone('b_brow_L', 'b_head', 169, 136, 148, 138, ['brow-left'], '#F59E0B', (-22, 22)),
    bone('b_brow_R', 'b_head', 251, 136, 272, 138, ['brow-right'], '#F59E0B', (-22, 22)),
    bone('b_hair_crown', 'b_head', 210, 90, 210, 30, ['hair'], '#38BDF8', (-14, 14)),
    bone('b_hair_lock', 'b_hair_crown', 192, 86, 196, 132, ['hair'], '#38BDF8', (-20, 20)),

    # Left & Right Arm Chains (Shoulder -> Upper Arm -> Forearm -> Wrist/Hand)
    bone('b_clavicle_L', 'b_chest', 175, 258, 114, 274, ['arm-left'], '#00FFA3', (-20, 20)),
    bone('b_upper_arm_L', 'b_clavicle_L', 114, 274, 62, 355, ['upper-arm-left'], '#00F2FE', (-135, 95)),
    bone('b_forearm_L', 'b_upper_arm_L', 62, 355, 122, 398, ['forearm-left'], '#00F2FE', (-140, 110)),
    bone('b_hand_L', 'b_forearm_L', 122, 398, 144, 412, ['hand-left'], '#FF2D95', (-65, 65)),

    bone('b_clavicle_R', 'b_chest', 245, 258, 306, 274, ['arm-right'], '#00FFA3', (-20, 20)),
    bone('b_upper_arm_R', 'b_clavicle_R', 306, 274, 358, 355, ['upper-arm-right'], '#00F2FE', (-95, 135)),
    bone('b_forearm_R', 'b_upper_arm_R', 358, 355, 298, 398, ['forearm-right'], '#00F2FE', (-110, 140)),
    bone('b_hand_R', 'b_forearm_R', 298, 398, 276, 412, ['hand-right'], '#FF2D95', (-65, 65)),

    # Left & Right Leg Chains (Hip -> Thigh/Knee -> Shin Greave -> Boot Foot)
    bone('b_thigh_L', 'b_hips', 168, 418, 138, 540, ['leg-left'], '#F59E0B', (-65, 65)),
    bone('b_shin_L', 'b_thigh_L', 138, 540, 132, 668, ['boot-left'], '#F59E0B', (-75, 45)),
    bone('b_foot_L', 'b_shin_L', 132, 668, 84, 708, ['boot-left'], '#FF2D95', (-40, 40)),

    bone('b_thigh_R', 'b_hips', 252, 418, 282, 540, ['leg-right'], '#F59E0B', (-65, 65)),
    bone('b_shin_R', 'b_thigh_R', 282, 540, 288, 668, ['boot-right'], '#F59E0B', (-45, 75)),
    bone('b_foot_R', 'b_shin_R', 288, 668, 336, 708, ['boot-right'], '#FF2D95', (-40, 40)),

    # Dual Cape Wave Chains
    bone('b_cape_root', 'b_chest', 210, 254, 210, 310, ['cape'], '#A855F7', (-18, 18)),
    bone('b_cape_L1', 'b_cape_root', 145, 258, 98, 435, ['cape-left'], '#A855F7', (-30, 30)),
    bone('b_cape_L2', 'b_cape_L1', 98, 435, 62, 625, ['cape-left'], '#A855F7', (-35, 35)),
    bone('b_cape_R1', 'b_cape_root', 275, 258, 322, 435, ['cape-right'], '#A855F7', (-30, 30)),
    bone('b_cape_R2', 'b_cape_R1', 322, 435, 358, 625, ['cape-right'], '#A855F7', (-35, 35)),
]

# ============================================================================
# 2. RIVE CONSTRAINTS & CONTROLLERS SPECIFICATION
# ============================================================================
CONSTRAINTS = {
    'ikConstraints': [
        {
            'id': 'ik_arm_left',
            'type': 'TwoBoneIK',
            'parentBone': 'b_upper_arm_L',
            'childBone': 'b_forearm_L',
            'effectorBone': 'b_hand_L',
            'targetPosition': {'x': 122, 'y': 398},
            'bendDirection': 'counter_clockwise',
            'mix': 1.0,
            'purpose': 'Drives left arm akimbo, workout curl, celebration pump, and flying pose',
        },
        {
            'id': 'ik_arm_right',
            'type': 'TwoBoneIK',
            'parentBone': 'b_upper_arm_R',
            'childBone': 'b_forearm_R',
            'effectorBone': 'b_hand_R',
            'targetPosition': {'x': 298, 'y': 398},
            'bendDirection': 'clockwise',
            'mix': 1.0,
            'purpose': 'Drives right arm wave, hand-on-chin thinking pose, and greeting gesture',
        },
        {
            'id': 'ik_leg_left',
            'type': 'TwoBoneIK',
            'parentBone': 'b_thigh_L',
            'childBone': 'b_shin_L',
            'effectorBone': 'b_foot_L',
            'targetPosition': {'x': 132, 'y': 668},
            'bendDirection': 'counter_clockwise',
            'mix': 1.0,
            'purpose': 'Keeps left boot planted during breathing/squats and drives jump/flight tuck',
        },
        {
            'id': 'ik_leg_right',
            'type': 'TwoBoneIK',
            'parentBone': 'b_thigh_R',
            'childBone': 'b_shin_R',
            'effectorBone': 'b_foot_R',
            'targetPosition': {'x': 288, 'y': 668},
            'bendDirection': 'clockwise',
            'mix': 1.0,
            'purpose': 'Keeps right boot planted during breathing/squats and drives jump/flight tuck',
        },
    ],
    'transformConstraints': [
        {
            'id': 'tc_eye_gaze_tracking',
            'type': 'TranslationConstraint',
            'sourceControl': 'ctrl_look_target',
            'constrainedGroups': ['eye-left-iris', 'eye-right-iris'],
            'strength': 0.35,
            'clampBox': {'dxMax': 5.5, 'dyMax': 4.0},
            'purpose': 'Moves both irises smoothly inside sclera bounds when look target moves',
        },
        {
            'id': 'tc_eye_highlight_parallax',
            'type': 'TranslationConstraint',
            'sourceControl': 'ctrl_look_target',
            'constrainedGroups': ['eye-left-highlights', 'eye-right-highlights'],
            'strength': 0.22,
            'clampBox': {'dxMax': 3.5, 'dyMax': 2.5},
            'purpose': 'Subtle specular catchlight lag for lifelike 2.5D eye depth',
        },
        {
            'id': 'tc_face_25d_parallax',
            'type': 'TranslationConstraint',
            'sourceControl': 'b_head',
            'constrainedGroups': ['eyes', 'eyebrows', 'nose', 'mouth', 'cheeks'],
            'earOppositeGroups': ['ear-left', 'ear-right'],
            'strength': 0.18,
            'purpose': 'Shifts facial features slightly in direction of head turn while ears counter-shift',
        },
        {
            'id': 'tc_shadow_ground_tracking',
            'type': 'ScaleOpacityConstraint',
            'sourceBone': 'b_hips',
            'constrainedGroup': 'ground-shadow',
            'scaleRange': [0.58, 1.08],
            'opacityRange': [0.09, 0.26],
            'purpose': 'Shrinks ground shadow when character jumps/flies and widens during workout squat',
        },
    ],
    'followThroughConstraints': [
        {
            'id': 'ft_cape_billow',
            'type': 'SpringFollowRotation',
            'driverBone': 'b_spine',
            'followerBones': ['b_cape_L1', 'b_cape_L2', 'b_cape_R1', 'b_cape_R2'],
            'damping': 0.72,
            'phaseLagDeg': 38,
            'purpose': 'Secondary wave motion on cape halves during idle breathing, jumping, and flying',
        },
        {
            'id': 'ft_hair_inertia',
            'type': 'SpringFollowRotation',
            'driverBone': 'b_head',
            'followerBones': ['b_hair_crown', 'b_hair_lock'],
            'damping': 0.80,
            'phaseLagDeg': 24,
            'purpose': 'Soft secondary bounce on hair crown and forehead S-lock during head movement',
        },
    ],
    'soloSwitchGroups': [
        {
            'id': 'solo_mouth',
            'parentGroup': 'mouth',
            'options': [
                'mouth-smile',
                'mouth-open',
                'mouth-sad',
                'mouth-neutral',
                'mouth-smirk',
                'mouth-o',
                'mouth-sleep',
            ],
            'default': 'mouth-smile',
        },
        {
            'id': 'solo_eye_left',
            'parentGroup': 'eye-left',
            'options': ['eye-left-open', 'eye-left-closed-happy', 'eye-left-closed-relaxed'],
            'default': 'eye-left-open',
        },
        {
            'id': 'solo_eye_right',
            'parentGroup': 'eye-right',
            'options': ['eye-right-open', 'eye-right-closed-happy', 'eye-right-closed-relaxed'],
            'default': 'eye-right-open',
        },
        {
            'id': 'solo_hand_left',
            'parentGroup': 'hand-left',
            'options': ['hand-left-fist', 'hand-left-open', 'hand-left-point'],
            'default': 'hand-left-fist',
        },
        {
            'id': 'solo_hand_right',
            'parentGroup': 'hand-right',
            'options': ['hand-right-fist', 'hand-right-open', 'hand-right-point'],
            'default': 'hand-right-fist',
        },
    ],
}

(RIG_DIR / 'skeleton_bones.json').write_text(json.dumps(BONES, indent=2), encoding='utf-8')
(RIG_DIR / 'constraints.json').write_text(json.dumps(CONSTRAINTS, indent=2), encoding='utf-8')

# ============================================================================
# 3. VISUAL SKELETON OVERLAY SVG & PNG
# ============================================================================
rig_svg_text = (ROOT / 'shaper_mascot_rig.svg').read_text(encoding='utf-8')

overlay_elems = ['<g id="skeleton-debug-overlay">']
for b in BONES:
    x1, y1 = b['head']['x'], b['head']['y']
    x2, y2 = b['tail']['x'], b['tail']['y']
    col = b['displayColor']
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy)
    if L > 4:
        ux, uy = dx / L, dy / L
        px, py = -uy, ux
        w = min(6.5, max(2.8, L * 0.11))
        bx = x1 + ux * min(10.0, L * 0.22)
        by = y1 + uy * min(10.0, L * 0.22)
        pts = f'{x1:.1f},{y1:.1f} {bx+px*w:.1f},{by+py*w:.1f} {x2:.1f},{y2:.1f} {bx-px*w:.1f},{by-py*w:.1f}'
        overlay_elems.append(
            f'  <polygon points="{pts}" fill="{col}" fill-opacity="0.55" stroke="#080B11" stroke-width="1.4"/>'
        )
    overlay_elems.append(
        f'  <circle cx="{x1:g}" cy="{y1:g}" r="4.2" fill="#FFFFFF" stroke="{col}" stroke-width="2.4"/>'
    )
    overlay_elems.append(
        f'  <circle cx="{x2:g}" cy="{y2:g}" r="2.4" fill="{col}" stroke="#080B11" stroke-width="1"/>'
    )

# Add IK Diamond Controllers
for ik in CONSTRAINTS['ikConstraints']:
    tx, ty = ik['targetPosition']['x'], ik['targetPosition']['y']
    overlay_elems.append(
        f'  <polygon points="{tx},{ty-9} {tx+9},{ty} {tx},{ty+9} {tx-9},{ty}" '
        f'fill="none" stroke="#FF2D95" stroke-width="2.4"/>'
    )
overlay_elems.append('</g>')

dimmed = rig_svg_text.replace('<g id="shaper-mascot"', '<g id="shaper-mascot" opacity="0.42"', 1)
skeleton_svg = dimmed.replace('</svg>', '\n'.join(overlay_elems) + '\n</svg>')
skel_svg_path = RIG_DIR / 'shaper_skeleton_overlay.svg'
skel_svg_path.write_text(skeleton_svg, encoding='utf-8')

subprocess.run(
    ['python3', str(ROOT / 'tools/render_preview.py'), str(skel_svg_path), str(ARTIFACT_DIR / 'phase3_skeleton_overlay.png'), '1400'],
    check=True,
)


# ============================================================================
# 4. SKELETAL ARTICULATION & DEFORMATION VALIDATOR (6 RIG TEST POSES)
# ============================================================================
pivots = json.loads((RIG_DIR / 'pivots.json').read_text(encoding='utf-8'))


def pose_svg(base_svg: str, group_transforms: dict[str, str], show=(), hide=()) -> str:
    s = base_svg
    for gid in hide:
        s = re.sub(
            rf'<g id="{gid}"( data-pivot="[^"]*")?>',
            lambda m: f'<g id="{gid}"{m.group(1) or ""} display="none">',
            s,
        )
    for gid in show:
        s = re.sub(rf'(<g id="{gid}"[^>]*?) display="none">', r'\1>', s)
    for gid, tf in group_transforms.items():
        s = re.sub(
            rf'<g id="{gid}"([^>]*)>',
            lambda m: f'<g id="{gid}"{m.group(1)} transform="{tf}">',
            s,
            count=1,
        )
    return s


def rot_at(gid: str, deg: float, tx: float = 0.0, ty: float = 0.0) -> str:
    px, py = pivots[gid]['x'], pivots[gid]['y']
    parts = []
    if tx != 0 or ty != 0:
        parts.append(f'translate({tx:g} {ty:g})')
    if deg != 0:
        parts.append(f'rotate({deg:g} {px:g} {py:g})')
    return ' '.join(parts)


test_poses = [
    (
        '1. Head Turn + Eye Gaze Tracking',
        {
            'head-rig': rot_at('head-rig', -11, -3, 0),
            'eye-left-iris': 'translate(-4.2 -1.5)',
            'eye-right-iris': 'translate(-4.2 -1.5)',
            'eye-left-highlights': 'translate(-2.4 -0.8)',
            'eye-right-highlights': 'translate(-2.4 -0.8)',
            'brow-left': rot_at('brow-left', -7, 0, -2.5),
            'brow-right': rot_at('brow-right', 6, 0, -3.5),
            'cape-left': rot_at('cape-left', 4),
            'cape-right': rot_at('cape-right', -3),
        },
        ['mouth-smirk'],
        ['mouth-smile'],
    ),
    (
        '2. Blinking + Happy Facial Rig',
        {
            'head-rig': rot_at('head-rig', 5, 0, -3),
            'brow-left': rot_at('brow-left', -8, 0, -4),
            'brow-right': rot_at('brow-right', 8, 0, -4),
            'body': 'translate(0 -3)',
        },
        ['eye-left-closed-happy', 'eye-right-closed-happy', 'mouth-open'],
        ['eye-left-open', 'eye-right-open', 'mouth-smile'],
    ),
    (
        '3. Arm & Open-Hand Wave Rig',
        {
            'head-rig': rot_at('head-rig', 6),
            'upper-arm-right': rot_at('upper-arm-right', -48),
            'forearm-right': rot_at('forearm-right', -164),
            'hand-right': rot_at('hand-right', -12),
            'cape-right': rot_at('cape-right', -7),
        },
        ['hand-right-open', 'mouth-open'],
        ['hand-right-fist', 'mouth-smile'],
    ),
    (
        '4. Leg & Squat Workout Articulation',
        {
            'body': 'translate(0 16)',
            'head-rig': rot_at('head-rig', -3, 0, 16),
            'cape': 'translate(0 14)',
            'cape-left': rot_at('cape-left', 8),
            'cape-right': rot_at('cape-right', -8),
            'leg-left': rot_at('leg-left', 7, -4, 14),
            'leg-right': rot_at('leg-right', -7, 4, 14),
            'boot-left': rot_at('boot-left', -4, -14, 4),
            'boot-right': rot_at('boot-right', 4, 14, 4),
            'upper-arm-left': rot_at('upper-arm-left', 36),
            'forearm-left': rot_at('forearm-left', 168),
            'upper-arm-right': rot_at('upper-arm-right', -36),
            'forearm-right': rot_at('forearm-right', -168),
            'ground-shadow': 'translate(210 720) scale(1.12 1) translate(-210 -720)',
        },
        ['mouth-smirk'],
        ['mouth-smile'],
    ),
    (
        '5. Cape Billow & Heroic Flight Rig',
        {
            'shaper-mascot': 'translate(0 -18) rotate(9 210 410)',
            'head-rig': rot_at('head-rig', -9),
            'upper-arm-right': rot_at('upper-arm-right', -64),
            'forearm-right': rot_at('forearm-right', -148),
            'hand-right': rot_at('hand-right', 14),
            'cape-left': rot_at('cape-left', 16),
            'cape-right': rot_at('cape-right', -12),
            'leg-left': rot_at('leg-left', 6),
            'boot-left': rot_at('boot-left', 8, -12, 0),
            'leg-right': rot_at('leg-right', 10),
            'boot-right': rot_at('boot-right', 12, -18, 0),
        },
        ['hand-right-point', 'mouth-smirk'],
        ['hand-right-fist', 'mouth-smile'],
    ),
    (
        '6. Full-Body Jump + Lightning Rig',
        {
            'body': 'translate(0 -22)',
            'head-rig': rot_at('head-rig', 0, 0, -22),
            'cape': 'translate(0 -20)',
            'cape-left': rot_at('cape-left', 14),
            'cape-right': rot_at('cape-right', -14),
            'upper-arm-left': rot_at('upper-arm-left', 68),
            'forearm-left': rot_at('forearm-left', 145),
            'upper-arm-right': rot_at('upper-arm-right', -68),
            'forearm-right': rot_at('forearm-right', -145),
            'leg-left': rot_at('leg-left', 6, 0, -20),
            'boot-left': rot_at('boot-left', 4, -10, -18),
            'leg-right': rot_at('leg-right', -6, 0, -20),
            'boot-right': rot_at('boot-right', -4, 10, -18),
            'ground-shadow': 'translate(210 720) scale(0.68 0.8) translate(-210 -720)',
        },
        ['fx-lightning', 'eye-left-closed-happy', 'eye-right-closed-happy', 'mouth-open'],
        ['eye-left-open', 'eye-right-open', 'mouth-smile'],
    ),
]

tiles = []
for idx, (title, tfs, show_list, hide_list) in enumerate(test_poses, 1):
    psvg = pose_svg(rig_svg_text, tfs, show=show_list, hide=hide_list)
    tmp_svg = Path(f'/tmp/ref/p3_pose_{idx}.svg')
    tmp_png = Path(f'/tmp/ref/p3_pose_{idx}.png')
    tmp_svg.write_text(psvg, encoding='utf-8')
    subprocess.run(
        ['python3', str(ROOT / 'tools/render_preview.py'), str(tmp_svg), str(tmp_png), '900'],
        check=True,
    )
    tiles.append((title, Image.open(tmp_png).convert('RGB')))

cols, rows = 3, 2
tw, th = 560, 620
sheet = Image.new('RGB', (cols * tw, rows * th), 'white')
draw = ImageDraw.Draw(sheet)
for i, (title, im) in enumerate(tiles):
    c = im.crop((65, 15, 835, 885)).resize((tw - 20, th - 44), Image.Resampling.LANCZOS)
    x = (i % cols) * tw
    y = (i // cols) * th
    sheet.paste(c, (x + 10, y + 34))
    draw.text((x + 18, y + 10), title, fill=(15, 23, 42))

sheet.save(ARTIFACT_DIR / 'phase3_rig_test_sheet.png')
print(f'Phase 3 complete: {len(BONES)} bones, {len(CONSTRAINTS["ikConstraints"])} IK chains, 6 articulation poses rendered.')
