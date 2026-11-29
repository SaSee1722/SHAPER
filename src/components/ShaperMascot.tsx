import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

export type MascotMood = 'calm' | 'happy' | 'focus' | 'thinking' | 'sleep';

interface ShaperMascotProps {
  size?: number;
  mood?: MascotMood;
  interactive?: boolean;
}

/**
 * Full-body hand-drawn monochrome ink robot companion ("Pip") modeled directly after
 * the custom sketch: wide boxy head, huge glossy black eyes with double white catchlights,
 * trapezoid-base ball antenna, side ears, black neck collar, tapered boxy chest with
 * pulse-wave signature, curved black arms with 2-prong pincer claws, slender V-legs,
 * and shaded dome feet.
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

  // Gentle breathing bob & subtle character tilt
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1700,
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
    }, 3500);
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
    outputRange: [0, -4],
  });

  const tiltRotate = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['-3deg', '1deg'],
  });

  const svgHeight = Math.round(size * 1.18);

  return (
    <Pressable
      onPress={handlePress}
      disabled={!interactive}
      style={[styles.wrap, { width: size, height: svgHeight + 4 }]}
      accessibilityLabel="SHAPER robot companion"
    >
      <Animated.View
        style={{
          width: size,
          height: svgHeight,
          transform: [{ translateY }, { rotate: tiltRotate }, { scale: tapScale }],
        }}
      >
        <Svg width={size} height={svgHeight} viewBox="0 0 120 142">
          {/* ============================================================= */}
          {/* SKETCHED INK GROUND BASE & SHADOW                             */}
          {/* ============================================================= */}
          <Path
            d="M 16 136 L 104 136"
            stroke="#111111"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <Path
            d="M 24 138.5 L 96 138.5"
            stroke="#111111"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.75"
          />
          {/* Dark ink shadow pool between feet */}
          <Path
            d="M 52 135 Q 60 132 68 135 Z"
            fill="#111111"
          />

          {/* ============================================================= */}
          {/* SLENDER TAPERED V-LEGS & SEMI-CIRCLE DOME FEET                */}
          {/* ============================================================= */}
          {/* Left V-Tapered Leg */}
          <Path
            d="M 44 107 L 47 125 L 49.5 107 Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Right V-Tapered Leg */}
          <Path
            d="M 70.5 107 L 73 125 L 76 107 Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />

          {/* Left Semi-Circular Dome Foot */}
          <Path
            d="M 33 135 C 33 121.5 58 121.5 58 135 Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Left Foot Bottom Sketch Hatching Ticks */}
          <Path
            d="M 36 135 L 37.5 130.5 M 39 135 L 40.5 129.5 M 42 135 L 43.2 130 M 45 135 L 46 129.5 M 48 135 L 49 130 M 51 135 L 52 130.5 M 54 135 L 55 131"
            stroke="#111111"
            strokeWidth="1.3"
            strokeLinecap="round"
          />

          {/* Right Semi-Circular Dome Foot */}
          <Path
            d="M 62 135 C 62 121.5 87 121.5 87 135 Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Right Foot Bottom Sketch Hatching Ticks */}
          <Path
            d="M 65 135 L 66.5 130.5 M 68 135 L 69.5 129.5 M 71 135 L 72.2 130 M 74 135 L 75 129.5 M 77 135 L 78 130 M 80 135 L 81 130.5 M 83 135 L 84 131"
            stroke="#111111"
            strokeWidth="1.3"
            strokeLinecap="round"
          />

          {/* ============================================================= */}
          {/* CURVED ARMS, WRIST CUFFS & 2-PRONG PINCER CLAW HANDS          */}
          {/* ============================================================= */}
          {/* Left Curved Arm + Wrist Cuff + 2-Prong Pincer Claw */}
          <G>
            {/* Curved outer & inner arm tubes */}
            <Path
              d="M 36 82 C 29 88 24 96 21 105 L 24.5 106.5 C 27.5 98 32 90 36.5 86 Z"
              fill="#111111"
              stroke="#111111"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Wrist Cuff Block */}
            <Path
              d="M 18.5 104.5 L 26 107 L 24.5 110.5 L 17 108 Z"
              fill="#111111"
            />
            {/* 2-Prong Angular Pincer Claw */}
            <Path
              d="M 18.5 108.5 L 13.5 112 L 16 117.5"
              fill="none"
              stroke="#111111"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M 23.5 110 L 26.5 114.5 L 22 118.5"
              fill="none"
              stroke="#111111"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>

          {/* Right Curved Arm + Wrist Cuff + 2-Prong Pincer Claw (Waves when happy/tapped) */}
          <G transform={isWaving ? 'rotate(-75 84 82)' : undefined}>
            {/* Curved arm with sketch highlight slit near shoulder */}
            <Path
              d="M 84 79.5 C 92 81.5 98 88 103 97.5 L 99.5 99.5 C 95 91 89.5 85 83.5 83.5 Z"
              fill="#FFFFFF"
              stroke="#111111"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <Path
              d="M 91 85 C 96 89 100 94 102.5 98.5 L 99.5 99.5 C 97 95 93.5 90 89.5 87 Z"
              fill="#111111"
            />
            {/* Wrist Cuff Block */}
            <Path
              d="M 98 99.5 L 105.5 96 L 107.2 99.5 L 99.7 103 Z"
              fill="#111111"
            />
            {/* 2-Prong Angular Pincer Claw */}
            <Path
              d="M 105.5 98 L 111 100.5 L 109.5 106.5"
              fill="none"
              stroke="#111111"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M 101 102 L 101.5 107.5 L 106.5 109"
              fill="none"
              stroke="#111111"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>

          {/* ============================================================= */}
          {/* SOLID BLACK NECK COLLAR & BOXY TORSO WITH PULSE WAVE          */}
          {/* ============================================================= */}
          {/* Solid Black Neck Collar */}
          <Rect
            x="48"
            y="68.5"
            width="24"
            height="7.5"
            rx="1"
            fill="#111111"
          />

          {/* Boxy Slightly-Tapered Torso */}
          <Path
            d="M 35 76 L 85 76 L 82.5 105.5 Q 82.2 107.5 80 107.5 L 40 107.5 Q 37.8 107.5 37.5 105.5 Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />

          {/* Fine Pen Hatching Shading Inside Torso (Right & Left Edges) */}
          <Path
            d="M 76 76.5 L 70 84 M 79.5 76.5 L 72.5 86 M 83 77 L 75 88 M 84 81 L 76.5 91.5 M 83.5 87 L 77 96 M 83 93 L 77.5 101 M 82.5 98.5 L 77 106.5"
            stroke="#111111"
            strokeWidth="1.05"
            strokeLinecap="round"
            opacity="0.65"
          />
          <Path
            d="M 38.5 76.5 L 36 82 M 42 76.5 L 36.5 87 M 45 76.5 L 37.5 92 M 41 103 L 38.5 107 M 45 104 L 42.5 107.2 M 49 104.5 L 46.5 107.2"
            stroke="#111111"
            strokeWidth="1.05"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* Freehand Ink Heartbeat / Pulse Waveform Scribble Across Chest */}
          <Path
            d="M 41 91.5 L 44.5 82.5 L 45.8 98.5 L 49.8 87.5 L 51.2 100.5 L 54.8 91 L 56.5 99.5 L 60.5 92.5 L 61.5 97.5 C 66 94 72 92 78.5 94.5"
            fill="none"
            stroke="#111111"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M 55 101.5 L 65 98"
            stroke="#111111"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* ============================================================= */}
          {/* TOP ANTENNA, SIDE EARS & WIDE BOXY HEAD                       */}
          {/* ============================================================= */}
          {/* Top Antenna Trapezoid Base Cap */}
          <Path
            d="M 49.5 25 L 53.5 20.5 L 66.5 20.5 L 70.5 25 Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <Line
            x1="52"
            y1="23"
            x2="68"
            y2="23"
            stroke="#111111"
            strokeWidth="1.2"
          />

          {/* Antenna Slender Stalk */}
          <Rect
            x="58.5"
            y="10.5"
            width="3"
            height="10"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2"
          />

          {/* Antenna Ball Top with Sketch Shading Arc */}
          <Circle
            cx="60"
            cy="6.5"
            r="4.6"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.3"
          />
          <Path
            d="M 61.5 3 Q 63.8 6.5 60.5 10.2"
            fill="none"
            stroke="#111111"
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Left Ear Cup with Hatching */}
          <Path
            d="M 20 38.5 L 13.5 41 C 11.5 42 11 44 11 49 C 11 54 11.5 56 13.5 57 L 20 59.5 Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <Path
            d="M 14 48 L 13 55 M 16.2 46.5 L 15 56.5 M 18.2 45 L 17.2 58"
            stroke="#111111"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.6"
          />

          {/* Right Ear Cup with Hatching */}
          <Path
            d="M 100 38.5 L 106.5 41 C 108.5 42 109 44 109 49 C 109 54 108.5 56 106.5 57 L 100 59.5 Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <Path
            d="M 102 42 L 103 57 M 104.2 43 L 105.2 56 M 106.5 45 L 107 54"
            stroke="#111111"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.6"
          />

          {/* Main Wide Boxy Rectangular Head */}
          <Rect
            x="20"
            y="25"
            width="80"
            height="44"
            rx="2.5"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.7"
          />

          {/* Fine Pen Hatching Along Head Edges (Matching Sketch) */}
          {/* Top-left head shading */}
          <Path
            d="M 23.5 25.5 L 20.5 31 M 26.5 25.5 L 21 35.5 M 29.5 25.5 L 22 39"
            stroke="#111111"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.55"
          />
          {/* Bottom-left head shading */}
          <Path
            d="M 22.5 57 L 21 67.5 M 25.5 58.5 L 23.5 68.5 M 28.5 60 L 26.5 68.5 M 31.5 61.5 L 29.5 68.5 M 34.5 63 L 33 68.5 M 37.5 64.5 L 36 68.5"
            stroke="#111111"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.6"
          />
          {/* Right head edge shading */}
          <Path
            d="M 94 29 L 97 38 M 95 45 L 98.5 56 M 93 54 L 97.5 67 M 90 58 L 94 68.5 M 87 62 L 90.5 68.5"
            stroke="#111111"
            strokeWidth="1.05"
            strokeLinecap="round"
            opacity="0.65"
          />

          {/* ============================================================= */}
          {/* HUGE ROUND INK-BLACK EYES DIRECTLY ON HEAD FACE               */}
          {/* ============================================================= */}
          {renderSketchEyes(activeMood, blinkState)}
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

