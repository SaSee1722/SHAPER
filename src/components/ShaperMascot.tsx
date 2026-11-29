import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type MascotMood = 'calm' | 'happy' | 'focus' | 'thinking' | 'sleep';
export type MascotAction =
  | 'idle'
  | 'wave'
  | 'walk'
  | 'jump'
  | 'workout'
  | 'celebrate'
  | 'think'
  | 'sleep';

interface ShaperMascotProps {
  size?: number;
  mood?: MascotMood;
  action?: MascotAction;
  interactive?: boolean;
}

const TAP_ACTIONS: MascotAction[] = ['wave', 'jump', 'walk', 'celebrate', 'workout'];

function moodToDefaultAction(mood: MascotMood): MascotAction {
  switch (mood) {
    case 'happy':
      return 'wave';
    case 'thinking':
      return 'think';
    case 'focus':
      return 'workout';
    case 'sleep':
      return 'sleep';
    case 'calm':
    default:
      return 'idle';
  }
}

/**
 * Fully rigged, multi-joint articulated 2.5D character model of the SHAPER robot ("Pip").
 *
 * Articulated Rig Hierarchy:
 * - Stationary Floor Contact Shadow (scales with jump/squat height)
 * - Left Leg & Dome Foot Rig (hip pivot at 38% 75%)
 * - Right Leg & Dome Foot Rig (hip pivot at 62% 75%)
 * - Upper Body Rig (torso + neck + arms + head):
 *   - Left Curved Arm & 2-Prong Pincer Claw Joint (shoulder pivot at 30% 58%)
 *   - Right Curved Arm & 2-Prong Pincer Claw Joint (shoulder pivot at 70% 58%)
 *   - Tapered Boxy Torso with Vitality Pulse Core & Status LED
 *   - Articulated Head, Ears, Antenna & Eye-Tracking Rig (neck pivot at 50% 48%)
 */
