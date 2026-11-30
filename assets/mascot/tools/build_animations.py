#!/usr/bin/env python3
"""
PHASE 4 - Animation Development for the SHAPER Superhero Mascot ("Apex").

Builds all 10 required animations using the exact same rigged character design (shaper_mascot_rig.svg):
  1. IDLE        - Breathing, blinking, subtle cape movement
  2. HAPPY       - Smiling and waving
  3. CELEBRATE   - Jumping with electric lightning effects
  4. THINKING    - Hand on chin
  5. MOTIVATION  - Confident superhero pose
  6. SAD         - Concerned facial expression
  7. SLEEPING    - Closed eyes and gentle breathing
  8. WORKOUT     - Energetic exercise movement
  9. FLYING      - Superhero flying with cape movement
 10. GREETING    - Friendly waving animation

Outputs:
  * assets/mascot/animations/animation_clips.json
  * assets/mascot/animations/clips/01_idle.svg ... 10_greeting.svg
  * Artifact showcase sheets (phase4_10_animations_sheet.png & phase4_keyframe_strips.png)

Run:  python3 assets/mascot/tools/build_animations.py
"""
import json
import re
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
RIG_SVG_PATH = ROOT / 'shaper_mascot_rig.svg'
PIVOTS_PATH = ROOT / 'rig/pivots.json'
ANIM_DIR = ROOT / 'animations'
CLIPS_DIR = ANIM_DIR / 'clips'
CLIPS_DIR.mkdir(parents=True, exist_ok=True)
ARTIFACT_DIR = Path('/Users/apple/.gemini/antigravity/brain/a11f03e9-724c-4838-9827-39c261660b96')

base_svg = RIG_SVG_PATH.read_text(encoding='utf-8')
pivots = json.loads(PIVOTS_PATH.read_text(encoding='utf-8'))

ALL_MOUTHS = [
    'mouth-smile',
    'mouth-open',
    'mouth-sad',
    'mouth-neutral',
    'mouth-smirk',
    'mouth-o',
    'mouth-sleep',
]
ALL_EYES_L = ['eye-left-open', 'eye-left-closed-happy', 'eye-left-closed-relaxed']
ALL_EYES_R = ['eye-right-open', 'eye-right-closed-happy', 'eye-right-closed-relaxed']
ALL_HANDS_L = ['hand-left-fist', 'hand-left-open', 'hand-left-point']
ALL_HANDS_R = ['hand-right-fist', 'hand-right-open', 'hand-right-point']


def rot_at(gid: str, deg: float = 0.0, tx: float = 0.0, ty: float = 0.0, sx: float = 1.0, sy: float = 1.0) -> str:
    px, py = pivots[gid]['x'], pivots[gid]['y']
    parts = []
    if tx != 0 or ty != 0:
        parts.append(f'translate({tx:g} {ty:g})')
    if deg != 0:
        parts.append(f'rotate({deg:g} {px:g} {py:g})')
    if sx != 1.0 or sy != 1.0:
        parts.append(f'translate({px:g} {py:g}) scale({sx:g} {sy:g}) translate({-px:g} {-py:g})')
    return ' '.join(parts)


