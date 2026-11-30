import { isRunningInExpoGo } from 'expo';
import * as Haptics from 'expo-haptics';
import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  BootLeftSvg,
  BootRightSvg,
  BrowLeftSvg,
  BrowRightSvg,
  CapeLeftSvg,
  CapeRightSvg,
  ForearmLeftSvg,
  ForearmRightSvg,
  GroundShadowSvg,
  HandLeftSvg,
  HandRightSvg,
  HeadFaceAndHairSvg,
  LegLeftSvg,
  LegRightSvg,
  LightningFxSvg,
  TorsoCoreSvg,
  UpperArmLeftSvg,
  UpperArmRightSvg,
  type EyeVariant,
  type HandVariant,
  type MouthVariant,
} from './mascot/ShaperSuperheroParts';

export const RIVE_PROJECT_NAME = 'SHAPER_MASCOT';
export const RIVE_ARTBOARD_NAME = 'SHAPER_MASCOT';
export const RIVE_STATE_MACHINE_NAME = 'SHAPER_MASCOT_STATE_MACHINE';

export type MascotAnimationState =
  | 'IDLE'
  | 'HAPPY'
  | 'CELEBRATE'
  | 'THINKING'
  | 'MOTIVATION'
  | 'SAD'
  | 'SLEEPING'
  | 'WORKOUT'
  | 'FLYING'
  | 'GREETING';

export type MascotMood =
  | 'calm'
  | 'happy'
  | 'focus'
  | 'thinking'
  | 'sleep'
  | 'sad'
  | 'motivate'
  | 'celebrate'
  | 'flying';

export type MascotAction =
  | 'idle'
  | 'happy'
  | 'wave'
  | 'greet'
  | 'celebrate'
  | 'jump'
  | 'think'
  | 'motivate'
  | 'sad'
  | 'sleep'
  | 'workout'
  | 'fly';

export type RiveTriggerInputName = 'celebrate' | 'wave' | 'motivate' | 'workout';
export type RiveBooleanInputName = 'isSleeping' | 'isThinking' | 'isSad' | 'isHappy';

export interface ShaperMascotRef {
  fireTrigger: (trigger: RiveTriggerInputName) => void;
  fireCelebrate: () => void;
  fireWave: () => void;
  fireMotivate: () => void;
  fireWorkout: () => void;
  getCurrentState: () => MascotAnimationState;
}

export interface ShaperMascotProps {
  /** Configurable width in dp (falls back to `size` or 84). */
  width?: number;
  /** Configurable height in dp (computed from `width`/`size` aspect ratio if omitted). */
  height?: number;
  /** Backwards-compatible shorthand size prop used across existing SHAPER screens. */
  size?: number;
  /** Rive Trigger input: increment or toggle true to fire CELEBRATE jump + lightning animation. */
  celebrate?: boolean | number;
  /** Rive Trigger input: increment or toggle true to fire GREETING / wave animation. */
  wave?: boolean | number;
  /** Rive Trigger input: increment or toggle true to fire MOTIVATION power pose animation. */
  motivate?: boolean | number;
  /** Rive Trigger input: increment or toggle true to fire WORKOUT exercise animation. */
  workout?: boolean | number;
  /** Rive Boolean input (Priority 1): holds character in SLEEPING animation while true. */
  isSleeping?: boolean;
  /** Rive Boolean input (Priority 2): holds character in THINKING animation while true. */
  isThinking?: boolean;
  /** Rive Boolean input (Priority 3): holds character in SAD animation while true. */
  isSad?: boolean;
  /** Rive Boolean input (Priority 4): holds character in HAPPY animation while true. */
  isHappy?: boolean;
  /** Optional boolean input for FLYING superhero flight state. */
  isFlying?: boolean;
  /** Direct override for any of the 10 Phase 4 animations. */
  animation?: MascotAnimationState;
  /** Backwards-compatible mood prop used across existing SHAPER screens. */
  mood?: MascotMood;
  /** Backwards-compatible action prop. */
  action?: MascotAction;
  /** Optional Rive binary resource name or URL when running a custom dev build with a compiled .riv file. */
  riveResourceName?: string;
  riveUrl?: string;
  /** Allow tapping the mascot to cycle through superhero animations interactively. */
  interactive?: boolean;
  /** Callback fired whenever the active state machine state changes. */
  onStateChange?: (state: MascotAnimationState) => void;
  style?: StyleProp<ViewStyle>;
}

