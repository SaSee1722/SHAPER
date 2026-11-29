import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export type MascotMood = 'calm' | 'happy' | 'focus' | 'thinking' | 'sleep';

interface ShaperMascotProps {
  size?: number;
  mood?: MascotMood;
  interactive?: boolean;
}

/**
 * Full-body cute animated SHAPER robot ("Pip") with head, SHAPER-icon chest core,
 * waving arms/hands, and legs/feet in the app's monochrome 3D tactile style.
 */
export function ShaperMascot({
  size = 64,
  mood = 'calm',
  interactive = true,
}: ShaperMascotProps) {
  const [floatAnim] = useState(() => new Animated.Value(0));
  const [blinkState, setBlinkState] = useState(false);
  const [tappedHappy, setTappedHappy] = useState(false);
  const [tapScale] = useState(() => new Animated.Value(1));

  const activeMood: MascotMood = tappedHappy ? 'happy' : mood;
  const isWaving = activeMood === 'happy';

  // Smooth continuous hover & breathing animation
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  // Periodic natural eye blink
  useEffect(() => {
    if (activeMood === 'sleep') return;
    let blinkTimeout: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setBlinkState(true);
      blinkTimeout = setTimeout(() => setBlinkState(false), 150);
    }, 3400);
    return () => {
      clearInterval(interval);
      if (blinkTimeout) clearTimeout(blinkTimeout);
    };
  }, [activeMood]);

  const handlePress = () => {
    if (!interactive) return;
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setTappedHappy(true);
    Animated.sequence([
      Animated.timing(tapScale, { toValue: 0.9, duration: 85, useNativeDriver: true }),
      Animated.spring(tapScale, { toValue: 1, friction: 4, tension: 150, useNativeDriver: true }),
    ]).start();
    setTimeout(() => setTappedHappy(false), 1600);
  };

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -5],
  });

  const shadowScale = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.8],
  });

  const shadowOpacity = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.2, 0.09],
  });

  const svgHeight = Math.round(size * 1.14);

  return (
    <Pressable
      onPress={handlePress}
      disabled={!interactive}
      style={[styles.wrap, { width: size, height: svgHeight + 8 }]}
      accessibilityLabel="SHAPER robot companion"
    >
      <Animated.View
        style={{
          width: size,
          height: svgHeight,
          transform: [{ translateY }, { scale: tapScale }],
        }}
      >
        <Svg width={size} height={svgHeight} viewBox="0 0 120 138">
          <Defs>
            <LinearGradient id="robotShell" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#E4E8F0" />
            </LinearGradient>
            <LinearGradient id="robotVisor" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#1A1D24" />
              <Stop offset="100%" stopColor="#090A0D" />
            </LinearGradient>
          </Defs>

          {/* ============================================================= */}
          {/* LEGS & FEET                                                   */}
          {/* ============================================================= */}
          {/* Left Leg & 3D Boot */}
          <Rect x="41" y="103" width="12" height="17" rx="6" fill="#7A8291" />
          <Rect x="42" y="103" width="10" height="14" rx="5" fill="#E4E8F0" />
          <Rect x="37" y="116" width="18" height="11" rx="5.5" fill="#0A0A0A" />
          <Rect x="40" y="118" width="7" height="2.5" rx="1.25" fill="#FFFFFF" />

          {/* Right Leg & 3D Boot */}
          <Rect x="67" y="103" width="12" height="17" rx="6" fill="#7A8291" />
          <Rect x="68" y="103" width="10" height="14" rx="5" fill="#E4E8F0" />
          <Rect x="65" y="116" width="18" height="11" rx="5.5" fill="#0A0A0A" />
          <Rect x="68" y="118" width="7" height="2.5" rx="1.25" fill="#FFFFFF" />

          {/* ============================================================= */}
          {/* ARMS & HANDS                                                  */}
          {/* ============================================================= */}
          {/* Left Arm & Cute Mitten Hand */}
          <G transform="rotate(8 26 74)">
            <Rect x="13" y="68" width="14" height="26" rx="7" fill="#7A8291" />
            <Rect
              x="14"
              y="67"
              width="13"
              height="24"
              rx="6.5"
              fill="url(#robotShell)"
              stroke="#FFFFFF"
              strokeWidth="1"
            />
            {/* Dark wrist cuff & hand */}
            <Circle cx="20.5" cy="91" r="6" fill="#0A0A0A" />
            <Circle cx="19" cy="90" r="1.6" fill="#FFFFFF" />
          </G>

          {/* Right Arm & Hand (waves up when happy/tapped!) */}
          {isWaving ? (
            <G transform="rotate(-128 94 73)">
              <Rect x="93" y="68" width="14" height="26" rx="7" fill="#7A8291" />
              <Rect
                x="93"
                y="67"
                width="13"
                height="24"
                rx="6.5"
                fill="url(#robotShell)"
                stroke="#FFFFFF"
                strokeWidth="1"
              />
              <Circle cx="99.5" cy="91" r="6" fill="#0A0A0A" />
              <Circle cx="98" cy="90" r="1.6" fill="#FFFFFF" />
            </G>
          ) : (
            <G transform="rotate(-8 94 74)">
              <Rect x="93" y="68" width="14" height="26" rx="7" fill="#7A8291" />
              <Rect
                x="93"
                y="67"
                width="13"
                height="24"
                rx="6.5"
                fill="url(#robotShell)"
                stroke="#FFFFFF"
                strokeWidth="1"
              />
              <Circle cx="99.5" cy="91" r="6" fill="#0A0A0A" />
              <Circle cx="98" cy="90" r="1.6" fill="#FFFFFF" />
            </G>
          )}

          {/* ============================================================= */}
          {/* TORSO / BODY WITH SHAPER APP ICON CORE                        */}
          {/* ============================================================= */}
          {/* Neck joint */}
          <Rect x="51" y="59" width="18" height="9" rx="4" fill="#5B6270" />

          {/* 3D Torso Lower Shadow Lip */}
          <Rect x="27" y="66" width="66" height="44" rx="18" fill="#7A8291" />
          {/* 3D Torso Mid Skirt */}
          <Rect x="27" y="64" width="66" height="43" rx="18" fill="#CFD4DE" />
          {/* Main Porcelain Torso Shell */}
          <Rect
            x="29"
            y="64"
            width="62"
            height="40"
            rx="16"
            fill="url(#robotShell)"
            stroke="#FFFFFF"
            strokeWidth="1.4"
          />

          {/* SHAPER App Icon Badge on Chest */}
          <Rect
            x="43"
            y="68"
            width="34"
            height="32"
            rx="10"
            fill="#0A0A0A"
            stroke="#262626"
            strokeWidth="1"
          />
          {/* App Icon Progress Orbit Ring on Chest */}
          <Circle cx="60" cy="84" r="11.5" fill="none" stroke="#2B2B2B" strokeWidth="1.4" />
          <Path
            d="M 60 72.5 A 11.5 11.5 0 1 1 49.5 88.5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <Circle cx="60" cy="72.5" r="1.6" fill="#00E676" />
          {/* App Icon Geometric "S" Monogram on Chest */}
          <Path
            d="M 63.5 79 H 57.5 C 55.3 79 53.8 80.4 53.8 82 C 53.8 83.6 55.3 84.5 57.5 84.5 H 62.5 C 64.7 84.5 66.2 85.6 66.2 87.3 C 66.2 89 64.7 90 62.5 90 H 56.5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* ============================================================= */}
          {/* CUTE 3D ROBOT HEAD                                            */}
          {/* ============================================================= */}
          {/* Top Antenna Stem & Compass Orb */}
          <Rect x="58" y="6" width="4" height="9" rx="2" fill="#7A8291" />
          <Circle cx="60" cy="5.5" r="4.5" fill="#0A0A0A" />
          <Circle cx="58.8" cy="4.2" r="1.3" fill="#FFFFFF" />

          {/* Side Ear Pods */}
          <Rect x="15" y="29" width="7" height="18" rx="3.5" fill="#0A0A0A" />
          <Rect x="98" y="29" width="7" height="18" rx="3.5" fill="#0A0A0A" />

          {/* 3D Keycap Head Lower Shadow Lip */}
          <Rect x="20" y="15" width="80" height="49" rx="21" fill="#7A8291" />
          {/* 3D Keycap Head Mid Skirt */}
          <Rect x="20" y="13" width="80" height="48" rx="21" fill="#CFD4DE" />
          {/* Main Porcelain Head Shell */}
          <Rect
            x="22"
            y="13"
            width="76"
            height="45"
            rx="19"
            fill="url(#robotShell)"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />

          {/* Signature Top-Right Glowing Green "-" LED (matches 3D Nav Bar) */}
          <Rect
            x="76"
            y="18.5"
            width="11"
            height="3"
            rx="1.5"
            fill={activeMood === 'sleep' ? '#9AA2B1' : '#00C853'}
          />

          {/* Obsidian Glass Face Visor */}
          <Rect
            x="29"
            y="24"
            width="62"
            height="28"
            rx="12"
            fill="url(#robotVisor)"
            stroke="#2B303C"
            strokeWidth="1.2"
          />

          {/* Visor Glass Reflection Highlight */}
          <Path
            d="M 35 28.5 Q 48 26.8 61 28.5"
            stroke="#3A404D"
            strokeWidth="1.4"
            strokeLinecap="round"
            fill="none"
          />

          {/* Cute Expressive Robot Eyes & Smile */}
          {renderRobotFace(activeMood, blinkState)}
        </Svg>
      </Animated.View>

      {/* Breathing Ground Shadow */}
      <Animated.View
        style={[
          styles.shadow,
          {
            width: size * 0.56,
            opacity: shadowOpacity,
            transform: [{ scaleX: shadowScale }],
          },
        ]}
      />
    </Pressable>
  );
}