# ============================================================================
# 10 ANIMATION SPECIFICATIONS (KEYFRAMES + SOLO VISIBILITY + TIMING)
# ============================================================================
ANIMATIONS = [
    {
        'id': 'IDLE',
        'index': 1,
        'file': '01_idle.svg',
        'title': '1. IDLE - Breathing, Blinking & Subtle Cape',
        'durationMs': 2400,
        'loop': True,
        'easing': 'easeInOutSine',
        'solo': {
            'mouth': 'mouth-smile',
            'eyeLeft': 'eye-left-open',
            'eyeRight': 'eye-right-open',
            'handLeft': 'hand-left-fist',
            'handRight': 'hand-right-fist',
            'lightning': False,
        },
        'blink': {'intervalMs': 3200, 'durationMs': 140, 'closedVariant': 'closed-relaxed'},
        'keyframes': {
            '0.0': {
                'body': {'ty': 0},
                'head-rig': {'deg': 0, 'ty': 0},
                'cape-left': {'deg': 0},
                'cape-right': {'deg': 0},
                'upper-arm-left': {'deg': 0},
                'upper-arm-right': {'deg': 0},
                'eye-left-iris': {'tx': 0, 'ty': 0},
                'eye-right-iris': {'tx': 0, 'ty': 0},
                'ground-shadow': {'sx': 1.0, 'sy': 1.0},
            },
            '0.5': {
                'body': {'ty': -4.5},
                'head-rig': {'deg': 1.8, 'ty': -5.0},
                'cape-left': {'deg': 3.8},
                'cape-right': {'deg': -3.8},
                'upper-arm-left': {'deg': 2.5},
                'upper-arm-right': {'deg': -2.5},
                'eye-left-iris': {'tx': 1.8, 'ty': -0.5},
                'eye-right-iris': {'tx': 1.8, 'ty': -0.5},
                'ground-shadow': {'sx': 0.95, 'sy': 0.95},
            },
            '1.0': {
                'body': {'ty': 0},
                'head-rig': {'deg': 0, 'ty': 0},
                'cape-left': {'deg': 0},
                'cape-right': {'deg': 0},
                'upper-arm-left': {'deg': 0},
                'upper-arm-right': {'deg': 0},
                'eye-left-iris': {'tx': 0, 'ty': 0},
                'eye-right-iris': {'tx': 0, 'ty': 0},
                'ground-shadow': {'sx': 1.0, 'sy': 1.0},
            },
        },
        'heroPose': {
            'body': rot_at('body', 0, 0, -4),
            'head-rig': rot_at('head-rig', 2, 0, -4.5),
            'cape-left': rot_at('cape-left', 3.8),
            'cape-right': rot_at('cape-right', -3.8),
            'upper-arm-left': rot_at('upper-arm-left', 2.5),
            'upper-arm-right': rot_at('upper-arm-right', -2.5),
            'eye-left-iris': 'translate(1.8 -0.5)',
            'eye-right-iris': 'translate(1.8 -0.5)',
        },
    },
    {
        'id': 'HAPPY',
        'index': 2,
        'file': '02_happy.svg',
        'title': '2. HAPPY - Smiling & Waving',
        'durationMs': 1100,
        'loop': True,
        'easing': 'easeInOutSine',
        'solo': {
            'mouth': 'mouth-open',
            'eyeLeft': 'eye-left-open',
            'eyeRight': 'eye-right-open',
            'handLeft': 'hand-left-fist',
            'handRight': 'hand-right-open',
            'lightning': False,
        },
        'keyframes': {
            '0.0': {
                'body': {'ty': -2},
                'head-rig': {'deg': 4, 'ty': -2},
                'brow-left': {'deg': -5, 'ty': -3},
                'brow-right': {'deg': 5, 'ty': -3},
                'upper-arm-right': {'deg': -46},
                'forearm-right': {'deg': -156},
                'hand-right': {'deg': -18},
                'cape-right': {'deg': -6},
            },
            '0.5': {
                'body': {'ty': -6},
                'head-rig': {'deg': 7, 'ty': -6},
                'brow-left': {'deg': -7, 'ty': -4},
                'brow-right': {'deg': 7, 'ty': -4},
                'upper-arm-right': {'deg': -52},
                'forearm-right': {'deg': -172},
                'hand-right': {'deg': 12},
                'cape-right': {'deg': -9},
            },
            '1.0': {
                'body': {'ty': -2},
                'head-rig': {'deg': 4, 'ty': -2},
                'brow-left': {'deg': -5, 'ty': -3},
                'brow-right': {'deg': 5, 'ty': -3},
                'upper-arm-right': {'deg': -46},
                'forearm-right': {'deg': -156},
                'hand-right': {'deg': -18},
                'cape-right': {'deg': -6},
            },
        },
        'heroPose': {
            'body': rot_at('body', 0, 0, -4),
            'head-rig': rot_at('head-rig', 6, 0, -4),
            'brow-left': rot_at('brow-left', -6, 0, -3.5),
            'brow-right': rot_at('brow-right', 6, 0, -3.5),
            'upper-arm-right': rot_at('upper-arm-right', -48),
            'forearm-right': rot_at('forearm-right', -164),
            'hand-right': rot_at('hand-right', -12),
            'cape-right': rot_at('cape-right', -7),
        },
    },
    {
        'id': 'CELEBRATE',
        'index': 3,
        'file': '03_celebrate.svg',
        'title': '3. CELEBRATE - Jumping + Electric Lightning',
        'durationMs': 950,
        'loop': True,
        'easing': 'easeOutCubic',
        'solo': {
            'mouth': 'mouth-open',
            'eyeLeft': 'eye-left-closed-happy',
            'eyeRight': 'eye-right-closed-happy',
            'handLeft': 'hand-left-fist',
            'handRight': 'hand-right-fist',
            'lightning': True,
        },
        'keyframes': {
            '0.0': {
                'body': {'ty': 6},
                'head-rig': {'deg': 0, 'ty': 6},
                'cape': {'ty': 5},
                'cape-left': {'deg': 4},
                'cape-right': {'deg': -4},
                'upper-arm-left': {'deg': 20},
                'forearm-left': {'deg': 90},
                'upper-arm-right': {'deg': -20},
                'forearm-right': {'deg': -90},
                'leg-left': {'deg': 0, 'ty': 0},
                'boot-left': {'deg': 0, 'tx': 0, 'ty': 0},
                'leg-right': {'deg': 0, 'ty': 0},
                'boot-right': {'deg': 0, 'tx': 0, 'ty': 0},
                'ground-shadow': {'sx': 1.08, 'sy': 1.0},
            },
            '0.5': {
                'body': {'ty': -24},
                'head-rig': {'deg': 0, 'ty': -24},
                'cape': {'ty': -22},
                'cape-left': {'deg': 15},
                'cape-right': {'deg': -15},
                'upper-arm-left': {'deg': 68},
                'forearm-left': {'deg': 145},
                'upper-arm-right': {'deg': -68},
                'forearm-right': {'deg': -145},
                'leg-left': {'deg': 6, 'ty': -20},
                'boot-left': {'deg': 4, 'tx': -10, 'ty': -18},
                'leg-right': {'deg': -6, 'ty': -20},
                'boot-right': {'deg': -4, 'tx': 10, 'ty': -18},
                'ground-shadow': {'sx': 0.66, 'sy': 0.78},
            },
            '1.0': {
                'body': {'ty': 6},
                'head-rig': {'deg': 0, 'ty': 6},
                'cape': {'ty': 5},
                'cape-left': {'deg': 4},
                'cape-right': {'deg': -4},
                'upper-arm-left': {'deg': 20},
                'forearm-left': {'deg': 90},
                'upper-arm-right': {'deg': -20},
                'forearm-right': {'deg': -90},
                'leg-left': {'deg': 0, 'ty': 0},
                'boot-left': {'deg': 0, 'tx': 0, 'ty': 0},
                'leg-right': {'deg': 0, 'ty': 0},
                'boot-right': {'deg': 0, 'tx': 0, 'ty': 0},
                'ground-shadow': {'sx': 1.08, 'sy': 1.0},
            },
        },
        'heroPose': {
            'body': rot_at('body', 0, 0, -24),
            'head-rig': rot_at('head-rig', 0, 0, -24),
            'cape': rot_at('cape', 0, 0, -22),
            'cape-left': rot_at('cape-left', 15),
            'cape-right': rot_at('cape-right', -15),
            'upper-arm-left': rot_at('upper-arm-left', 68),
            'forearm-left': rot_at('forearm-left', 145),
            'upper-arm-right': rot_at('upper-arm-right', -68),
            'forearm-right': rot_at('forearm-right', -145),
            'leg-left': rot_at('leg-left', 6, 0, -20),
            'boot-left': rot_at('boot-left', 4, -10, -18),
            'leg-right': rot_at('leg-right', -6, 0, -20),
            'boot-right': rot_at('boot-right', -4, 10, -18),
            'ground-shadow': rot_at('ground-shadow', 0, 0, 0, 0.66, 0.78),
        },
    },
    {
        'id': 'THINKING',
        'index': 4,
        'file': '04_thinking.svg',
        'title': '4. THINKING - Hand on Chin & Upward Gaze',
        'durationMs': 2200,
        'loop': True,
        'easing': 'easeInOutSine',
        'solo': {
            'mouth': 'mouth-neutral',
            'eyeLeft': 'eye-left-open',
            'eyeRight': 'eye-right-open',
            'handLeft': 'hand-left-fist',
            'handRight': 'hand-right-point',
            'lightning': False,
        },
        'keyframes': {
            '0.0': {
                'head-rig': {'deg': -6, 'ty': 4},
                'brow-left': {'deg': 8, 'ty': 2},
                'brow-right': {'deg': 10, 'ty': -4},
                'eye-left-iris': {'tx': -3.5, 'ty': -3.2},
                'eye-right-iris': {'tx': -3.5, 'ty': -3.2},
                'eye-left-highlights': {'tx': -2.0, 'ty': -1.8},
                'eye-right-highlights': {'tx': -2.0, 'ty': -1.8},
                'upper-arm-right': {'deg': 20, 'tx': -18, 'ty': -22},
                'forearm-right': {'deg': 98},
                'hand-right': {'deg': -18},
            },
            '0.5': {
                'head-rig': {'deg': -8, 'ty': 2},
                'brow-left': {'deg': 10, 'ty': 2},
                'brow-right': {'deg': 12, 'ty': -5},
                'eye-left-iris': {'tx': -4.2, 'ty': -3.6},
                'eye-right-iris': {'tx': -4.2, 'ty': -3.6},
                'eye-left-highlights': {'tx': -2.4, 'ty': -2.0},
                'eye-right-highlights': {'tx': -2.4, 'ty': -2.0},
                'upper-arm-right': {'deg': 22, 'tx': -18, 'ty': -24},
                'forearm-right': {'deg': 102},
                'hand-right': {'deg': -22},
            },
            '1.0': {
                'head-rig': {'deg': -6, 'ty': 4},
                'brow-left': {'deg': 8, 'ty': 2},
                'brow-right': {'deg': 10, 'ty': -4},
                'eye-left-iris': {'tx': -3.5, 'ty': -3.2},
                'eye-right-iris': {'tx': -3.5, 'ty': -3.2},
                'eye-left-highlights': {'tx': -2.0, 'ty': -1.8},
                'eye-right-highlights': {'tx': -2.0, 'ty': -1.8},
                'upper-arm-right': {'deg': 20, 'tx': -18, 'ty': -22},
                'forearm-right': {'deg': 98},
                'hand-right': {'deg': -18},
            },
        },
        'heroPose': {
            'head-rig': rot_at('head-rig', -7, 0, 3),
            'brow-left': rot_at('brow-left', 9, 0, 2),
            'brow-right': rot_at('brow-right', 11, 0, -4.5),
            'eye-left-iris': 'translate(-3.8 -3.4)',
            'eye-right-iris': 'translate(-3.8 -3.4)',
            'eye-left-highlights': 'translate(-2.2 -1.9)',
            'eye-right-highlights': 'translate(-2.2 -1.9)',
            'upper-arm-right': rot_at('upper-arm-right', 21, -18, -23),
            'forearm-right': rot_at('forearm-right', 100),
            'hand-right': rot_at('hand-right', -20),
        },
    },
    {
        'id': 'MOTIVATION',
        'index': 5,
        'file': '05_motivation.svg',
        'title': '5. MOTIVATION - Confident Superhero Power Pose',
        'durationMs': 1600,
        'loop': True,
        'easing': 'easeInOutSine',
        'solo': {
            'mouth': 'mouth-smirk',
            'eyeLeft': 'eye-left-open',
            'eyeRight': 'eye-right-open',
            'handLeft': 'hand-left-fist',
            'handRight': 'hand-right-fist',
            'lightning': True,
        },
        'keyframes': {
            '0.0': {
                'body': {'ty': -3},
                'head-rig': {'deg': -4, 'ty': -3},
                'brow-left': {'deg': 5, 'ty': -2},
                'brow-right': {'deg': -6, 'ty': -3},
                'upper-arm-right': {'deg': -68},
                'forearm-right': {'deg': -146},
                'cape-left': {'deg': 11},
                'cape-right': {'deg': -13},
            },
            '0.5': {
                'body': {'ty': -7},
                'head-rig': {'deg': -6, 'ty': -7},
                'brow-left': {'deg': 6, 'ty': -3},
                'brow-right': {'deg': -8, 'ty': -4},
                'upper-arm-right': {'deg': -74},
                'forearm-right': {'deg': -152},
                'cape-left': {'deg': 15},
                'cape-right': {'deg': -17},
            },
            '1.0': {
                'body': {'ty': -3},
                'head-rig': {'deg': -4, 'ty': -3},
                'brow-left': {'deg': 5, 'ty': -2},
                'brow-right': {'deg': -6, 'ty': -3},
                'upper-arm-right': {'deg': -68},
                'forearm-right': {'deg': -146},
                'cape-left': {'deg': 11},
                'cape-right': {'deg': -13},
            },
        },
        'heroPose': {
            'body': rot_at('body', 0, 0, -5),
            'head-rig': rot_at('head-rig', -5, 0, -5),
            'brow-left': rot_at('brow-left', 6, 0, -2.5),
            'brow-right': rot_at('brow-right', -7, 0, -3.5),
            'upper-arm-right': rot_at('upper-arm-right', -70),
            'forearm-right': rot_at('forearm-right', -148),
            'cape-left': rot_at('cape-left', 13),
            'cape-right': rot_at('cape-right', -15),
        },
    },
    {
        'id': 'SAD',
        'index': 6,
        'file': '06_sad.svg',
        'title': '6. SAD - Concerned Facial Expression',
        'durationMs': 2600,
        'loop': True,
        'easing': 'easeInOutSine',
        'solo': {
            'mouth': 'mouth-sad',
            'eyeLeft': 'eye-left-open',
            'eyeRight': 'eye-right-open',
            'handLeft': 'hand-left-fist',
            'handRight': 'hand-right-open',
            'lightning': False,
        },
        'keyframes': {
            '0.0': {
                'body': {'ty': 3},
                'head-rig': {'deg': 8, 'ty': 4},
                'brow-left': {'deg': -14, 'ty': -2},
                'brow-right': {'deg': 14, 'ty': -2},
                'eye-left-iris': {'tx': 0, 'ty': 2.5},
                'eye-right-iris': {'tx': 0, 'ty': 2.5},
                'upper-arm-left': {'deg': -8},
                'upper-arm-right': {'deg': 8},
                'cape-left': {'deg': -3},
                'cape-right': {'deg': 3},
            },
            '0.5': {
                'body': {'ty': 6},
                'head-rig': {'deg': 11, 'ty': 7},
                'brow-left': {'deg': -16, 'ty': -1},
                'brow-right': {'deg': 16, 'ty': -1},
                'eye-left-iris': {'tx': 0, 'ty': 3.2},
                'eye-right-iris': {'tx': 0, 'ty': 3.2},
                'upper-arm-left': {'deg': -11},
                'upper-arm-right': {'deg': 11},
                'cape-left': {'deg': -5},
                'cape-right': {'deg': 5},
            },
            '1.0': {
                'body': {'ty': 3},
                'head-rig': {'deg': 8, 'ty': 4},
                'brow-left': {'deg': -14, 'ty': -2},
                'brow-right': {'deg': 14, 'ty': -2},
                'eye-left-iris': {'tx': 0, 'ty': 2.5},
                'eye-right-iris': {'tx': 0, 'ty': 2.5},
                'upper-arm-left': {'deg': -8},
                'upper-arm-right': {'deg': 8},
                'cape-left': {'deg': -3},
                'cape-right': {'deg': 3},
            },
        },
        'heroPose': {
            'body': rot_at('body', 0, 0, 5),
            'head-rig': rot_at('head-rig', 9.5, 0, 6),
            'brow-left': rot_at('brow-left', -15, 0, -2),
            'brow-right': rot_at('brow-right', 15, 0, -2),
            'eye-left-iris': 'translate(0 2.8)',
            'eye-right-iris': 'translate(0 2.8)',
            'upper-arm-left': rot_at('upper-arm-left', -10),
            'upper-arm-right': rot_at('upper-arm-right', 10),
            'cape-left': rot_at('cape-left', -4),
            'cape-right': rot_at('cape-right', 4),
        },
    },
    {
        'id': 'SLEEPING',
        'index': 7,
        'file': '07_sleeping.svg',
        'title': '7. SLEEPING - Closed Eyes & Gentle Breathing',
        'durationMs': 3200,
        'loop': True,
        'easing': 'easeInOutSine',
        'solo': {
            'mouth': 'mouth-sleep',
            'eyeLeft': 'eye-left-closed-relaxed',
            'eyeRight': 'eye-right-closed-relaxed',
            'handLeft': 'hand-left-fist',
            'handRight': 'hand-right-fist',
            'lightning': False,
        },
        'keyframes': {
            '0.0': {
                'body': {'ty': 2},
                'head-rig': {'deg': 9, 'ty': 4},
                'brow-left': {'deg': -5, 'ty': 2},
                'brow-right': {'deg': 5, 'ty': 2},
                'upper-arm-left': {'deg': -8},
                'upper-arm-right': {'deg': 8},
                'cape-left': {'deg': -2},
                'cape-right': {'deg': 2},
            },
            '0.5': {
                'body': {'ty': -2},
                'head-rig': {'deg': 12, 'ty': 1},
                'brow-left': {'deg': -5, 'ty': 1},
                'brow-right': {'deg': 5, 'ty': 1},
                'upper-arm-left': {'deg': -5},
                'upper-arm-right': {'deg': 5},
                'cape-left': {'deg': 2},
                'cape-right': {'deg': -2},
            },
            '1.0': {
                'body': {'ty': 2},
                'head-rig': {'deg': 9, 'ty': 4},
                'brow-left': {'deg': -5, 'ty': 2},
                'brow-right': {'deg': 5, 'ty': 2},
                'upper-arm-left': {'deg': -8},
                'upper-arm-right': {'deg': 8},
                'cape-left': {'deg': -2},
                'cape-right': {'deg': 2},
            },
        },
        'heroPose': {
            'body': rot_at('body', 0, 0, 2),
            'head-rig': rot_at('head-rig', 11, 0, 4),
            'brow-left': rot_at('brow-left', -5, 0, 2),
            'brow-right': rot_at('brow-right', 5, 0, 2),
            'upper-arm-left': rot_at('upper-arm-left', -7),
            'upper-arm-right': rot_at('upper-arm-right', 7),
            'cape-left': rot_at('cape-left', -2),
            'cape-right': rot_at('cape-right', 2),
        },
    },
    {
        'id': 'WORKOUT',
        'index': 8,
        'file': '08_workout.svg',
        'title': '8. WORKOUT - Energetic Exercise Movement',
        'durationMs': 860,
        'loop': True,
        'easing': 'easeInOutQuad',
        'solo': {
            'mouth': 'mouth-smirk',
            'eyeLeft': 'eye-left-open',
            'eyeRight': 'eye-right-open',
            'handLeft': 'hand-left-fist',
            'handRight': 'hand-right-fist',
            'lightning': False,
        },
        'keyframes': {
            '0.0': {
                'body': {'ty': -2},
                'head-rig': {'deg': 0, 'ty': -2},
                'cape': {'ty': -2},
                'cape-left': {'deg': 3},
                'cape-right': {'deg': -3},
                'leg-left': {'deg': 0, 'tx': 0, 'ty': 0},
                'leg-right': {'deg': 0, 'tx': 0, 'ty': 0},
                'boot-left': {'deg': 0, 'tx': 0, 'ty': 0},
                'boot-right': {'deg': 0, 'tx': 0, 'ty': 0},
                'upper-arm-left': {'deg': 12},
                'forearm-left': {'deg': 60},
                'upper-arm-right': {'deg': -12},
                'forearm-right': {'deg': -60},
                'ground-shadow': {'sx': 0.98, 'sy': 1.0},
            },
            '0.5': {
                'body': {'ty': 16},
                'head-rig': {'deg': -2, 'ty': 16},
                'cape': {'ty': 14},
                'cape-left': {'deg': 9},
                'cape-right': {'deg': -9},
                'leg-left': {'deg': 7, 'tx': -4, 'ty': 14},
                'leg-right': {'deg': -7, 'tx': 4, 'ty': 14},
                'boot-left': {'deg': -4, 'tx': -14, 'ty': 4},
                'boot-right': {'deg': 4, 'tx': 14, 'ty': 4},
                'upper-arm-left': {'deg': 36},
                'forearm-left': {'deg': 168},
                'upper-arm-right': {'deg': -36},
                'forearm-right': {'deg': -168},
                'ground-shadow': {'sx': 1.12, 'sy': 1.05},
            },
            '1.0': {
                'body': {'ty': -2},
                'head-rig': {'deg': 0, 'ty': -2},
                'cape': {'ty': -2},
                'cape-left': {'deg': 3},
                'cape-right': {'deg': -3},
                'leg-left': {'deg': 0, 'tx': 0, 'ty': 0},
                'leg-right': {'deg': 0, 'tx': 0, 'ty': 0},
                'boot-left': {'deg': 0, 'tx': 0, 'ty': 0},
                'boot-right': {'deg': 0, 'tx': 0, 'ty': 0},
                'upper-arm-left': {'deg': 12},
                'forearm-left': {'deg': 60},
                'upper-arm-right': {'deg': -12},
                'forearm-right': {'deg': -60},
                'ground-shadow': {'sx': 0.98, 'sy': 1.0},
            },
        },
        'heroPose': {
            'body': rot_at('body', 0, 0, 16),
            'head-rig': rot_at('head-rig', -2, 0, 16),
            'brow-left': rot_at('brow-left', 7, 0, 1),
            'brow-right': rot_at('brow-right', -7, 0, 1),
            'cape': rot_at('cape', 0, 0, 14),
            'cape-left': rot_at('cape-left', 9),
            'cape-right': rot_at('cape-right', -9),
            'leg-left': rot_at('leg-left', 7, -4, 14),
            'leg-right': rot_at('leg-right', -7, 4, 14),
            'boot-left': rot_at('boot-left', -4, -14, 4),
            'boot-right': rot_at('boot-right', 4, 14, 4),
            'upper-arm-left': rot_at('upper-arm-left', 36),
            'forearm-left': rot_at('forearm-left', 168),
            'upper-arm-right': rot_at('upper-arm-right', -36),
            'forearm-right': rot_at('forearm-right', -168),
            'ground-shadow': rot_at('ground-shadow', 0, 0, 0, 1.12, 1.05),
        },
    },
    {
        'id': 'FLYING',
        'index': 9,
        'file': '09_flying.svg',
        'title': '9. FLYING - Superhero Flight with Billowing Cape',
        'durationMs': 1400,
        'loop': True,
        'easing': 'easeInOutSine',
        'solo': {
            'mouth': 'mouth-smirk',
            'eyeLeft': 'eye-left-open',
            'eyeRight': 'eye-right-open',
            'handLeft': 'hand-left-fist',
            'handRight': 'hand-right-point',
            'lightning': False,
        },
        'keyframes': {
            '0.0': {
                'shaper-mascot': {'deg': 9, 'ty': -16},
                'head-rig': {'deg': -8},
                'upper-arm-right': {'deg': -62},
                'forearm-right': {'deg': -146},
                'hand-right': {'deg': 14},
                'cape-left': {'deg': 14},
                'cape-right': {'deg': -11},
                'leg-left': {'deg': 6},
                'boot-left': {'deg': 8, 'tx': -12},
                'leg-right': {'deg': 10},
                'boot-right': {'deg': 12, 'tx': -18},
                'ground-shadow': {'sx': 0.58, 'sy': 0.72},
            },
            '0.5': {
                'shaper-mascot': {'deg': 11, 'ty': -26},
                'head-rig': {'deg': -10},
                'upper-arm-right': {'deg': -66},
                'forearm-right': {'deg': -150},
                'hand-right': {'deg': 16},
                'cape-left': {'deg': 20},
                'cape-right': {'deg': -16},
                'leg-left': {'deg': 8},
                'boot-left': {'deg': 10, 'tx': -14},
                'leg-right': {'deg': 12},
                'boot-right': {'deg': 14, 'tx': -20},
                'ground-shadow': {'sx': 0.48, 'sy': 0.62},
            },
            '1.0': {
                'shaper-mascot': {'deg': 9, 'ty': -16},
                'head-rig': {'deg': -8},
                'upper-arm-right': {'deg': -62},
                'forearm-right': {'deg': -146},
                'hand-right': {'deg': 14},
                'cape-left': {'deg': 14},
                'cape-right': {'deg': -11},
                'leg-left': {'deg': 6},
                'boot-left': {'deg': 8, 'tx': -12},
                'leg-right': {'deg': 10},
                'boot-right': {'deg': 12, 'tx': -18},
                'ground-shadow': {'sx': 0.58, 'sy': 0.72},
            },
        },
        'heroPose': {
            'shaper-mascot': 'translate(0 -20) rotate(10 210 410)',
            'head-rig': rot_at('head-rig', -9),
            'upper-arm-right': rot_at('upper-arm-right', -64),
            'forearm-right': rot_at('forearm-right', -148),
            'hand-right': rot_at('hand-right', 14),
            'cape-left': rot_at('cape-left', 17),
            'cape-right': rot_at('cape-right', -14),
            'leg-left': rot_at('leg-left', 6),
            'boot-left': rot_at('boot-left', 8, -12, 0),
            'leg-right': rot_at('leg-right', 10),
            'boot-right': rot_at('boot-right', 12, -18, 0),
        },
    },
    {
        'id': 'GREETING',
        'index': 10,
        'file': '10_greeting.svg',
        'title': '10. GREETING - Friendly Waving Animation',
        'durationMs': 1050,
        'loop': True,
        'easing': 'easeInOutSine',
        'solo': {
            'mouth': 'mouth-open',
            'eyeLeft': 'eye-left-closed-happy',
            'eyeRight': 'eye-right-closed-happy',
            'handLeft': 'hand-left-open',
            'handRight': 'hand-right-fist',
            'lightning': False,
        },
        'keyframes': {
            '0.0': {
                'body': {'ty': -2},
                'head-rig': {'deg': -5, 'ty': -2},
                'brow-left': {'deg': -6, 'ty': -3.5},
                'brow-right': {'deg': 6, 'ty': -3.5},
                'upper-arm-left': {'deg': 46},
                'forearm-left': {'deg': 156},
                'hand-left': {'deg': 18},
                'cape-left': {'deg': 6},
            },
            '0.5': {
                'body': {'ty': -6},
                'head-rig': {'deg': -8, 'ty': -6},
                'brow-left': {'deg': -8, 'ty': -4.5},
                'brow-right': {'deg': 8, 'ty': -4.5},
                'upper-arm-left': {'deg': 52},
                'forearm-left': {'deg': 172},
                'hand-left': {'deg': -12},
                'cape-left': {'deg': 9},
            },
            '1.0': {
                'body': {'ty': -2},
                'head-rig': {'deg': -5, 'ty': -2},
                'brow-left': {'deg': -6, 'ty': -3.5},
                'brow-right': {'deg': 6, 'ty': -3.5},
                'upper-arm-left': {'deg': 46},
                'forearm-left': {'deg': 156},
                'hand-left': {'deg': 18},
                'cape-left': {'deg': 6},
            },
        },
        'heroPose': {
            'body': rot_at('body', 0, 0, -4),
            'head-rig': rot_at('head-rig', -6, 0, -4),
            'brow-left': rot_at('brow-left', -7, 0, -4),
            'brow-right': rot_at('brow-right', 7, 0, -4),
            'upper-arm-left': rot_at('upper-arm-left', 48),
            'forearm-left': rot_at('forearm-left', 164),
            'hand-left': rot_at('hand-left', 12),
            'cape-left': rot_at('cape-left', 7),
        },
    },
]

