# PHASE 4 – Animation Development Specification (SHAPER "Apex")

## 1. Deliverables
| File | Purpose |
| :--- | :--- |
| [assets/mascot/animations/animation_clips.json](file:///Users/apple/Downloads/SHAPER/assets/mascot/animations/animation_clips.json) | Complete keyframe timelines, durations, easing curves, solo viseme/hand switches, and blink parameters for all 10 animations. |
| [assets/mascot/animations/clips/](file:///Users/apple/Downloads/SHAPER/assets/mascot/animations/clips) | 10 standalone vector pose SVGs (`01_idle.svg` through `10_greeting.svg`) generated from the single unified character rig (`shaper_mascot_rig.svg`). |
| [assets/mascot/tools/build_animations.py](file:///Users/apple/Downloads/SHAPER/assets/mascot/tools/build_animations.py) | Generator for the 10 animation clips, keyframe specifications, and showcase contact sheets. |

## 2. The 10 Character Animations
| # | Animation ID | Duration | Loop | Easing | Solo Facial & Hand Switches | Core Motion & Secondary Follow-Through |
| :- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | `IDLE` | `2400 ms` | Yes | `easeInOutSine` | `mouth-smile`, `eye-*-open` (blinks every `3.2s`), `hand-*-fist` | Chest & head breathe (`-4.5px Y`), subtle eye gaze drift (`+1.8px X`), gentle cape billow (`±3.8°`), shadow pulse (`0.95x`). |
| **2** | `HAPPY` | `1100 ms` | Yes | `easeInOutSine` | `mouth-open`, `eye-*-open`, `hand-left-fist`, `hand-right-open` | Cheerful head tilt (`+4° ↔ +7°`), arched brows (`-4px Y`), right arm lifted waving (`forearm-right: -156° ↔ -172°`, `hand-right: -18° ↔ +12°`). |
| **3** | `CELEBRATE` | `950 ms` | Yes / Trigger | `easeOutCubic` | `mouth-open`, `eye-*-closed-happy`, `hand-*-fist`, `fx-lightning` **ON** | Anticipation crouch (`+6px Y`) → launch jump (`-24px Y`), both fists raised high (`±68° / ±145°`), cape flare (`±15°`), electric cyan lightning bolts pulsing, shadow shrink (`0.66x`). |
| **4** | `THINKING` | `2200 ms` | Yes | `easeInOutSine` | `mouth-neutral`, `eye-*-open`, `hand-left-fist`, `hand-right-point` | Head tilted (`-6° ↔ -8°`), right index finger resting on chin (`upper-arm-right: +21°`, `forearm-right: +100°`), asymmetric brows, irises looking up-left (`-3.8px X, -3.4px Y`). |
| **5** | `MOTIVATION` | `1600 ms` | Yes / Trigger | `easeInOutSine` | `mouth-smirk`, `eye-*-open`, `hand-*-fist`, `fx-lightning` **ON** | Confident superhero power pose: left fist braced on hip, right fist raised high (`-70° / -148°`), proud chest lift (`-5px Y`), billowing cape (`+13° / -15°`), glowing lightning aura. |
| **6** | `SAD` | `2600 ms` | Yes | `easeInOutSine` | `mouth-sad`, `eye-*-open`, `hand-left-fist`, `hand-right-open` | Concerned head tilt (`+9.5°, +6px Y`), sympathetic upturned inner brows (`±15°`), downward eye gaze (`+2.8px Y`), drooped shoulders (`+5px Y`), inward cape drape. |
| **7** | `SLEEPING` | `3200 ms` | Yes | `easeInOutSine` | `mouth-sleep`, `eye-*-closed-relaxed`, `hand-*-fist` | Closed eyes with lashes, nodded head (`+11°, +4px Y`), slow deep breathing cycle (`+2px ↔ -2px Y`), relaxed arms (`±7°`). |
| **8** | `WORKOUT` | `860 ms` | Yes / Trigger | `easeInOutQuad` | `mouth-smirk`, `eye-*-open`, `hand-*-fist` | Rhythmic athletic squat (`body/head/cape: -2px ↔ +16px Y`, knees flexing outward `±7°`) paired with dual forearm bicep curls (`±60° ↔ ±168°`). |
| **9** | `FLYING` | `1400 ms` | Yes | `easeInOutSine` | `mouth-smirk`, `eye-*-open`, `hand-left-fist`, `hand-right-point` | Aerodynamic flight bank (`+10°` tilt, `-16px ↔ -26px Y` hover), right arm reaching skyward (`-64° / -148°`), trailing legs (`+6°..+14°`), wide billowing cape (`+17° / -14°`). |
| **10** | `GREETING` | `1050 ms` | Yes / Trigger | `easeInOutSine` | `mouth-open`, `eye-*-closed-happy`, `hand-left-open`, `hand-right-fist` | Welcoming left-hand wave (`upper-arm-left: +46° ↔ +52°`, `forearm-left: +156° ↔ +172°`, `hand-left: +18° ↔ -12°`) with happy arched eyes and head nod. |