export function ShaperMascot({
  size = 64,
  mood = 'calm',
  action,
  interactive = true,
}: ShaperMascotProps) {
  // Independent Joint Animated Values (0..1 or -1..1 normalized drivers)
  const [breathAnim] = useState(() => new Animated.Value(0));
  const [actionCycle] = useState(() => new Animated.Value(0));
  const [jumpAnim] = useState(() => new Animated.Value(0));
  const [tapScale] = useState(() => new Animated.Value(1));

  const [blinkState, setBlinkState] = useState(false);
  const [eyeGaze, setEyeGaze] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [overrideAction, setOverrideAction] = useState<MascotAction | null>(null);
  const [tapIndex, setTapIndex] = useState(0);

  const activeAction: MascotAction = overrideAction ?? action ?? moodToDefaultAction(mood);

  // Continuous Upper-Body Breathing Driver (keeps feet planted while chest/head breathe)
  useEffect(() => {
    const duration = activeAction === 'sleep' ? 2400 : 1500;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathAnim, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathAnim, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [breathAnim, activeAction]);

  // Action Rig Driver (drives limb swings, waves, walk cycles, squats, and jumps)
  useEffect(() => {
    actionCycle.setValue(0);
    jumpAnim.setValue(0);

    if (activeAction === 'idle' || activeAction === 'sleep') {
      const idleLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(actionCycle, {
            toValue: 1,
            duration: 2200,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(actionCycle, {
            toValue: -1,
            duration: 2200,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      );
      idleLoop.start();
      return () => idleLoop.stop();
    }

    if (activeAction === 'wave' || activeAction === 'think') {
      const waveLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(actionCycle, {
            toValue: 1,
            duration: 320,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(actionCycle, {
            toValue: -1,
            duration: 320,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      );
      waveLoop.start();
      return () => waveLoop.stop();
    }

    if (activeAction === 'walk') {
      const walkLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(actionCycle, {
            toValue: 1,
            duration: 360,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(actionCycle, {
            toValue: -1,
            duration: 360,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      );
      walkLoop.start();
      return () => walkLoop.stop();
    }

    if (activeAction === 'workout') {
      const workoutLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(actionCycle, {
            toValue: 1,
            duration: 480,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(actionCycle, {
            toValue: 0,
            duration: 480,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ])
      );
      workoutLoop.start();
      return () => workoutLoop.stop();
    }

    if (activeAction === 'jump' || activeAction === 'celebrate') {
      const jumpLoop = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(jumpAnim, {
              toValue: -0.25,
              duration: 140,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(jumpAnim, {
              toValue: 1,
              duration: 320,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(jumpAnim, {
              toValue: 0,
              duration: 280,
              easing: Easing.bounce,
              useNativeDriver: true,
            }),
            Animated.delay(220),
          ]),
          Animated.sequence([
            Animated.timing(actionCycle, {
              toValue: 1,
              duration: 240,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(actionCycle, {
              toValue: -1,
              duration: 240,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ]),
        ])
      );
      jumpLoop.start();
      return () => jumpLoop.stop();
    }
  }, [activeAction, actionCycle, jumpAnim]);

  // Periodic Natural Eye Blink & Autonomous Eye Gaze Tracking
  useEffect(() => {
    if (activeAction === 'sleep') return;
    let blinkTimeout: ReturnType<typeof setTimeout> | null = null;
    const blinkInterval = setInterval(() => {
      setBlinkState(true);
      blinkTimeout = setTimeout(() => setBlinkState(false), 140);
    }, 3200);

    const gazePoints =
      activeAction === 'think'
        ? [
            { x: 1.8, y: -1.8 },
            { x: -1.6, y: -1.8 },
            { x: 0.8, y: -2.0 },
          ]
        : [
            { x: 0, y: 0 },
            { x: 1.4, y: -0.4 },
            { x: 0, y: 0 },
            { x: -1.4, y: -0.3 },
            { x: 0, y: 0.5 },
          ];
    let step = 0;
    const gazeInterval = setInterval(() => {
      step = (step + 1) % gazePoints.length;
      setEyeGaze(gazePoints[step]);
    }, 2100);

    return () => {
      clearInterval(blinkInterval);
      clearInterval(gazeInterval);
      if (blinkTimeout) clearTimeout(blinkTimeout);
    };
  }, [activeAction]);

  // Tap to trigger live character actions
  const handlePress = () => {
    if (!interactive) return;
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    const nextAction = TAP_ACTIONS[tapIndex % TAP_ACTIONS.length];
    setTapIndex((prev) => prev + 1);
    setOverrideAction(nextAction);

    Animated.sequence([
      Animated.timing(tapScale, { toValue: 0.92, duration: 75, useNativeDriver: true }),
      Animated.spring(tapScale, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }),
    ]).start();

    setTimeout(() => {
      setOverrideAction(null);
    }, 2400);
  };

  const svgHeight = Math.round(size * 1.18);
  const unit = size / 120;

  // ============================================================================
  // JOINT KINEMATICS PER ACTION
  // ============================================================================

  // Whole-body vertical jump offset (feet only leave the ground during jump/celebrate)
  const wholeBodyY = jumpAnim.interpolate({
    inputRange: [-0.25, 0, 1],
    outputRange: [2.5 * unit, 0, -13 * unit],
  });

  // Upper-body breathing / squatting (legs stay planted on the ground!)
  const upperBodyY =
    activeAction === 'workout'
      ? actionCycle.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: [0, 0, 5.5 * unit],
        })
      : activeAction === 'walk'
        ? actionCycle.interpolate({
            inputRange: [-1, 0, 1],
            outputRange: [-2 * unit, 0.8 * unit, -2 * unit],
          })
        : breathAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -2.4 * unit],
          });

  // Head independent tilt & nod around the neck collar (50% 48%)
  const headRotate =
    activeAction === 'think'
      ? actionCycle.interpolate({
          inputRange: [-1, 1],
          outputRange: ['-9deg', '-5deg'],
        })
      : activeAction === 'wave' || activeAction === 'celebrate'
        ? actionCycle.interpolate({
            inputRange: [-1, 1],
            outputRange: ['-5deg', '5deg'],
          })
        : activeAction === 'walk'
          ? actionCycle.interpolate({
              inputRange: [-1, 1],
              outputRange: ['-3.5deg', '3.5deg'],
            })
          : activeAction === 'sleep'
            ? '4deg'
            : actionCycle.interpolate({
                inputRange: [-1, 1],
                outputRange: ['-2deg', '2deg'],
              });

  // Left Arm & Claw rotation around Left Shoulder (30% 58%)
  const leftArmRotate =
    activeAction === 'celebrate' || activeAction === 'jump'
      ? actionCycle.interpolate({
          inputRange: [-1, 1],
          outputRange: ['115deg', '138deg'],
        })
      : activeAction === 'workout'
        ? actionCycle.interpolate({
            inputRange: [-1, 0, 1],
            outputRange: ['0deg', '6deg', '85deg'],
          })
        : activeAction === 'walk'
          ? actionCycle.interpolate({
              inputRange: [-1, 1],
              outputRange: ['-18deg', '22deg'],
            })
          : breathAnim.interpolate({
              inputRange: [0, 1],
              outputRange: ['0deg', '6deg'],
            });

  // Right Arm & Claw rotation around Right Shoulder (70% 58%)
  const rightArmRotate =
    activeAction === 'wave'
      ? actionCycle.interpolate({
          inputRange: [-1, 1],
          outputRange: ['-112deg', '-144deg'],
        })
      : activeAction === 'celebrate' || activeAction === 'jump'
        ? actionCycle.interpolate({
            inputRange: [-1, 1],
            outputRange: ['-138deg', '-115deg'],
          })
        : activeAction === 'workout'
          ? actionCycle.interpolate({
              inputRange: [-1, 0, 1],
              outputRange: ['0deg', '-6deg', '-85deg'],
            })
          : activeAction === 'think'
            ? actionCycle.interpolate({
                inputRange: [-1, 1],
                outputRange: ['-64deg', '-72deg'],
              })
            : activeAction === 'walk'
              ? actionCycle.interpolate({
                  inputRange: [-1, 1],
                  outputRange: ['22deg', '-18deg'],
                })
              : breathAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '-6deg'],
                });

  // Left Leg & Dome Foot step kinematics
  const leftLegY =
    activeAction === 'walk'
      ? actionCycle.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: [-4.5 * unit, 0, 0],
        })
      : 0;
  const leftLegRotate =
    activeAction === 'walk'
      ? actionCycle.interpolate({
          inputRange: [-1, 1],
          outputRange: ['10deg', '-8deg'],
        })
      : activeAction === 'jump' || activeAction === 'celebrate'
        ? jumpAnim.interpolate({
            inputRange: [-0.25, 0, 1],
            outputRange: ['0deg', '0deg', '12deg'],
          })
        : '0deg';

  // Right Leg & Dome Foot step kinematics (counter-phase to left leg)
  const rightLegY =
    activeAction === 'walk'
      ? actionCycle.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: [0, 0, -4.5 * unit],
        })
      : 0;
  const rightLegRotate =
    activeAction === 'walk'
      ? actionCycle.interpolate({
          inputRange: [-1, 1],
          outputRange: ['-8deg', '10deg'],
        })
      : activeAction === 'jump' || activeAction === 'celebrate'
        ? jumpAnim.interpolate({
            inputRange: [-0.25, 0, 1],
            outputRange: ['0deg', '0deg', '-12deg'],
          })
        : '0deg';

  // Ground contact shadow stays anchored on the floor and reacts to jumps/squats
  const shadowScale =
    activeAction === 'jump' || activeAction === 'celebrate'
      ? jumpAnim.interpolate({
          inputRange: [-0.25, 0, 1],
          outputRange: [1.08, 1, 0.62],
        })
      : breathAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 0.94],
        });

  const shadowOpacity =
    activeAction === 'jump' || activeAction === 'celebrate'
      ? jumpAnim.interpolate({
          inputRange: [-0.25, 0, 1],
          outputRange: [0.22, 0.18, 0.08],
        })
      : 0.18;

  return (
    <Pressable
      onPress={handlePress}
      disabled={!interactive}
      style={[styles.wrap, { width: size, height: svgHeight + 4 }]}
      accessibilityLabel={`SHAPER robot companion (${activeAction})`}
    >
      {/* Stationary Ground Contact Shadow (never floats up like a picture!) */}
      <Animated.View
        style={[
          styles.floorShadow,
          {
            width: size * 0.58,
            height: Math.max(4, size * 0.065),
            opacity: shadowOpacity,
            transform: [{ scaleX: shadowScale }],
          },
        ]}
      />

      {/* Articulated Character Model Container */}
      <Animated.View
        style={{
          width: size,
          height: svgHeight,
          transform: [{ translateY: wholeBodyY }, { scale: tapScale }],
        }}
      >
        {/* =============================================================== */}
        {/* LAYER 1: LEFT LEG & DOME FOOT RIG (Hip Pivot: 38% 75%)          */}
        {/* =============================================================== */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transformOrigin: '38% 75%',
              transform: [{ translateY: leftLegY }, { rotate: leftLegRotate }],
            },
          ]}
        >
          <Svg width={size} height={svgHeight} viewBox="0 0 120 142">
            {/* Tapered V-Strut Leg with 3D Shading */}
            <Path
              d="M 43.5 105.5 L 46.5 124 L 50 105.5 Z"
              fill="#E2E8F0"
              stroke="#111827"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Semi-Circular Dome Foot */}
            <Path
              d="M 32 134 C 32 120 58 120 58 134 Z"
              fill="#FFFFFF"
              stroke="#111827"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            {/* 3D Inner Contour Shadow on Foot */}
            <Path d="M 34.5 132.5 C 37 127.5 53 127.5 55.5 132.5 Z" fill="#E2E8F0" />
            {/* Sole Tread Notches */}
            <Path
              d="M 37 134 L 38 130.5 M 41 134 L 41.8 129.8 M 45 134 L 45.5 129.5 M 49 134 L 49.5 129.8 M 53 134 L 53.3 130.5"
              stroke="#111827"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>

        {/* =============================================================== */}
        {/* LAYER 2: RIGHT LEG & DOME FOOT RIG (Hip Pivot: 62% 75%)         */}
        {/* =============================================================== */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transformOrigin: '62% 75%',
              transform: [{ translateY: rightLegY }, { rotate: rightLegRotate }],
            },
          ]}
        >
          <Svg width={size} height={svgHeight} viewBox="0 0 120 142">
            {/* Tapered V-Strut Leg with 3D Shading */}
            <Path
              d="M 70 105.5 L 73.5 124 L 76.5 105.5 Z"
              fill="#E2E8F0"
              stroke="#111827"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Semi-Circular Dome Foot */}
            <Path
              d="M 62 134 C 62 120 88 120 88 134 Z"
              fill="#FFFFFF"
              stroke="#111827"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            {/* 3D Inner Contour Shadow on Foot */}
            <Path d="M 64.5 132.5 C 67 127.5 83 127.5 85.5 132.5 Z" fill="#E2E8F0" />
            {/* Sole Tread Notches */}
            <Path
              d="M 67 134 L 68 130.5 M 71 134 L 71.8 129.8 M 75 134 L 75.5 129.5 M 79 134 L 79.5 129.8 M 83 134 L 83.3 130.5"
              stroke="#111827"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>

        {/* =============================================================== */}
        {/* LAYER 3: UPPER BODY RIG (Torso + Articulated Arms + Head)       */}
        {/* =============================================================== */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [{ translateY: upperBodyY }],
            },
          ]}
        >
          {/* 3A: LEFT CURVED ARM & 2-PRONG PINCER CLAW (Shoulder Pivot: 30% 58%) */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transformOrigin: '30% 58%',
                transform: [{ rotate: leftArmRotate }],
              },
            ]}
          >
            <Svg width={size} height={svgHeight} viewBox="0 0 120 142">
              <Circle cx="36" cy="82" r="3.5" fill="#111827" />
              <Path
                d="M 36 80 C 28 86 23 94 20 104 L 24.2 105.5 C 27 96.5 31.5 89 37 84.5 Z"
                fill="#111827"
                stroke="#111827"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {/* Wrist Cuff */}
              <Path d="M 17.5 103.5 L 26 106.5 L 24.4 110.5 L 16 107.5 Z" fill="#111827" />
              {/* 2-Prong Pincer Claw */}
              <Path
                d="M 17.5 108 L 12.5 111.5 L 15 117.5"
                fill="none"
                stroke="#111827"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M 23.5 109.8 L 26.8 114.5 L 22 118.8"
                fill="none"
                stroke="#111827"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>

          {/* 3B: RIGHT CURVED ARM & 2-PRONG PINCER CLAW (Shoulder Pivot: 70% 58%) */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transformOrigin: '70% 58%',
                transform: [{ rotate: rightArmRotate }],
              },
            ]}
          >
            <Svg width={size} height={svgHeight} viewBox="0 0 120 142">
              <Circle cx="84" cy="82" r="3.5" fill="#111827" />
              <Path
                d="M 84 80 C 92 86 97 94 100 104 L 95.8 105.5 C 93 96.5 88.5 89 83 84.5 Z"
                fill="#111827"
                stroke="#111827"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {/* Wrist Cuff */}
              <Path d="M 102.5 103.5 L 94 106.5 L 95.6 110.5 L 104 107.5 Z" fill="#111827" />
              {/* 2-Prong Pincer Claw */}
              <Path
                d="M 102.5 108 L 107.5 111.5 L 105 117.5"
                fill="none"
                stroke="#111827"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M 96.5 109.8 L 93.2 114.5 L 98 118.8"
                fill="none"
                stroke="#111827"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>

          {/* 3C: NECK COLLAR & TAPERED BOXY TORSO SHELL */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width={size} height={svgHeight} viewBox="0 0 120 142">
              {/* Solid Dark Mechanical Neck Collar */}
              <Rect x="48" y="67.5" width="24" height="8" rx="2" fill="#111827" />

              {/* Tapered Boxy Torso Shell */}
              <Path
                d="M 35 75 L 85 75 L 82 103.5 Q 81.5 107 78 107 L 42 107 Q 38.5 107 38 103.5 Z"
                fill="#FFFFFF"
                stroke="#111827"
                strokeWidth="2.7"
                strokeLinejoin="round"
              />

              {/* 3D Inner Contour Shadow Along Right & Bottom Torso Rim */}
              <Path
                d="M 76.5 76.5 L 83.2 76.5 L 80.5 103 Q 80 105.5 77.5 105.5 L 39.5 105.5 Q 39 103 39.5 102 L 74.5 102 Q 76.5 102 77 99.5 Z"
                fill="#E2E8F0"
              />

              {/* Chest Vitality Waveform Line & Status Indicator */}
              <Path
                d="M 43 92.5 L 48 92.5 L 50.5 85.5 L 54 97.5 L 57.5 88.5 L 60 95 L 62.5 91 L 65 92.5 L 77 92.5"
                fill="none"
                stroke="#111827"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Circle
                cx="75.5"
                cy="82"
                r="1.9"
                fill={activeAction === 'sleep' ? '#94A3B8' : '#00C853'}
              />
            </Svg>
          </View>

          {/* 3D: ARTICULATED HEAD, EARS, ANTENNA & EYE-TRACKING RIG (Neck Pivot: 50% 48%) */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transformOrigin: '50% 48%',
                transform: [{ rotate: headRotate }],
              },
            ]}
          >
            <Svg width={size} height={svgHeight} viewBox="0 0 120 142">
              {/* Top Antenna Trapezoid Base Cap */}
              <Path
                d="M 49 24.5 L 53 19.5 L 67 19.5 L 71 24.5 Z"
                fill="#E2E8F0"
                stroke="#111827"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {/* Antenna Stalk */}
              <Rect
                x="58.4"
                y="10"
                width="3.2"
                height="9.5"
                fill="#E2E8F0"
                stroke="#111827"
                strokeWidth="2.1"
              />
              {/* 3D Antenna Ball Top */}
              <Circle
                cx="60"
                cy="6.2"
                r="4.6"
                fill={
                  activeAction === 'celebrate' || activeAction === 'jump'
                    ? '#00E676'
                    : '#FFFFFF'
                }
                stroke="#111827"
                strokeWidth="2.4"
              />
              <Path
                d="M 61.5 2.8 A 3.8 3.8 0 0 1 60.5 9.8"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="1.5"
                strokeLinecap="round"
              />

              {/* Left Rounded Ear Cup */}
              <Path
                d="M 20 37 L 13.5 39.5 C 11.2 40.5 10.8 42.5 10.8 47.5 C 10.8 52.5 11.2 54.5 13.5 55.5 L 20 58 Z"
                fill="#E2E8F0"
                stroke="#111827"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />

              {/* Right Rounded Ear Cup */}
              <Path
                d="M 100 37 L 106.5 39.5 C 108.8 40.5 109.2 42.5 109.2 47.5 C 109.2 52.5 108.8 54.5 106.5 55.5 L 100 58 Z"
                fill="#E2E8F0"
                stroke="#111827"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />

              {/* Wide Boxy Head Shell */}
              <Rect
                x="20"
                y="24"
                width="80"
                height="44.5"
                rx="6"
                fill="#FFFFFF"
                stroke="#111827"
                strokeWidth="2.8"
              />
              {/* 3D Inner Contour Depth Bevel Inside Head Shell */}
              <Path
                d="M 92 25.5 L 97 25.5 Q 98.5 25.5 98.5 27 L 98.5 64 Q 98.5 67 95.5 67 L 23 67 Q 21.5 67 21.5 65.5 L 21.5 63.5 L 91 63.5 Q 93.5 63.5 93.5 61 Z"
                fill="#E2E8F0"
              />

              {/* Giant Round Glossy Black Eyes with Live Pupil Gaze & Blinking */}
              {renderCharacterEyes(activeAction, blinkState, eyeGaze)}
            </Svg>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