const INTERACTIVE_CYCLE: MascotAnimationState[] = [
  'GREETING',
  'CELEBRATE',
  'MOTIVATION',
  'WORKOUT',
  'FLYING',
  'THINKING',
];

const TRIGGER_DURATION_MS: Record<RiveTriggerInputName, number> = {
  celebrate: 1900,
  wave: 2100,
  motivate: 2400,
  workout: 1800,
};

function resolveBaseStateFromProps(props: {
  animation?: MascotAnimationState;
  isSleeping?: boolean;
  isThinking?: boolean;
  isSad?: boolean;
  isHappy?: boolean;
  isFlying?: boolean;
  action?: MascotAction;
  mood?: MascotMood;
}): MascotAnimationState {
  if (props.animation) return props.animation;

  // Phase 5 Rive Boolean Priority Order: isSleeping (1) > isThinking (2) > isSad (3) > isHappy (4)
  if (props.isSleeping) return 'SLEEPING';
  if (props.isThinking) return 'THINKING';
  if (props.isSad) return 'SAD';
  if (props.isHappy) return 'HAPPY';
  if (props.isFlying) return 'FLYING';

  if (props.action) {
    switch (props.action) {
      case 'sleep':
        return 'SLEEPING';
      case 'think':
        return 'THINKING';
      case 'sad':
        return 'SAD';
      case 'happy':
        return 'HAPPY';
      case 'wave':
      case 'greet':
        return 'GREETING';
      case 'celebrate':
      case 'jump':
        return 'CELEBRATE';
      case 'motivate':
        return 'MOTIVATION';
      case 'workout':
        return 'WORKOUT';
      case 'fly':
        return 'FLYING';
      case 'idle':
      default:
        return 'IDLE';
    }
  }

  if (props.mood) {
    switch (props.mood) {
      case 'sleep':
        return 'SLEEPING';
      case 'thinking':
        return 'THINKING';
      case 'sad':
        return 'SAD';
      case 'happy':
        return 'HAPPY';
      case 'focus':
        return 'WORKOUT';
      case 'motivate':
        return 'MOTIVATION';
      case 'celebrate':
        return 'CELEBRATE';
      case 'flying':
        return 'FLYING';
      case 'calm':
      default:
        return 'IDLE';
    }
  }

  return 'IDLE';
}

interface SoloStateConfig {
  mouth: MouthVariant;
  eye: EyeVariant;
  handLeft: HandVariant;
  handRight: HandVariant;
  lightning: boolean;
}

