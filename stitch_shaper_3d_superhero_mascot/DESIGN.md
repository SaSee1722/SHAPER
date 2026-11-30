---
name: Cybernetic Kinetic
colors:
  surface: '#0f131c'
  surface-dim: '#0f131c'
  surface-bright: '#353943'
  surface-container-lowest: '#0a0e17'
  surface-container-low: '#181b25'
  surface-container: '#1c1f29'
  surface-container-high: '#262a34'
  surface-container-highest: '#31353f'
  on-surface: '#dfe2ef'
  on-surface-variant: '#b9cacb'
  inverse-surface: '#dfe2ef'
  inverse-on-surface: '#2c303a'
  outline: '#849495'
  outline-variant: '#3a494b'
  surface-tint: '#00dce6'
  primary: '#e0fdff'
  on-primary: '#00373a'
  primary-container: '#00f2fe'
  on-primary-container: '#006a70'
  inverse-primary: '#00696f'
  secondary: '#afc6ff'
  on-secondary: '#002d6d'
  secondary-container: '#548dff'
  on-secondary-container: '#002760'
  tertiary: '#e2ffe9'
  on-tertiary: '#003920'
  tertiary-container: '#00faa0'
  on-tertiary-container: '#006e44'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#6ff6ff'
  primary-fixed-dim: '#00dce6'
  on-primary-fixed: '#002022'
  on-primary-fixed-variant: '#004f53'
  secondary-fixed: '#d9e2ff'
  secondary-fixed-dim: '#afc6ff'
  on-secondary-fixed: '#001944'
  on-secondary-fixed-variant: '#00429a'
  tertiary-fixed: '#52ffac'
  tertiary-fixed-dim: '#00e290'
  on-tertiary-fixed: '#002111'
  on-tertiary-fixed-variant: '#005231'
  background: '#0f131c'
  on-background: '#dfe2ef'
  surface-variant: '#31353f'
typography:
  display-hero:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '800'
    lineHeight: 56px
  display-hero-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 10px
    fontWeight: '600'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-desktop: 1.5rem
  margin: 1rem
  margin-desktop: 2.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system establishes an ultra-focused, high-performance personal coaching environment. It marries dark cybernetic precision with the motivating, dynamic energy of an elite training partner and digital avatar. The aesthetic speaks to high-agency individuals aiming to master their daily routines, cognitive performance, fitness, and willpower.

