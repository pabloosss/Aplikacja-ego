import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

type Mode = 'bets' | 'ally' | 'bluff' | 'who' | 'quick' | 'duo' | 'majority';

const ink = '#211835';
const cream = '#FFFAEB';
const lime = '#DAF857';
const coral = '#FF988B';
const gold = '#FFCF44';
const mint = '#85E1CD';
const lilac = '#BCABFF';

function Sticker({ d, color }: { d: string; color: string }) {
  return (
    <G>
      <Path d={d} transform="translate(2.5 4)" fill={ink} />
      <Path d={d} fill={color} />
    </G>
  );
}

function Eyes({ x, y, look = 1 }: { x: number; y: number; look?: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      {[-6.5, 6.5].map((cx) => (
        <G key={cx}>
          <Ellipse cx={cx} rx={6.4} ry={9} fill={cream} strokeWidth={2} />
          <Ellipse cx={cx + look * 2} rx={3} ry={5} fill={ink} stroke="none" />
          <Circle cx={cx + look * 2 - 0.6} cy={-2} r={1.15} fill={cream} stroke="none" />
        </G>
      ))}
    </G>
  );
}

function Coins() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <G key={i} transform={`translate(${i === 1 ? -5 : 0} ${-12 * i})`}>
          <Path d="M37 67v11a28 10 0 0 0 56 0V67Z" fill={ink} />
          <Path d="M35 64v11a28 10 0 0 0 56 0V64Z" fill="#F78A3F" />
          <Path d="M70 73v9m12-11v8" strokeWidth={2.5} />
          <Ellipse cx={63} cy={64} rx={28} ry={10} fill={gold} />
        </G>
      ))}
      <G transform="rotate(-13 35 49)">
        <Circle cx={39} cy={53} r={30} fill={ink} />
        <Circle cx={35} cy={49} r={30} fill={gold} />
        <Circle cx={35} cy={49} r={23} strokeWidth={2} fill="#FFB337" />
        <Eyes x={35} y={45} />
        <Path d="M27 57q8 11 16 0" />
      </G>
      <Path d="M74 6l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" fill={cream} strokeWidth={2.5} />
    </>
  );
}

function Allies() {
  return (
    <>
      {[-1, 1].map((direction) => (
        <G key={direction} transform={`translate(${49 + 21 * direction} 55) rotate(${15 * direction})`}>
          <Rect x={-17} y={-23} width={39} height={55} rx={8} fill={ink} />
          <Rect x={-20} y={-27} width={39} height={55} rx={8} fill={direction < 0 ? coral : lime} />
          <Eyes x={0} y={-3} look={-direction} />
          <Path d="M-6 10q6 8 12 0" />
        </G>
      ))}
      <Path d="M48 5l4 10 10-1-7 8 4 9-11-5-9 6 2-10-7-7 10 1Z" fill={gold} strokeWidth={2.5} />
      <Path d="m22 13 5 5m47-7-5 5" />
    </>
  );
}

function Bluff() {
  return (
    <>
      <G transform="rotate(-11 40 49)">
        <Rect x={14} y={15} width={56} height={72} rx={10} fill={ink} />
        <Rect x={11} y={10} width={56} height={72} rx={10} fill={mint} />
        <Path d="M21 16l4 6-4 6-4-6Zm36 49 4 6-4 6-4-6Z" fill={ink} stroke="none" />
        <Eyes x={45} y={39} />
        <Path d="M32 24l9 3m9-2 7-3M35 59q4 5 12 0" />
      </G>
      <Path d="M49 49 84 39q9-2 10 5 1 7-8 8l-34 4" fill={coral} />
      <Path d="m77 25 3-7m4 12 6-4" />
    </>
  );
}

function Crown() {
  return (
    <G transform="rotate(-8 49 50)">
      <Sticker color={gold} d="M10 28 31 43 48 13 65 43 87 28 77 80Q49 87 20 80Z" />
      <Path d="M18 72Q49 78 79 72L77 80Q49 87 20 80Z" fill="#FF9148" strokeWidth={2.5} />
      <Circle cx={10} cy={28} r={6} fill={gold} />
      <Circle cx={48} cy={13} r={6} fill={gold} />
      <Circle cx={87} cy={28} r={6} fill={gold} />
      <Eyes x={49} y={50} look={-1} />
      <Path d="M40 62q10 3 18-1-7 16-18 1" fill={ink} strokeWidth={2} />
      <Path d="M28 54l5 5-5 5-5-5Zm42 0 5 5-5 5-5-5Z" fill={coral} strokeWidth={2} />
    </G>
  );
}

function Flash() {
  return (
    <>
      <Path d="M12 30h12M5 41h12m63 18h13M73 70h10" strokeWidth={4} />
      <Sticker color={lime} d="M44 7 78 7 62 32 86 32 32 91 40 59 12 59Z" />
      <G transform="rotate(10 49 40)">
        <Eyes x={49} y={40} />
        <Path d="M43 52q6 7 13-1" />
      </G>
    </>
  );
}

function Duo() {
  const heart = 'M0 26C-8 17-28 4-28-10-28-27-9-30 0-19 10-30 28-27 28-10 28 4 7 18 0 26Z';
  return (
    <>
      <G transform="translate(31 40) rotate(-13)">
        <Sticker color={coral} d={heart} />
        <Eyes x={-2} y={-6} />
        <Path d="M-9 6q6 9 13 0" />
      </G>
      <G transform="translate(64 61) rotate(12)">
        <Sticker color="#FFACDD" d={heart} />
        <Eyes x={0} y={-6} look={-1} />
        <Path d="M-6 6q6 9 12 0" />
      </G>
      <Path d="M73 26C50 15 68 1 74 12 86 3 90 18 73 26Z" fill={coral} strokeWidth={2.6} />
    </>
  );
}

function Majority() {
  return (
    <>
      <G transform="rotate(-9 30 33)">
        <Sticker
          color={lilac}
          d="M17 11H44Q56 11 56 23V38Q56 49 44 49H30L15 60 17 49Q6 48 6 37V22Q6 11 17 11Z"
        />
        <Eyes x={28} y={29} />
      </G>
      <G transform="rotate(11 71 39)">
        <Sticker
          color={mint}
          d="M58 19H80Q91 19 91 31V45Q91 55 82 56L85 66 71 56H58Q47 56 47 44V31Q47 19 58 19Z"
        />
        <Path d="M57 37q4-9 9 0m6 0q5-9 10 0" />
      </G>
      <Sticker
        color={lime}
        d="M32 41H62Q74 41 74 53V67Q74 78 62 78H52L37 91 38 78H32Q20 78 20 67V53Q20 41 32 41Z"
      />
      <Eyes x={47} y={56} />
      <Path d="M40 68q7 8 14 0" />
    </>
  );
}

const pictures = {
  bets: Coins,
  ally: Allies,
  bluff: Bluff,
  who: Crown,
  quick: Flash,
  duo: Duo,
  majority: Majority,
};

export function ModeArt({ mode, size = 70 }: { mode: Mode; size?: number }) {
  const Picture = pictures[mode];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <G stroke={ink} strokeWidth={3.2} strokeLinejoin="round" strokeLinecap="round" fill="none">
        <Picture />
      </G>
    </Svg>
  );
}