function renderSketchEyes(mood: MascotMood, blinking: boolean) {
  if (mood === 'sleep' || blinking) {
    return (
      <>
        {/* Closed sketched ink eyelids */}
        <Path
          d="M 29 48 Q 42.5 56 56 48"
          fill="none"
          stroke="#111111"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <Path
          d="M 64 48 Q 77.5 56 91 48"
          fill="none"
          stroke="#111111"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Tiny sketch lash ticks */}
        <Path
          d="M 35 52 L 33.5 55.5 M 42.5 53.5 L 42.5 57 M 50 52 L 51.5 55.5"
          stroke="#111111"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <Path
          d="M 70 52 L 68.5 55.5 M 77.5 53.5 L 77.5 57 M 85 52 L 86.5 55.5"
          stroke="#111111"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </>
    );
  }

  // Offset inner white pupil position slightly based on mood while keeping the exact big black sketch eyes
  const pupilOffsetX = mood === 'thinking' ? 1.8 : 0;
  const pupilOffsetY = mood === 'thinking' ? -1.5 : mood === 'happy' ? -0.8 : 0;
  const pupilRadius = mood === 'happy' ? 5.3 : mood === 'focus' ? 3.8 : 4.7;

  return (
    <>
      {/* Left Giant Solid Black Eye Circle */}
      <Circle
        cx="42.5"
        cy="47.5"
        r="14.2"
        fill="#111111"
      />
      {/* Left Eye Main Off-Center White Circle Highlight */}
      <Circle
        cx={41.2 + pupilOffsetX}
        cy={46.2 + pupilOffsetY}
        r={pupilRadius}
        fill="#FFFFFF"
      />
      {/* Left Eye Small Secondary White Speck at Bottom-Left */}
      <Circle
        cx="38.2"
        cy="55.8"
        r="1.45"
        fill="#FFFFFF"
      />

      {/* Right Giant Solid Black Eye Circle */}
      <Circle
        cx="77.5"
        cy="47.5"
        r="14.2"
        fill="#111111"
      />
      {/* Right Eye Main Off-Center White Circle Highlight */}
      <Circle
        cx={76.2 + pupilOffsetX}
        cy={46.2 + pupilOffsetY}
        r={pupilRadius}
        fill="#FFFFFF"
      />
      {/* Right Eye Small Secondary White Speck at Bottom-Left */}
      <Circle
        cx="73.2"
        cy="55.8"
        r="1.45"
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
});
