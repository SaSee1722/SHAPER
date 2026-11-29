import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export type MascotMood = 'calm' | 'happy' | 'focus' | 'thinking' | 'sleep';

interface ShaperMascotProps {
  size?: number;
  mood?: MascotMood;
  interactive?: boolean;
}

/**
 * SHAPER's animated tactile companion ("Pip").
 * Matches the app's monochrome 3D hardware aesthetic with the signature emerald LED accent.
 */
export function ShaperMascot({
  size = 56,
  mood = 'calm',
  interactive = true,
}: ShaperMascotProps) {
  const [floatAnim] = useState(() => new Animated.Value(0));
  const [blinkState, setBlinkState] = useState(false);
  const [tappedHappy, setTappedHappy] = useState(false);
  const [tapScale] = useState(() => new Animated.Value(1));

  const activeMood: MascotMood = tappedHappy ? 'happy' : mood;

  // Continuous smooth levitation loop
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  // Natural periodic eye blink
  useEffect(() => {
    if (activeMood === 'sleep') return;
    let blinkTimeout: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setBlinkState(true);
      blinkTimeout = setTimeout(() => setBlinkState(false), 150);
    }, 3600);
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
      Animated.timing(tapScale, { toValue: 0.9, duration: 90, useNativeDriver: true }),
      Animated.spring(tapScale, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }),
    ]).start();
    setTimeout(() => setTappedHappy(false), 1400);
  };

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4.5],
  });

  const shadowScale = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.82],
  });

  const shadowOpacity = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.18, 0.09],
  });

  return (
    <Pressable
      onPress={handlePress}
      disabled={!interactive}
      style={[styles.wrap, { width: size, height: size + 8 }]}
      accessibilityLabel="SHAPER companion character"
    >
      <Animated.View
        style={{
          width: size,
          height: size,
          transform: [{ translateY }, { scale: tapScale }],
        }}
      >
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="shellGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#E6E9F0" />
            </LinearGradient>
            <LinearGradient id="visorGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#181A20" />
              <Stop offset="100%" stopColor="#08090C" />
            </LinearGradient>
          </Defs>

          {/* Outer orbital aura ring */}
          <Circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="#DCDFE6"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />
          {/* Orbiting micro-node */}
          <Circle cx="50" cy="4" r="3" fill="#0A0A0A" />

          {/* Left & Right tactile side ear pods */}
          <Rect x="7" y="40" width="7" height="20" rx="3.5" fill="#7A8291" />
          <Rect x="86" y="40" width="7" height="20" rx="3.5" fill="#7A8291" />

          {/* 3D Keycap-inspired Lower Shadow Base */}
          <Rect x="13" y="18" width="74" height="71" rx="25" fill="#7A8291" />

          {/* 3D Mid Bevel Skirt */}
          <Rect x="13" y="15" width="74" height="70" rx="25" fill="#CFD4DE" />

          {/* Main Sculpted Porcelain Head Shell */}
          <Rect
            x="15"
            y="15"
            width="70"
            height="66"
            rx="23"
            fill="url(#shellGrad)"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />

          {/* Top-right signature emerald green "-" LED status slot */}
          <Rect
            x="62"
            y="22"
            width="12"
            height="3.5"
            rx="1.75"
            fill={activeMood === 'sleep' ? '#9AA2B1' : '#00C853'}
          />

          {/* Obsidian Glass Face Visor */}
          <Rect
            x="22"
            y="30"
            width="56"
            height="38"
            rx="15"
            fill="url(#visorGrad)"
            stroke="#2B303C"
            strokeWidth="1.2"
          />

          {/* Subtle glass reflection highlight on visor */}
          <Path
            d="M 28 35 Q 40 33 52 35"
            stroke="#3A404D"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />

          {/* Expressive Eyes & Mouth inside Visor */}
          {renderVisorExpression(activeMood, blinkState)}

          {/* Bottom tactile homing bar on chin */}
          <Rect x="43" y="74" width="14" height="2.4" rx="1.2" fill="#B8C0CE" />
        </Svg>
      </Animated.View>

      {/* Breathing ground shadow */}
      <Animated.View
        style={[
          styles.shadow,
          {
            width: size * 0.54,
            opacity: shadowOpacity,
            transform: [{ scaleX: shadowScale }],
          },
        ]}
      />
    </Pressable>
  );
}

function renderVisorExpression(mood: MascotMood, blinking: boolean) {
  if (mood === 'sleep' || blinking) {
    return (
      <>
        {/* Peaceful closed arc eyes */}
        <Path
          d="M 33 48 Q 38 52 43 48"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M 57 48 Q 62 52 67 48"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
      </>
    );
  }

  if (mood === 'happy') {
    return (
      <>
        {/* Joyful upward chevron arc eyes */}
        <Path
          d="M 33 49 Q 38 42 43 49"
          stroke="#FFFFFF"
          strokeWidth="3.4"
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M 57 49 Q 62 42 67 49"
          stroke="#FFFFFF"
          strokeWidth="3.4"
          strokeLinecap="round"
          fill="none"
        />
        {/* Subtle happy smile curve */}
        <Path
          d="M 45 57 Q 50 61 55 57"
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
        {/* Determined focused eyes */}
        <Rect x="32" y="44" width="12" height="7" rx="3.5" fill="#FFFFFF" />
        <Rect x="56" y="44" width="12" height="7" rx="3.5" fill="#FFFFFF" />
        <Rect x="46" y="57" width="8" height="2.4" rx="1.2" fill="#00E676" />
      </>
    );
  }

  if (mood === 'thinking') {
    return (
      <>
        {/* Curious asymmetric eyes looking slightly up */}
        <Circle cx="38" cy="46" r="4.5" fill="#FFFFFF" />
        <Circle cx="62" cy="45" r="5.5" fill="#FFFFFF" />
        <Circle cx="50" cy="58" r="2" fill="#FFFFFF" />
      </>
    );
  }

  // Default 'calm' companion expression
  return (
    <>
      <Rect x="34" y="42" width="7.5" height="11" rx="3.75" fill="#FFFFFF" />
      <Rect x="58.5" y="42" width="7.5" height="11" rx="3.75" fill="#FFFFFF" />
      {/* Tiny eye specular catchlights */}
      <Circle cx="36.5" cy="45" r="1.4" fill="#0A0A0A" />
      <Circle cx="61" cy="45" r="1.4" fill="#0A0A0A" />
      {/* Subtle friendly micro-smile */}
      <Path
        d="M 46 57 Q 50 59.5 54 57"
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
