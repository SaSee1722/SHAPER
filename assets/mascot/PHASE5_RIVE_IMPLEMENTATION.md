# PHASE 5 – Rive Implementation Specification (`SHAPER_MASCOT`)

## 1. Deliverables
| File | Purpose |
| :--- | :--- |
| [assets/animations/shaper_mascot_rive_project.json](file:///Users/apple/Downloads/SHAPER/assets/animations/shaper_mascot_rive_project.json) | Complete machine-readable Rive project (`SHAPER_MASCOT`), artboard (`420×740`), state machine (`SHAPER_MASCOT_STATE_MACHINE`), 8 inputs (4 Triggers, 4 Booleans), and transition blend table. |
| [assets/animations/RIVE_EDITOR_COMPLETION_GUIDE.md](file:///Users/apple/Downloads/SHAPER/assets/animations/RIVE_EDITOR_COMPLETION_GUIDE.md) | Step-by-step instructions to compile and export the binary `assets/animations/shaper_mascot.riv` in Rive Editor (no fake `.riv` file created). |

## 2. State Machine Inputs (`SHAPER_MASCOT_STATE_MACHINE`)
| Input Name | Rive Type | Default | Target Animation State | Transition Blend In / Out |
| :--- | :--- | :--- | :--- | :--- |
| `celebrate` | **Trigger** | — | `CELEBRATE` (from `AnyState`, auto-returns at 100% exit time) | `160 ms` / `220 ms` |
| `wave` | **Trigger** | — | `GREETING` (from `AnyState`, auto-returns at 100% exit time) | `180 ms` / `220 ms` |
| `motivate` | **Trigger** | — | `MOTIVATION` (from `AnyState`, auto-returns at 100% exit time) | `180 ms` / `240 ms` |
| `workout` | **Trigger** | — | `WORKOUT` (from `AnyState`, auto-returns at 100% exit time) | `160 ms` / `220 ms` |
| `isSleeping` | **Boolean** | `false` | `SLEEPING` (Priority 1 boolean state) | `320 ms` / `280 ms` |
| `isThinking` | **Boolean** | `false` | `THINKING` (Priority 2 boolean state) | `220 ms` / `220 ms` |
| `isSad` | **Boolean** | `false` | `SAD` (Priority 3 boolean state) | `260 ms` / `240 ms` |
| `isHappy` | **Boolean** | `false` | `HAPPY` (Priority 4 boolean state) | `200 ms` / `220 ms` |
