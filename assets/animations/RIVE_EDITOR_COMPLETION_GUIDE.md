# Rive Editor Completion & Export Guide (`SHAPER_MASCOT`)

> **Important Note on `.riv` Binary Export:**
> Per project rule #5 (*"Do not create fake Rive files. If direct .riv authoring or export is not supported by the available tools, do not fake or rename an SVG/PNG as a Rive file. Instead, prepare the vector assets, animation specifications, rigging instructions, and state-machine configuration for completion in Rive Editor."*), no fake `shaper_mascot.riv` file has been created. Follow the steps below in **Rive Editor** (`https://rive.app`) to compile and export the binary `assets/animations/shaper_mascot.riv`.

---

## Step 1 – Create Project & Artboard
1. Open **Rive Editor** and create a new project named **`SHAPER_MASCOT`**.
2. Set the primary Artboard name to **`SHAPER_MASCOT`** with dimensions **`420 × 740`** and a **Transparent** background fill.
3. Import [assets/mascot/shaper_mascot_rig.svg](file:///Users/apple/Downloads/SHAPER/assets/mascot/shaper_mascot_rig.svg) directly onto the `(0, 0)` origin of the `420 × 740` artboard (or import individual layers from [assets/mascot/parts/](file:///Users/apple/Downloads/SHAPER/assets/mascot/parts), which all share `viewBox="0 0 420 740"` and auto-align at `(0, 0)`).

---

## Step 2 – Bind Skeleton Bones & Solo Groups
1. Using [assets/mascot/rig/skeleton_bones.json](file:///Users/apple/Downloads/SHAPER/assets/mascot/rig/skeleton_bones.json) and the visual reference [assets/mascot/rig/shaper_skeleton_overlay.svg](file:///Users/apple/Downloads/SHAPER/assets/mascot/rig/shaper_skeleton_overlay.svg), place the 36 bones at their exact `(x, y)` head/tail coordinates.
2. Convert the following 5 container groups into **Rive Solo** nodes (per [assets/mascot/rig/constraints.json](file:///Users/apple/Downloads/SHAPER/assets/mascot/rig/constraints.json)):
   - `mouth` → active default: `mouth-smile` (variants: `mouth-open`, `mouth-sad`, `mouth-neutral`, `mouth-smirk`, `mouth-o`, `mouth-sleep`)
   - `eye-left` → active default: `eye-left-open` (variants: `eye-left-closed-happy`, `eye-left-closed-relaxed`)
   - `eye-right` → active default: `eye-right-open` (variants: `eye-right-closed-happy`, `eye-right-closed-relaxed`)
   - `hand-left` → active default: `hand-left-fist` (variants: `hand-left-open`, `hand-left-point`)
   - `hand-right` → active default: `hand-right-fist` (variants: `hand-right-open`, `hand-right-point`)
3. Attach the 4 Two-Bone IK constraints (`ik_arm_left`, `ik_arm_right`, `ik_leg_left`, `ik_leg_right`) and translation constraints (`tc_eye_gaze_tracking`, `tc_face_25d_parallax`, `tc_shadow_ground_tracking`) listed in [assets/mascot/rig/constraints.json](file:///Users/apple/Downloads/SHAPER/assets/mascot/rig/constraints.json).

---

## Step 3 – Author the 10 Animation Timelines
Switch to **Animate Mode** in Rive Editor and create the 10 timelines using the exact keyframe values in [assets/mascot/animations/animation_clips.json](file:///Users/apple/Downloads/SHAPER/assets/mascot/animations/animation_clips.json):
1. `IDLE` (`2400 ms`, Loop, Cubic/Sine easing)
2. `HAPPY` (`1100 ms`, Loop, Sine easing)
3. `CELEBRATE` (`950 ms`, Loop / One-Shot on trigger, Cubic easing, `fx-lightning` visible)
4. `THINKING` (`2200 ms`, Loop, Sine easing)
5. `MOTIVATION` (`1600 ms`, Loop / One-Shot on trigger, Sine easing, `fx-lightning` visible)
6. `SAD` (`2600 ms`, Loop, Sine easing)
7. `SLEEPING` (`3200 ms`, Loop, Sine easing)
8. `WORKOUT` (`860 ms`, Loop / One-Shot on trigger, Quad easing)
9. `FLYING` (`1400 ms`, Loop, Sine easing)
10. `GREETING` (`1050 ms`, Loop / One-Shot on trigger, Sine easing)

---

## Step 4 – Configure `SHAPER_MASCOT_STATE_MACHINE`
1. Create a State Machine named **`SHAPER_MASCOT_STATE_MACHINE`**.
2. Add the 8 inputs defined in [assets/animations/shaper_mascot_rive_project.json](file:///Users/apple/Downloads/SHAPER/assets/animations/shaper_mascot_rive_project.json):
   - **Triggers:** `celebrate`, `wave`, `motivate`, `workout`
   - **Booleans:** `isSleeping` (default `false`), `isThinking` (default `false`), `isSad` (default `false`), `isHappy` (default `false`)
3. Wire `Entry → IDLE` as the default state.
4. Wire the transitions and blend durations (`160 ms – 320 ms`) specified in [assets/animations/shaper_mascot_rive_project.json](file:///Users/apple/Downloads/SHAPER/assets/animations/shaper_mascot_rive_project.json).

---

## Step 5 – Export Binary `.riv` File
1. In Rive Editor, click **Export → For Runtime (Rive `.riv`)**.
2. Save the exported binary to:
   ```
   assets/animations/shaper_mascot.riv
   ```