function getSoloConfig(state: MascotAnimationState, blinking: boolean): SoloStateConfig {
  switch (state) {
    case 'HAPPY':
      return {
        mouth: 'mouth-open',
        eye: blinking ? 'closed-happy' : 'open',
        handLeft: 'fist',
        handRight: 'open',
        lightning: false,
      };
    case 'CELEBRATE':
      return {
        mouth: 'mouth-open',
        eye: 'closed-happy',
        handLeft: 'fist',
        handRight: 'fist',
        lightning: true,
      };
    case 'THINKING':
      return {
        mouth: 'mouth-neutral',
        eye: blinking ? 'closed-relaxed' : 'open',
        handLeft: 'fist',
        handRight: 'point',
        lightning: false,
      };
    case 'MOTIVATION':
      return {
        mouth: 'mouth-smirk',
        eye: blinking ? 'closed-relaxed' : 'open',
        handLeft: 'fist',
        handRight: 'fist',
        lightning: true,
      };
    case 'SAD':
      return {
        mouth: 'mouth-sad',
        eye: blinking ? 'closed-relaxed' : 'open',
        handLeft: 'fist',
        handRight: 'open',
        lightning: false,
      };
    case 'SLEEPING':
      return {
        mouth: 'mouth-sleep',
        eye: 'closed-relaxed',
        handLeft: 'fist',
        handRight: 'fist',
        lightning: false,
      };
    case 'WORKOUT':
      return {
        mouth: 'mouth-smirk',
        eye: blinking ? 'closed-relaxed' : 'open',
        handLeft: 'fist',
        handRight: 'fist',
        lightning: false,
      };
    case 'FLYING':
      return {
        mouth: 'mouth-smirk',
        eye: blinking ? 'closed-relaxed' : 'open',
        handLeft: 'fist',
        handRight: 'point',
        lightning: false,
      };
    case 'GREETING':
      return {
        mouth: 'mouth-open',
        eye: 'closed-happy',
        handLeft: 'open',
        handRight: 'fist',
        lightning: false,
      };
    case 'IDLE':
    default:
      return {
        mouth: 'mouth-smile',
        eye: blinking ? 'closed-relaxed' : 'open',
        handLeft: 'fist',
        handRight: 'fist',
        lightning: false,
      };
  }
}

/**
 * Dynamically probes for the native Rive runtime in custom development builds
 * without crashing Expo Go.
 */
function tryGetNativeRiveComponent(): React.ComponentType<Record<string, unknown>> | null {
  if (Platform.OS === 'web' || isRunningInExpoGo()) {
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('rive-react-native');
    return mod?.default ?? null;
  } catch {
    return null;
  }
}

