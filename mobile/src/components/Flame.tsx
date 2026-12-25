import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

/**
 * Hand-drawn flame in a 40 x 46 box (outer body, yellow inner tongue, pale core).
 * Drawing it as SVG keeps it crisp on every phone and on the web preview,
 * where color emoji fonts are not guaranteed.
 */
const OUTER_PATH =
  'M21 1.5 C22.5 9 31 13 33.5 22.5 C36 31.5 30 42 20.5 44.5 C11 46.5 3.5 39 3.5 29.5 C3.5 22 8 17 11 12 C12 16 14.5 17.5 16 14.5 C17.5 10.5 18 6 21 1.5 Z';
const INNER_PATH =
  'M20 22 C22.5 26.5 27 30 26 35.5 C25 40 21.5 42.5 18.5 41.5 C14.5 40.5 12 36.5 12.5 32 C13 28.5 16 26 16.5 22.5 C17.5 25 19 25 20 22 Z';
const CORE_PATH =
  'M19.5 30.5 C21 33 23 34.5 22.5 37 C22 39.5 20 40.8 18.2 40 C16 39.2 14.8 37 15.2 34.8 C15.6 32.8 17.2 31.5 17.6 29.8 C18.2 31 19 31.5 19.5 30.5 Z';

/** React's useId can contain ":" — strip it so it is safe inside url(#id). */
function useSvgId(prefix: string): string {
  return `${prefix}${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
}

function FlameDefs({ uid }: { uid: string }) {
  return (
    <Defs>
      <LinearGradient id={`${uid}o`} x1="20" y1="2" x2="20" y2="45" gradientUnits="userSpaceOnUse">
        <Stop offset="0" stopColor="#FFC247" />
        <Stop offset="0.42" stopColor="#FF8C1E" />
        <Stop offset="1" stopColor="#F2551C" />
      </LinearGradient>
      <LinearGradient id={`${uid}i`} x1="19" y1="22" x2="19" y2="42" gradientUnits="userSpaceOnUse">
        <Stop offset="0" stopColor="#FFE680" />
        <Stop offset="1" stopColor="#FFC02E" />
      </LinearGradient>
    </Defs>
  );
}

/** Small flame for the week strip. */
export function Flame({ width = 25 }: { width?: number }) {
  const uid = useSvgId('fl');
  const height = Math.round((width * 46) / 40);

  return (
    <Svg width={width} height={height} viewBox="0 0 40 46">
      <FlameDefs uid={uid} />
      <Path d={OUTER_PATH} fill={`url(#${uid}o)`} />
      <Path d={INNER_PATH} fill={`url(#${uid}i)`} />
      <Path d={CORE_PATH} fill="#FFF0A8" opacity={0.85} />
    </Svg>
  );
}

type StreakFlameProps = {
  streak: number;
  width?: number;
};

/**
 * The hero flame from the Streak reference: a soft warm glow, the flame and
 * the current streak number in bold black with a thick white outline.
 */
export function StreakFlame({ streak, width = 150 }: StreakFlameProps) {
  const uid = useSvgId('sf');
  const label = String(streak);
  const fontSize = label.length >= 3 ? 50 : label.length === 2 ? 64 : 68;
  const height = Math.round((width * 172) / 160);

  return (
    <Svg width={width} height={height} viewBox="0 0 160 172">
      <Defs>
        <RadialGradient
          id={`${uid}g`}
          cx="80"
          cy="102"
          r="80"
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor="#EFE3D8" stopOpacity="0.95" />
          <Stop offset="0.55" stopColor="#F3ECE6" stopOpacity="0.6" />
          <Stop offset="1" stopColor="#FBFBFC" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id={`${uid}o`} x1="20" y1="2" x2="20" y2="45" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FFC247" />
          <Stop offset="0.42" stopColor="#FF8C1E" />
          <Stop offset="1" stopColor="#F2551C" />
        </LinearGradient>
        <LinearGradient id={`${uid}i`} x1="19" y1="22" x2="19" y2="42" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FFE680" />
          <Stop offset="1" stopColor="#FFC02E" />
        </LinearGradient>
      </Defs>

      <Circle cx="80" cy="102" r="80" fill={`url(#${uid}g)`} />

      <G transform="translate(24, 4) scale(2.8)">
        <Path d={OUTER_PATH} fill={`url(#${uid}o)`} />
        <Path d={INNER_PATH} fill={`url(#${uid}i)`} />
        <Path d={CORE_PATH} fill="#FFF0A8" opacity={0.85} />
      </G>

      {/* White outline first, then the ink fill on top. */}
      <SvgText
        x="80"
        y="153"
        textAnchor="middle"
        fontFamily="Inter_700Bold"
        fontSize={fontSize}
        letterSpacing={-2}
        fill="#FFFFFF"
        stroke="#FFFFFF"
        strokeWidth={11}
        strokeLinejoin="round"
      >
        {label}
      </SvgText>
      <SvgText
        x="80"
        y="153"
        textAnchor="middle"
        fontFamily="Inter_700Bold"
        fontSize={fontSize}
        letterSpacing={-2}
        fill="#151517"
      >
        {label}
      </SvgText>
    </Svg>
  );
}