function renderCharacterEyes(
  action: MascotAction,
  blinking: boolean,
  gaze: { x: number; y: number }
) {
  if (action === 'sleep' || blinking) {
    return (
      <>
        <Circle cx="42.5" cy="46.2" r="14.5" fill="#F1F5F9" />
        <Circle cx="77.5" cy="46.2" r="14.5" fill="#F1F5F9" />
        <Path
          d="M 30 46.5 Q 42.5 54.5 55 46.5"
          fill="none"
          stroke="#111827"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <Path
          d="M 65 46.5 Q 77.5 54.5 90 46.5"
          fill="none"
          stroke="#111827"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </>
    );
  }

  const isExcited = action === 'wave' || action === 'celebrate' || action === 'jump';
  const pupilRadius = isExcited ? 5.3 : action === 'workout' ? 4.1 : 4.8;

  return (
    <>
      {/* Left Giant Round Black Eye Socket & Sphere */}
      <Circle cx="42.5" cy="46.2" r="15.2" fill="#E2E8F0" />
      <Circle cx="42.5" cy="46.2" r="14.2" fill="#111827" />
      {/* Left Eye Main White Circular Pupil/Catchlight (tracks gaze!) */}
      <Circle
        cx={41 + gaze.x}
        cy={44.5 + gaze.y}
        r={pupilRadius}
        fill="#FFFFFF"
      />
      {/* Left Eye Secondary Bottom-Left Specular Dot */}
      <Circle
        cx={38 + gaze.x * 0.5}
        cy={54.2 + gaze.y * 0.5}
        r="1.6"
        fill="#FFFFFF"
      />

      {/* Right Giant Round Black Eye Socket & Sphere */}
      <Circle cx="77.5" cy="46.2" r="15.2" fill="#E2E8F0" />
      <Circle cx="77.5" cy="46.2" r="14.2" fill="#111827" />
      {/* Right Eye Main White Circular Pupil/Catchlight (tracks gaze!) */}
      <Circle
        cx={76 + gaze.x}
        cy={44.5 + gaze.y}
        r={pupilRadius}
        fill="#FFFFFF"
      />
      {/* Right Eye Secondary Bottom-Left Specular Dot */}
      <Circle
        cx={73 + gaze.x * 0.5}
        cy={54.2 + gaze.y * 0.5}
        r="1.6"
        fill="#FFFFFF"
      />
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  floorShadow: {
    position: 'absolute',
    bottom: 2,
    borderRadius: 999,
    backgroundColor: '#0F172A',
  },
});