const ShaperMascotInner = forwardRef<ShaperMascotRef, ShaperMascotProps>(function ShaperMascotInner(
  {
    width,
    height,
    size = 64,
    celebrate,
    wave,
    motivate,
    workout,
    isSleeping = false,
    isThinking = false,
    isSad = false,
    isHappy = false,
    isFlying = false,
    animation,
    mood,
    action,
    riveResourceName,
    riveUrl,
    interactive = true,
    onStateChange,
    style,
  },
  ref
) {
  // Normalized native-driver animation drivers (0..1)
  const [cycleAnim] = useState(() => new Animated.Value(0));
  const [tapScale] = useState(() => new Animated.Value(1));

  // State machine active trigger override + auto-blink + eye gaze
  const [triggeredState, setTriggeredState] = useState<MascotAnimationState | null>(null);
  const [blinkState, setBlinkState] = useState(false);
  const [gaze, setGaze] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [tapIdx, setTapIdx] = useState(0);

  const baseState = useMemo(
    () =>
      resolveBaseStateFromProps({
        animation,
        isSleeping,
        isThinking,
        isSad,
        isHappy,
        isFlying,
        action,
        mood,
      }),
    [animation, isSleeping, isThinking, isSad, isHappy, isFlying, action, mood]
  );

  const activeState: MascotAnimationState = triggeredState ?? baseState;

  useEffect(() => {
    onStateChange?.(activeState);
  }, [activeState, onStateChange]);

  const fireTrigger = useCallback((triggerName: RiveTriggerInputName) => {
    const targetMap: Record<RiveTriggerInputName, MascotAnimationState> = {
      celebrate: 'CELEBRATE',
      wave: 'GREETING',
      motivate: 'MOTIVATION',
      workout: 'WORKOUT',
    };
    const nextState = targetMap[triggerName];
    setTriggeredState(nextState);
    const timer = setTimeout(() => {
      setTriggeredState((current) => (current === nextState ? null : current));
    }, TRIGGER_DURATION_MS[triggerName]);
    return () => clearTimeout(timer);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      fireTrigger,
      fireCelebrate: () => fireTrigger('celebrate'),
      fireWave: () => fireTrigger('wave'),
      fireMotivate: () => fireTrigger('motivate'),
      fireWorkout: () => fireTrigger('workout'),
      getCurrentState: () => activeState,
    }),
    [fireTrigger, activeState]
  );

  // React to declarative Trigger props (`celebrate`, `wave`, `motivate`, `workout`)
  useEffect(() => {
    if (celebrate) return fireTrigger('celebrate');
  }, [celebrate, fireTrigger]);

  useEffect(() => {
    if (wave) return fireTrigger('wave');
  }, [wave, fireTrigger]);

  useEffect(() => {
    if (motivate) return fireTrigger('motivate');
  }, [motivate, fireTrigger]);

  useEffect(() => {
    if (workout) return fireTrigger('workout');
  }, [workout, fireTrigger]);

  // Phase 4 Animation Loop Driver (runs 100% on native UI thread)
  useEffect(() => {
    cycleAnim.setValue(0);
    const durationMap: Record<MascotAnimationState, number> = {
      IDLE: 1200,
      HAPPY: 550,
      CELEBRATE: 475,
      THINKING: 1100,
      MOTIVATION: 800,
      SAD: 1300,
      SLEEPING: 1600,
      WORKOUT: 430,
      FLYING: 700,
      GREETING: 525,
    };
    const halfDur = durationMap[activeState] ?? 1200;
    const easingFn =
      activeState === 'CELEBRATE'
        ? Easing.out(Easing.cubic)
        : activeState === 'WORKOUT'
          ? Easing.inOut(Easing.quad)
          : Easing.inOut(Easing.sin);

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cycleAnim, {
          toValue: 1,
          duration: halfDur,
          easing: easingFn,
          useNativeDriver: true,
        }),
        Animated.timing(cycleAnim, {
          toValue: 0,
          duration: halfDur,
          easing: easingFn,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [activeState, cycleAnim]);

  // Additive Auto-Blink & 2.5D Eye Gaze Layer
  useEffect(() => {
    if (activeState === 'SLEEPING' || activeState === 'CELEBRATE' || activeState === 'GREETING') {
      return;
    }
    let blinkTimer: ReturnType<typeof setTimeout> | null = null;
    const blinkInterval = setInterval(() => {
      setBlinkState(true);
      blinkTimer = setTimeout(() => setBlinkState(false), 140);
    }, 3200);

    const gazeTrack =
      activeState === 'THINKING'
        ? [
            { x: -3.6, y: -3.2 },
            { x: -4.2, y: -3.6 },
            { x: -3.0, y: -3.2 },
          ]
        : activeState === 'SAD'
          ? [
              { x: 0, y: 2.6 },
              { x: -1.0, y: 3.0 },
              { x: 1.0, y: 2.8 },
            ]
          : [
              { x: 0, y: 0 },
              { x: 1.8, y: -0.4 },
              { x: 0, y: 0 },
              { x: -1.8, y: -0.3 },
            ];

    let step = 0;
    setGaze(gazeTrack[0]);
    const gazeInterval = setInterval(() => {
      step = (step + 1) % gazeTrack.length;
      setGaze(gazeTrack[step]);
    }, 1800);

    return () => {
      clearInterval(blinkInterval);
      clearInterval(gazeInterval);
      if (blinkTimer) clearTimeout(blinkTimer);
    };
  }, [activeState]);

  const handlePress = useCallback(() => {
    if (!interactive) return;
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    const next = INTERACTIVE_CYCLE[tapIdx % INTERACTIVE_CYCLE.length];
    setTapIdx((i) => i + 1);
    setTriggeredState(next);

    Animated.sequence([
      Animated.timing(tapScale, { toValue: 0.94, duration: 70, useNativeDriver: true }),
      Animated.spring(tapScale, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }),
    ]).start();

    setTimeout(() => {
      setTriggeredState((curr) => (curr === next ? null : curr));
    }, 2200);
  }, [interactive, tapIdx, tapScale]);

  // Dimension calculation: fit aspect-locked 540:740 stage inside configurable width x height
  const outerWidth = width ?? size;
  const outerHeight = height ?? Math.round(outerWidth * 1.24);
  const stageAspect = 540 / 740;
  let stageWidth = outerWidth;
  let stageHeight = outerWidth / stageAspect;
  if (stageHeight > outerHeight) {
    stageHeight = outerHeight;
    stageWidth = outerHeight * stageAspect;
  }
  const unit = stageHeight / 740;

  // Optional native Rive component bridge when a compiled .riv resource/url is supplied in a custom dev build
  const NativeRive = useMemo(() => tryGetNativeRiveComponent(), []);
  if (NativeRive && (riveResourceName || riveUrl)) {
    return (
      <View
        style={[
          styles.outerWrap,
          { width: outerWidth, height: outerHeight },
          style,
        ]}
      >
        <NativeRive
          resourceName={riveResourceName}
          url={riveUrl}
          artboardName={RIVE_ARTBOARD_NAME}
          stateMachineName={RIVE_STATE_MACHINE_NAME}
          autoplay
          style={{ width: outerWidth, height: outerHeight, backgroundColor: 'transparent' }}
        />
      </View>
    );
  }

  // ==========================================================================
  // PHASE 4 KINEMATICS INTERPOLATION FOR ALL 10 ANIMATIONS
  // ==========================================================================
  const interpY = (y0: number, y1: number) =>
    cycleAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [y0 * unit, y1 * unit],
    });

  const interpX = (x0: number, x1: number) =>
    cycleAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [x0 * unit, x1 * unit],
    });

  const interpDeg = (d0: number, d1: number) =>
    cycleAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [`${d0}deg`, `${d1}deg`],
    });

  const interpScale = (s0: number, s1: number) =>
    cycleAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [s0, s1],
    });

  const solo = getSoloConfig(activeState, blinkState);

  // Root whole-body flight/jump kinematics
  const rootY =
    activeState === 'FLYING'
      ? interpY(-16, -26)
      : activeState === 'CELEBRATE'
        ? interpY(4, -24)
        : 0;
  const rootRotate = activeState === 'FLYING' ? interpDeg(9, 11) : '0deg';

  // Upper body breathing / squat kinematics
  const bodyY =
    activeState === 'WORKOUT'
      ? interpY(-2, 16)
      : activeState === 'IDLE'
        ? interpY(0, -4.5)
        : activeState === 'HAPPY' || activeState === 'GREETING'
          ? interpY(-2, -6)
          : activeState === 'MOTIVATION'
            ? interpY(-3, -7)
            : activeState === 'SAD'
              ? interpY(3, 6)
              : activeState === 'SLEEPING'
                ? interpY(2, -2)
                : 0;

  // Head tilt & nod around neck pivot (50.00% 31.08%)
  const headRotate =
    activeState === 'HAPPY'
      ? interpDeg(4, 7)
      : activeState === 'GREETING'
        ? interpDeg(-5, -8)
        : activeState === 'THINKING'
          ? interpDeg(-6, -8)
          : activeState === 'MOTIVATION'
            ? interpDeg(-4, -6)
            : activeState === 'SAD'
              ? interpDeg(8, 11)
              : activeState === 'SLEEPING'
                ? interpDeg(9, 12)
                : activeState === 'FLYING'
                  ? interpDeg(-8, -10)
                  : activeState === 'WORKOUT'
                    ? interpDeg(0, -2)
                    : interpDeg(0, 1.8);

  const headY =
    activeState === 'THINKING'
      ? interpY(4, 2)
      : activeState === 'SAD'
        ? interpY(4, 7)
        : activeState === 'SLEEPING'
          ? interpY(4, 1)
          : bodyY;

  // Eyebrows
  const browLeftRotate =
    activeState === 'SAD'
      ? interpDeg(-14, -16)
      : activeState === 'HAPPY' || activeState === 'GREETING'
        ? interpDeg(-5, -8)
        : activeState === 'THINKING'
          ? interpDeg(8, 10)
          : activeState === 'MOTIVATION' || activeState === 'WORKOUT'
            ? interpDeg(5, 7)
            : '0deg';

  const browRightRotate =
    activeState === 'SAD'
      ? interpDeg(14, 16)
      : activeState === 'HAPPY' || activeState === 'GREETING'
        ? interpDeg(5, 8)
        : activeState === 'THINKING'
          ? interpDeg(10, 12)
          : activeState === 'MOTIVATION' || activeState === 'WORKOUT'
            ? interpDeg(-5, -7)
            : '0deg';

  const browRightY =
    activeState === 'THINKING'
      ? interpY(-4, -5)
      : activeState === 'HAPPY' || activeState === 'GREETING'
        ? interpY(-3, -4.5)
        : 0;

  // Left Arm (Shoulder -> Forearm -> Hand)
  const upperArmLeftRotate =
    activeState === 'CELEBRATE'
      ? interpDeg(20, 68)
      : activeState === 'GREETING'
        ? interpDeg(46, 52)
        : activeState === 'WORKOUT'
          ? interpDeg(12, 36)
          : activeState === 'SAD' || activeState === 'SLEEPING'
            ? interpDeg(-7, -10)
            : interpDeg(0, 2.5);

  const forearmLeftRotate =
    activeState === 'CELEBRATE'
      ? interpDeg(90, 145)
      : activeState === 'GREETING'
        ? interpDeg(156, 172)
        : activeState === 'WORKOUT'
          ? interpDeg(60, 168)
          : '0deg';

  const handLeftRotate =
    activeState === 'GREETING' ? interpDeg(18, -12) : '0deg';

  // Right Arm (Shoulder -> Forearm -> Hand)
  const upperArmRightRotate =
    activeState === 'HAPPY'
      ? interpDeg(-46, -52)
      : activeState === 'CELEBRATE'
        ? interpDeg(-20, -68)
        : activeState === 'THINKING'
          ? interpDeg(20, 22)
          : activeState === 'MOTIVATION'
            ? interpDeg(-68, -74)
            : activeState === 'WORKOUT'
              ? interpDeg(-12, -36)
              : activeState === 'FLYING'
                ? interpDeg(-62, -66)
                : activeState === 'SAD' || activeState === 'SLEEPING'
                  ? interpDeg(7, 10)
                  : interpDeg(0, -2.5);

  const upperArmRightX = activeState === 'THINKING' ? interpX(-18, -18) : 0;
  const upperArmRightY = activeState === 'THINKING' ? interpY(-22, -24) : 0;

  const forearmRightRotate =
    activeState === 'HAPPY'
      ? interpDeg(-156, -172)
      : activeState === 'CELEBRATE'
        ? interpDeg(-90, -145)
        : activeState === 'THINKING'
          ? interpDeg(98, 102)
          : activeState === 'MOTIVATION' || activeState === 'FLYING'
            ? interpDeg(-146, -150)
            : activeState === 'WORKOUT'
              ? interpDeg(-60, -168)
              : '0deg';

  const handRightRotate =
    activeState === 'HAPPY'
      ? interpDeg(-18, 12)
      : activeState === 'THINKING'
        ? interpDeg(-18, -22)
        : activeState === 'FLYING'
          ? interpDeg(14, 16)
          : '0deg';

  // Cape Left & Right Wave Follow-Through
  const capeLeftRotate =
    activeState === 'CELEBRATE' || activeState === 'MOTIVATION'
      ? interpDeg(10, 15)
      : activeState === 'FLYING'
        ? interpDeg(14, 20)
        : activeState === 'WORKOUT'
          ? interpDeg(3, 9)
          : activeState === 'GREETING'
            ? interpDeg(6, 9)
            : activeState === 'SAD'
              ? interpDeg(-3, -5)
              : interpDeg(0, 3.8);

  const capeRightRotate =
    activeState === 'CELEBRATE' || activeState === 'MOTIVATION'
      ? interpDeg(-10, -16)
      : activeState === 'FLYING'
        ? interpDeg(-11, -16)
        : activeState === 'WORKOUT'
          ? interpDeg(-3, -9)
          : activeState === 'HAPPY'
            ? interpDeg(-6, -9)
            : activeState === 'SAD'
              ? interpDeg(3, 5)
              : interpDeg(0, -3.8);

  // Legs & Boots
  const legLeftRotate =
    activeState === 'WORKOUT'
      ? interpDeg(0, 7)
      : activeState === 'FLYING'
        ? interpDeg(6, 8)
        : activeState === 'CELEBRATE'
          ? interpDeg(0, 6)
          : '0deg';

  const legRightRotate =
    activeState === 'WORKOUT'
      ? interpDeg(0, -7)
      : activeState === 'FLYING'
        ? interpDeg(10, 12)
        : activeState === 'CELEBRATE'
          ? interpDeg(0, -6)
          : '0deg';

  const legY = activeState === 'WORKOUT' ? interpY(0, 14) : 0;

  const bootLeftX =
    activeState === 'WORKOUT'
      ? interpX(0, -14)
      : activeState === 'FLYING'
        ? interpX(-12, -14)
        : activeState === 'CELEBRATE'
          ? interpX(0, -10)
          : 0;

  const bootRightX =
    activeState === 'WORKOUT'
      ? interpX(0, 14)
      : activeState === 'FLYING'
        ? interpX(-18, -20)
        : activeState === 'CELEBRATE'
          ? interpX(0, 10)
          : 0;

  const bootLeftRotate =
    activeState === 'WORKOUT'
      ? interpDeg(0, -4)
      : activeState === 'FLYING'
        ? interpDeg(8, 10)
        : activeState === 'CELEBRATE'
          ? interpDeg(0, 4)
          : '0deg';

  const bootRightRotate =
    activeState === 'WORKOUT'
      ? interpDeg(0, 4)
      : activeState === 'FLYING'
        ? interpDeg(12, 14)
        : activeState === 'CELEBRATE'
          ? interpDeg(0, -4)
          : '0deg';

  // Ground Contact Shadow
  const shadowScale =
    activeState === 'CELEBRATE'
      ? interpScale(1.06, 0.66)
      : activeState === 'FLYING'
        ? interpScale(0.58, 0.48)
        : activeState === 'WORKOUT'
          ? interpScale(0.98, 1.12)
          : interpScale(1.0, 0.95);

  return (
    <Pressable
      onPress={handlePress}
      disabled={!interactive}
      style={[
        styles.outerWrap,
        { width: outerWidth, height: outerHeight },
        style,
      ]}
      accessibilityRole="imagebutton"
      accessibilityLabel={`SHAPER superhero mascot (${activeState})`}
    >
      <Animated.View
        style={{
          width: stageWidth,
          height: stageHeight,
          transform: [{ scale: tapScale }],
        }}
      >
        {/* Stationary Ground Contact Shadow Layer (Origin: 50.00% 97.30%) */}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              transformOrigin: '50.00% 97.30%',
              transform: [{ scaleX: shadowScale }],
            },
          ]}
        >
          <GroundShadowSvg />
        </Animated.View>

        {/* Whole-Character Root Bone Group (Origin: 50.00% 55.68%) */}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              transformOrigin: '50.00% 55.68%',
              transform: [{ translateY: rootY }, { rotate: rootRotate }],
            },
          ]}
        >
          {/* LAYER 1: CAPE LEFT & RIGHT WINGS */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transformOrigin: '37.96% 34.86%',
                transform: [{ translateY: bodyY }, { rotate: capeLeftRotate }],
              },
            ]}
          >
            <CapeLeftSvg />
          </Animated.View>

          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transformOrigin: '62.04% 34.86%',
                transform: [{ translateY: bodyY }, { rotate: capeRightRotate }],
              },
            ]}
          >
            <CapeRightSvg />
          </Animated.View>

          {/* LAYER 2: LEGS & BOOTS */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transformOrigin: '42.22% 56.49%',
                transform: [{ translateY: legY }, { rotate: legLeftRotate }],
              },
            ]}
          >
            <LegLeftSvg />
          </Animated.View>

          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transformOrigin: '57.78% 56.49%',
                transform: [{ translateY: legY }, { rotate: legRightRotate }],
              },
            ]}
          >
            <LegRightSvg />
          </Animated.View>

          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transformOrigin: '35.56% 77.03%',
                transform: [{ translateX: bootLeftX }, { rotate: bootLeftRotate }],
              },
            ]}
          >
            <BootLeftSvg />
          </Animated.View>

          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transformOrigin: '64.44% 77.03%',
                transform: [{ translateX: bootRightX }, { rotate: bootRightRotate }],
              },
            ]}
          >
            <BootRightSvg />
          </Animated.View>

          {/* LAYER 3: UPPER BODY (TORSO + DIAMOND S EMBLEM + BELT + ARMS) */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transform: [{ translateY: bodyY }],
              },
            ]}
          >
            <View style={StyleSheet.absoluteFill}>
              <TorsoCoreSvg />
            </View>

            {/* Left Arm Hierarchy: Upper Arm -> Forearm -> Hand */}
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  transformOrigin: '32.22% 37.03%',
                  transform: [{ rotate: upperArmLeftRotate }],
                },
              ]}
            >
              <UpperArmLeftSvg />
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    transformOrigin: '22.59% 47.97%',
                    transform: [{ rotate: forearmLeftRotate }],
                  },
                ]}
              >
                <ForearmLeftSvg />
                <Animated.View
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      transformOrigin: '33.70% 53.78%',
                      transform: [{ rotate: handLeftRotate }],
                    },
                  ]}
                >
                  <HandLeftSvg variant={solo.handLeft} />
                </Animated.View>
              </Animated.View>
            </Animated.View>

            {/* Right Arm Hierarchy: Upper Arm -> Forearm -> Hand */}
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  transformOrigin: '67.78% 37.03%',
                  transform: [
                    { translateX: upperArmRightX },
                    { translateY: upperArmRightY },
                    { rotate: upperArmRightRotate },
                  ],
                },
              ]}
            >
              <UpperArmRightSvg />
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    transformOrigin: '77.41% 47.97%',
                    transform: [{ rotate: forearmRightRotate }],
                  },
                ]}
              >
                <ForearmRightSvg />
                <Animated.View
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      transformOrigin: '66.30% 53.78%',
                      transform: [{ rotate: handRightRotate }],
                    },
                  ]}
                >
                  <HandRightSvg variant={solo.handRight} />
                </Animated.View>
              </Animated.View>
            </Animated.View>
          </Animated.View>

          {/* LAYER 4: ARTICULATED HEAD RIG (FACE + SOLO EYES/MOUTH + BROWS + HAIR) */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transformOrigin: '50.00% 31.08%',
                transform: [{ translateY: headY }, { rotate: headRotate }],
              },
            ]}
          >
            <HeadFaceAndHairSvg
              mouth={solo.mouth}
              eyeVariant={solo.eye}
              gazeX={gaze.x}
              gazeY={gaze.y}
            />
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  transformOrigin: '42.41% 18.38%',
                  transform: [{ rotate: browLeftRotate }],
                },
              ]}
            >
              <BrowLeftSvg />
            </Animated.View>
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  transformOrigin: '57.59% 18.38%',
                  transform: [{ translateY: browRightY }, { rotate: browRightRotate }],
                },
              ]}
            >
              <BrowRightSvg />
            </Animated.View>
          </Animated.View>

          {/* LAYER 5: ELECTRIC CYAN LIGHTNING EFFECTS (CELEBRATE & MOTIVATION) */}
          {solo.lightning && (
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  opacity: cycleAnim.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0.65, 1, 0.75],
                  }),
                },
              ]}
            >
              <LightningFxSvg />
            </Animated.View>
          )}
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
});

export const ShaperMascot = memo(ShaperMascotInner);
export default ShaperMascot;

const styles = StyleSheet.create({
  outerWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
});