function renderRobotFace(mood: MascotMood, blinking: boolean) {
  if (mood === 'sleep' || blinking) {
    return (
      <>
        <Path
          d="M 39 38 Q 44 42 49 38"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M 71 38 Q 76 42 81 38"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      </>
    );
  }

  if (mood === 'happy') {
    return (
      <>
        {/* Happy upward arc eyes */}
        <Path
          d="M 39 39 Q 44 32 49 39"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M 71 39 Q 76 32 81 39"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        {/* Cute glowing emerald cheek dots & smile */}
        <Circle cx="36" cy="43" r="2" fill="#00E676" opacity="0.7" />
        <Circle cx="84" cy="43" r="2" fill="#00E676" opacity="0.7" />
        <Path
          d="M 55 44 Q 60 48.5 65 44"
          stroke="#00E676"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      </>
    );
  }

  if (mood === 'focus') {
    return (
      <>
        <Rect x="38" y="34" width="12" height="6.5" rx="3.25" fill="#FFFFFF" />
        <Rect x="70" y="34" width="12" height="6.5" rx="3.25" fill="#FFFFFF" />
        <Rect x="56" y="45" width="8" height="2.2" rx="1.1" fill="#00E676" />
      </>
    );
  }

  if (mood === 'thinking') {
    return (
      <>
        <Circle cx="44" cy="37" r="4.5" fill="#FFFFFF" />
        <Circle cx="76" cy="35.5" r="5.5" fill="#FFFFFF" />
        <Circle cx="60" cy="45.5" r="2" fill="#FFFFFF" />
      </>
    );
  }

  // Default 'calm' cute expression with big glossy eyes & catchlights
  return (
    <>
      <Circle cx="44" cy="37" r="5.6" fill="#FFFFFF" />
      <Circle cx="76" cy="37" r="5.6" fill="#FFFFFF" />
      {/* Specular pupil catchlights */}
      <Circle cx="45.8" cy="35.2" r="1.8" fill="#0A0A0A" />
      <Circle cx="77.8" cy="35.2" r="1.8" fill="#0A0A0A" />
      {/* Cute little smile */}
      <Path
        d="M 56 44.5 Q 60 47.5 64 44.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  shadow: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#0A0A0A',
    marginTop: 2,
  },
});
