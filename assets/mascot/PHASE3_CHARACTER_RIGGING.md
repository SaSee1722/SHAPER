# PHASE 3 – Character Rigging Specification (SHAPER "Apex")

## 1. Deliverables
| File | Purpose |
| :--- | :--- |
| [assets/mascot/rig/skeleton_bones.json](file:///Users/apple/Downloads/SHAPER/assets/mascot/rig/skeleton_bones.json) | 36-bone 2D skeletal hierarchy with exact `(x, y)` head/tail coordinates, rest length, rest angle, rotation limits, and bound vector groups. |
| [assets/mascot/rig/constraints.json](file:///Users/apple/Downloads/SHAPER/assets/mascot/rig/constraints.json) | 4 Two-Bone IK chains, 4 Translation/Scale parallax constraints, 2 spring follow-through constraints, and 5 Rive Solo switch groups. |
| [assets/mascot/rig/shaper_skeleton_overlay.svg](file:///Users/apple/Downloads/SHAPER/assets/mascot/rig/shaper_skeleton_overlay.svg) | Visual skeletal bone & IK controller overlay mapped directly onto the 420×740 rig canvas. |
| [assets/mascot/tools/build_skeleton_rig.py](file:///Users/apple/Downloads/SHAPER/assets/mascot/tools/build_skeleton_rig.py) | Generator and 6-pose skeletal articulation validator. |

## 2. Skeletal Bone Hierarchy (36 Bones)
- **Root & Spine Chain:** `b_root (210,720)` → `b_hips (210,412)` → `b_spine (210,410)` → `b_chest (210,330)` → `b_neck (210,250)` → `b_head (210,230)`
- **Facial & Hair Follow-Through Rig (Parented to `b_head`):**
  - `b_eye_ctrl (210,160)` → `b_eye_L (171,160)` & `b_eye_R (249,160)`
  - `b_brow_L (169,136)` & `b_brow_R (251,136)`
  - `b_jaw_mouth (211,198)`
  - `b_ear_L (138,168)` & `b_ear_R (282,168)`
  - `b_hair_crown (210,90)` → `b_hair_lock (192,86)`
- **Left & Right Arm Chains (Parented to `b_chest`):**
  - Left: `b_clavicle_L (175,258)` → `b_upper_arm_L (114,274)` → `b_forearm_L (62,355)` → `b_hand_L (122,398)`
  - Right: `b_clavicle_R (245,258)` → `b_upper_arm_R (306,274)` → `b_forearm_R (358,355)` → `b_hand_R (298,398)`
- **Left & Right Leg Chains (Parented to `b_hips`):**
  - Left: `b_thigh_L (168,418)` → `b_shin_L (138,540)` → `b_foot_L (132,668)`
  - Right: `b_thigh_R (252,418)` → `b_shin_R (282,540)` → `b_foot_R (288,668)`
- **Dual Cape Wave Chains (Parented to `b_chest`):**
  - `b_cape_root (210,254)` → `b_cape_L1 (145,258)` → `b_cape_L2 (98,435)` and `b_cape_R1 (275,258)` → `b_cape_R2 (322,435)`

## 3. Constraints & Rive Solo Controllers
1. **Two-Bone IK Constraints (`ik_arm_left`, `ik_arm_right`, `ik_leg_left`, `ik_leg_right`):**
   - Keep feet planted during idle breathing and workout squats, and drive smooth elbow bending during waving, thinking (hand on chin), workout curls, celebration fist pumps, and flying.
2. **2.5D Gaze & Facial Parallax Constraints (`tc_eye_gaze_tracking`, `tc_eye_highlight_parallax`, `tc_face_25d_parallax`):**
   - `ctrl_look_target` shifts `eye-left-iris` and `eye-right-iris` at `35%` strength (clamped to `±5.5px X, ±4.0px Y`) while `eye-*-highlights` follow at `22%` strength for realistic specular depth.
3. **Spring Follow-Through Constraints (`ft_cape_billow`, `ft_hair_inertia`):**
   - Secondary wave lag (`38°` phase lag on cape chains, `24°` phase lag on hair crown & forehead S-lock).
4. **Rive Solo Switch Groups (`solo_mouth`, `solo_eye_left`, `solo_eye_right`, `solo_hand_left`, `solo_hand_right`):**
   - Instant or blended viseme/expression/gesture switching across all 7 mouths, 3 eye states, and 3 hand poses.