The design movement combines **Cyberpunk Minimalism** and **Tactile Glassmorphism**:
- Deep obsidian canvas depths (#090D16, #0D111A) evoke zero-distraction focus, akin to a cutting-edge HUD or biomechanical command console.
- Bioluminescent energy channels—powered by electric cyan, neon mint, and hyper-blue highlights—provide immediate visual rewards for discipline and progression.
- Subtle inner specular borders and micro-glows give dark surfaces tangible dimensionality without skeuomorphic clutter.
- The companion avatar integrates seamlessly through framed dynamic status cards that morph their ambient aura depending on the user's focus state, streak health, or recovery status.

## Colors

The palette is engineered exclusively for high-contrast dark environments to reduce cognitive strain during early morning check-ins and late-night reflection sessions.

### Core Swatches
- **Primary (`#00F2FE` - Cyber Cyan):** Represents active AI intelligence, real-time energy flow, primary focus metrics, and principal interactive states.
- **Secondary (`#0072FF` - Kinetic Electric Blue):** Drives primary CTA gradients (fading from `#00F2FE` down to `#0072FF`), streak milestones, and depth shading on interactive surfaces.
- **Tertiary (`#00FFA3` - Neon Mint):** Reserved exclusively for positive reinforcement, health benchmarks, completed daily targets, and discipline streaks.
- **Neutral Base (`#090D16` - Void Obsidian):** The deepest root canvas background. Card tiers scale gently upward into `#0D111A` (Layer 1) and `#141B2D` (Layer 2 Elevated).

### Functional Accents
- **Warning / Alert (`#FF4B72` - Crimson Plasma):** Broken streaks, missed habit targets, and rest notifications.
- **Border Ambient Glow (`rgba(0, 242, 254, 0.18)`):** Micro-stroke accent on focused or active hero panels.

## Typography

The type system blends the energetic geometry of **Plus Jakarta Sans** with the unyielding legibility and dense data clarity of **Inter**.

- **Display & Headlines (Plus Jakarta Sans):** Geometric curves and sharp transitions command authority in achievement numbers, motivational prompts, and companion dialogue headers.
- **Body & Data Readings (Inter):** Highly structured vertical metrics and open apertures keep workout logs, habit descriptions, and AI feedback effortless to read at small sizes in low ambient light.
- **Labels & Micro-data (Plus Jakarta Sans):** Displayed in small-caps or bold weights with slight tracking expansion (`+0.04em`) to mirror aerospace HUD telemetry.

## Layout & Spacing

The layout operates on a flexible 4-column structure for mobile handheld views, expanding to 8 columns on tablet and 12 columns on desktop dash arrangements.

- **Mobile Viewport (360px - 767px):** Strict 16px (`1rem`) outer margin. Touch targets maintain a minimum vertical clearance of 48px with 8px (`space-sm`) gaps between dense items. Hero companion cards anchor either the upper third of the layout or collapse into sticky dynamic floating headers.
- **Tablet & Desktop (768px+):** Outer margins step up to `2.5rem`. Complex daily views split into split panels: left panel dedicated to the AI Companion and focus gauge; right panel houses task timelines, habit matrix, and biometrics.
- **Spatial Rhythm:** Content grouping relies on explicit tiering: internal card item gaps use `space-sm` (8px), card module padding uses `space-md` (16px) or `space-lg` (24px), and cross-category sections separate by `space-xl` (40px).

## Elevation & Depth

Visual hierarchy does not rely on muddy drop shadows; instead, it uses a high-tech layered luminosity model with three distinct depth tiers:

1. **Surface 0 (Canvas Void):** `#090D16`. Background infinite layer, completely flat.
2. **Surface 1 (Base Module / Grid Cards):** `#0D111A` with a crisp 1px perimeter border tinted `rgba(255, 255, 255, 0.06)`. On hover or active task execution, the top edge receives a linear gradient highlight fading from `rgba(0, 242, 254, 0.4)` to transparent.
3. **Surface 2 (Floating Action & Companion Overlays):** `#141B2D` rendered at 85% opacity with an intense backdrop blur (`backdrop-filter: blur(16px)`). Border glows utilize soft exterior atmospheric dispersion: `box-shadow: 0 0 24px -4px rgba(0, 242, 254, 0.15)`.
4. **Energy Aura (Avatars & Active Streaks):** The AI companion hero card features a radial under-glow located directly behind the character illustration (`radial-gradient(circle, rgba(0, 242, 254, 0.22) 0%, rgba(13, 17, 26, 0) 70%)`), instantly anchoring the eye to the companion's status.

## Shapes

The interface balances cybernetic structure with approachable ergonomics:

- **Corner Radius Scale:** Standard interactive surfaces, cards, and input panels apply roundedness level `2` (`0.5rem` / 8px inner, `1rem` / 16px outer envelopes).
- **Pill Geometry (`rounded-full`):** Reserved for badges, AI dialogue status pills, and floating action prompts to visually segregate immediate status states from structural content containers.
- **Cyber Edge Trims:** Key modular headers utilize subtle angled corner clipping (2px to 4px bevel chamfer on avatar frames) to underscore high-tech biomechanical aesthetic roots.

## Components

### Buttons
- **Primary Action (Energy Surge):** Gradient background from `#00F2FE` to `#0072FF`. Dark void text (`#090D16`), weight `700`. Subtle glow shadow: `0 4px 16px rgba(0, 242, 254, 0.35)`. Scale transforms to `0.98` on press with intensified brightness.
- **Secondary (HUD Wireframe):** Transparent obsidian surface with 1px border `rgba(0, 242, 254, 0.4)`, text `#00F2FE`. Background fills to `rgba(0, 242, 254, 0.08)` on pointer hover.
- **Ghost / Tertiary:** Borderless, neutral muted slate text (`#8E9AB0`), transitioning to glowing white (`#FFFFFF`) on interaction.

### Companion Hero Cards
- Central command card showcasing the avatar. Contains a double-ring radial glow frame behind the character art. 
- Integrated telemetry pill directly above or beneath the avatar indicating the AI's current state (e.g., "COGNITIVE REST", "HIGH FOCUS LOCK", "CHARGING ENERGY").
- Contextual speech bubble sits beside the avatar with `#141B2D` background, rounded pill contours, and sharp micro-tail pointing toward the companion.

### Chips & Pill Badges
- **Status Pills:** Height 24px, pill-shaped (`rounded-full`), padded 4px 12px.
- **Active / Success:** `#00FFA3` text with `rgba(0, 255, 163, 0.12)` fill and `rgba(0, 255, 163, 0.3)` border.
- **Metric Pill:** Displays streak count (e.g., "🔥 14 DAYS") using electric blue gradient background with crisp white typography.

### Input Fields
- Dark sunken surface (`#070A11`), inset 1px border (`rgba(255, 255, 255, 0.08)`).
- When focused, border snaps to crisp `#00F2FE` with a micro ambient glow (`box-shadow: 0 0 10px rgba(0, 242, 254, 0.2)`). Placeholder text in dim steel slate (`#525E75`).

### Checkboxes & Habit Rings
- Habits adopt circular tactile toggles: an unfilled state features a 1.5px ring of `#1E293B`.
- Completed state blooms with a radiant fill of `#00FFA3`, triggering a momentary particle or glowing cyan checkmark.