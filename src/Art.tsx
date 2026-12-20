import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

const ink = '#211835',
  paper = '#FFFAEB',
  lime = '#DAF857',
  pink = '#FF988B';

const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  close: 'M6 6l12 12M6 18 18 6',
  plus: 'M12 5v14M5 12h14',
  check: 'M4 12l5 5L20 6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12 12 14m0 3h.01',
  cards: 'M10 5h9q2 0 2 2v13q0 2-2 2h-9q-2 0-2-2V7q0-2 2-2ZM5 18 2 5l12-3m.5 9v5M12 13.5h5',
  lock: 'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM7 10V7a5 5 0 1 1 10 0v3M12 14v3',
  coin: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 7l4 5-4 5-4-5Z',
  sync: 'M21 11a9 9 0 0 0-16-5L3 9m0-6v6h6M3 13a9 9 0 0 0 16 5l2-3m0 6v-6h-6',
  people:
    'M2 20v-1a6 6 0 0 1 12 0v1M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM16 4a3.5 3.5 0 0 1 0 7m1 3q5 1 5 6',
  phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Zm4 16h2',
};
export type IconName = keyof typeof paths;
export function Icon({
  name,
  size = 20,
  color = ink,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={paths[name]}
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function Eye({ x, look = 1 }: { x: number; look?: number }) {
  return (
    <G>
      <Ellipse cx={x} cy={63} rx={13} ry={19} fill={paper} stroke={ink} strokeWidth={2.3} />
      <Ellipse cx={x + look * 4} cy={64} rx={6} ry={10} fill={ink} />
      <Circle cx={x + look * 4 - 1} cy={60} r={2} fill={paper} />
    </G>
  );
}
function Buddy({
  transform,
  color,
  wink = false,
}: {
  transform: string;
  color: string;
  wink?: boolean;
}) {
  return (
    <G transform={transform}>
      <Rect x={3} y={5} width={110} height={143} rx={15} fill={ink} />
      <Rect width={110} height={143} rx={15} fill={color} stroke={ink} strokeWidth={3} />
      <Path d="M17 11l6 9-6 9-6-9zm76 103 6 9-6 9-6-9Z" fill={ink} />
      <Eye x={40} look={wink ? -1 : 1} />
      {wink ? (
        <Path d="M60 64q10-14 21-1" fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round" />
      ) : (
        <Eye x={67} />
      )}
      <Path
        d={wink ? 'M41 90q13 14 29-1' : 'M37 89q17 4 35-2c-1 24-30 27-35 2Z'}
        fill={wink ? 'none' : ink}
        stroke={ink}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      {!wink && <Path d="M45 101q9-9 19-1-8 9-19 1" fill={pink} />}
      <Path
        d="m22 80-3 5m10-4-3 5m55-6-3 5m10-4-3 5"
        stroke={ink}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </G>
  );
}
export function Art({ compact = false }: { compact?: boolean }) {
  return (
    <Svg width="100%" height={compact ? 138 : 218} viewBox="0 0 348 220">
      <Ellipse cx={174} cy={196} rx={121} ry={9} fill="#281B4C" opacity={0.19} />
      <G stroke={ink} strokeWidth={2.5} strokeLinejoin="round">
        <Path d="M41 36l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z" fill={lime} />
        <Path d="M295 22l3 11 11 4-11 4-3 11-4-11-10-4 10-4Z" fill={paper} />
        <Path d="M32 132l4 10 9 4-9 3-4 11-3-11-10-3 10-4Z" fill={pink} />
        <Path
          d="M157 22l-5-12m16 13 7-13m122 79 16-6M51 91l-16-6"
          strokeWidth={4}
          strokeLinecap="round"
        />
      </G>
      <Buddy transform="translate(53 60) rotate(-17 55 71)" color={pink} />
      <Buddy transform="translate(172 34) rotate(13 55 71)" color={lime} wink />
      <G transform="translate(264 158) rotate(24)" stroke={ink} strokeWidth={3}>
        <Circle cx={4} cy={6} r={31} fill="#F38738" />
        <Circle r={31} fill="#FFCD4A" />
        <Circle r={23} strokeWidth={2} fill="#FFB835" />
        <Path d="M0-15 10 0 0 15-10 0Z" fill={paper} strokeWidth={2.4} />
      </G>
    </Svg>
  );
}