# Save animation specification JSON
(ANIM_DIR / 'animation_clips.json').write_text(json.dumps(ANIMATIONS, indent=2), encoding='utf-8')


def apply_pose_to_svg(svg_str: str, solo: dict, group_transforms: dict[str, str]) -> str:
    hide = (
        [m for m in ALL_MOUTHS if m != solo['mouth']]
        + [e for e in ALL_EYES_L if e != solo['eyeLeft']]
        + [e for e in ALL_EYES_R if e != solo['eyeRight']]
        + [h for h in ALL_HANDS_L if h != solo['handLeft']]
        + [h for h in ALL_HANDS_R if h != solo['handRight']]
    )
    show = [solo['mouth'], solo['eyeLeft'], solo['eyeRight'], solo['handLeft'], solo['handRight']]
    if solo.get('lightning'):
        show.append('fx-lightning')
    else:
        hide.append('fx-lightning')

    s = svg_str
    for gid in hide:
        s = re.sub(
            rf'<g id="{gid}"( data-pivot="[^"]*")?>',
            lambda m: f'<g id="{gid}"{m.group(1) or ""} display="none">',
            s,
        )
    for gid in show:
        s = re.sub(rf'(<g id="{gid}"[^>]*?) display="none">', r'\1>', s)
    for gid, tf in group_transforms.items():
        if tf:
            s = re.sub(
                rf'<g id="{gid}"([^>]*)>',
                lambda m: f'<g id="{gid}"{m.group(1)} transform="{tf}">',
                s,
                count=1,
            )
    return s


