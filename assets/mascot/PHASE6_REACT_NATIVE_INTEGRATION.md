# PHASE 6 – React Native Integration Specification (`ShaperMascot`)

## 1. Deliverables
| File | Purpose |
| :--- | :--- |
| [src/components/ShaperMascot.tsx](file:///Users/apple/Downloads/SHAPER/src/components/ShaperMascot.tsx) | Primary reusable React Native component (`React.memo` + `React.forwardRef`) implementing the `SHAPER_MASCOT_STATE_MACHINE` contract, native Rive runtime bridge, and 60fps vector skeletal renderer for all 10 superhero animations. |
| [components/ShaperMascot.tsx](file:///Users/apple/Downloads/SHAPER/components/ShaperMascot.tsx) | Root-level barrel re-export so both `components/ShaperMascot` and `@/components/ShaperMascot` resolve cleanly. |
| [src/components/mascot/ShaperSuperheroParts.tsx](file:///Users/apple/Downloads/SHAPER/src/components/mascot/ShaperSuperheroParts.tsx) | Memoized React Native SVG part layers generated 1:1 from the Phase 1/2 Stitch superhero vector geometry (`viewBox="-60 0 540 740"`). |

## 2. Component Props & Imperative API (`ShaperMascotProps` & `ShaperMascotRef`)
```tsx
import { ShaperMascot, type ShaperMascotRef } from '@/components/ShaperMascot';

// 1. Declarative Rive State Machine Props
<ShaperMascot
  width={120}
  height={150}
  isSleeping={false}
  isThinking={false}
  isSad={false}
  isHappy={true}
  celebrate={triggerCelebrate}
  wave={triggerWave}
  motivate={triggerMotivate}
  workout={triggerWorkout}
/>

// 2. Imperative Ref API
const mascotRef = useRef<ShaperMascotRef>(null);
mascotRef.current?.fireCelebrate();
mascotRef.current?.fireWave();
mascotRef.current?.fireMotivate();
mascotRef.current?.fireWorkout();
```

## 3. Existing Screens Using `ShaperMascot` (Unmodified Screen Architecture)
- [src/app/_layout.tsx](file:///Users/apple/Downloads/SHAPER/src/app/_layout.tsx) — Splash screen companion (`size={74} mood="happy"`)
- [src/screens/Welcome/WelcomeScreen.tsx](file:///Users/apple/Downloads/SHAPER/src/screens/Welcome/WelcomeScreen.tsx) — Get Started header companion (`size={38} mood="happy"`)
- [src/screens/Today/TodayScreen.tsx](file:///Users/apple/Downloads/SHAPER/src/screens/Today/TodayScreen.tsx) — Guided AI lifestyle setup card & empty-state companion (`size={50}` / `size={52}`)
- [src/screens/Arise/AriseScreen.tsx](file:///Users/apple/Downloads/SHAPER/src/screens/Arise/AriseScreen.tsx) — Arise companion banner wired to `isSleeping`, `isHappy`, `celebrate`, and `workout` state-machine inputs