# Write all 10 standalone animation clip SVGs and render the 10-panel showcase grid
tiles = []
for anim in ANIMATIONS:
    clip_svg = apply_pose_to_svg(base_svg, anim['solo'], anim['heroPose'])
    clip_path = CLIPS_DIR / anim['file']
    clip_path.write_text(clip_svg, encoding='utf-8')

    tmp_png = Path(f'/tmp/ref/anim_{anim["index"]:02d}.png')
    subprocess.run(
        ['python3', str(ROOT / 'tools/render_preview.py'), str(clip_path), str(tmp_png), '850'],
        check=True,
    )
    tiles.append((anim['title'], Image.open(tmp_png).convert('RGB')))

# Compose 5x2 showcase sheet of all 10 animations
cols, rows = 5, 2
tw, th = 420, 520
sheet = Image.new('RGB', (cols * tw, rows * th), 'white')
draw = ImageDraw.Draw(sheet)
for i, (title, im) in enumerate(tiles):
    c = im.crop((60, 15, 790, 835)).resize((tw - 16, th - 40), Image.Resampling.LANCZOS)
    x = (i % cols) * tw
    y = (i // cols) * th
    sheet.paste(c, (x + 8, y + 32))
    draw.text((x + 12, y + 8), title, fill=(15, 23, 42))

sheet.save(ARTIFACT_DIR / 'phase4_10_animations_sheet.png')


# Also render a 4-frame keyframe motion progression strip for CELEBRATE and WORKOUT
def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


strip_frames = []
for anim_id in ('CELEBRATE', 'WORKOUT'):
    anim = next(a for a in ANIMATIONS if a['id'] == anim_id)
    kf0 = anim['keyframes']['0.0']
    kf5 = anim['keyframes']['0.5']
    for step_idx, alpha in enumerate((0.0, 0.35, 0.75, 1.0)):
        tfs = {}
        all_gids = set(kf0.keys()) | set(kf5.keys())
        for gid in all_gids:
            p0 = kf0.get(gid, {})
            p1 = kf5.get(gid, {})
            deg = lerp(p0.get('deg', 0.0), p1.get('deg', 0.0), alpha)
            tx = lerp(p0.get('tx', 0.0), p1.get('tx', 0.0), alpha)
            ty = lerp(p0.get('ty', 0.0), p1.get('ty', 0.0), alpha)
            sx = lerp(p0.get('sx', 1.0), p1.get('sx', 1.0), alpha)
            sy = lerp(p0.get('sy', 1.0), p1.get('sy', 1.0), alpha)
            tfs[gid] = rot_at(gid, deg, tx, ty, sx, sy)
        f_svg = apply_pose_to_svg(base_svg, anim['solo'], tfs)
        f_svg_path = Path(f'/tmp/ref/strip_{anim_id}_{step_idx}.svg')
        f_png_path = Path(f'/tmp/ref/strip_{anim_id}_{step_idx}.png')
        f_svg_path.write_text(f_svg, encoding='utf-8')
        subprocess.run(
            ['python3', str(ROOT / 'tools/render_preview.py'), str(f_svg_path), str(f_png_path), '700'],
            check=True,
        )
        strip_frames.append((f'{anim_id} (t={int(alpha*50)}%)', Image.open(f_png_path).convert('RGB')))

scols, srows = 4, 2
stw, sth = 400, 480
strip_sheet = Image.new('RGB', (scols * stw, srows * sth), 'white')
sdraw = ImageDraw.Draw(strip_sheet)
for i, (label, im) in enumerate(strip_frames):
    c = im.crop((50, 10, 650, 690)).resize((stw - 16, sth - 38), Image.Resampling.LANCZOS)
    x = (i % scols) * stw
    y = (i // scols) * sth
    strip_sheet.paste(c, (x + 8, y + 30))
    sdraw.text((x + 14, y + 8), label, fill=(15, 23, 42))

strip_sheet.save(ARTIFACT_DIR / 'phase4_keyframe_strips.png')
print('Phase 4 complete: 10 animation clips exported and showcase sheets rendered.')
