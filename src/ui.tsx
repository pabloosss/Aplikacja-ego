import React from 'react';
import { Pressable, StyleSheet, Text, View, type TextProps } from 'react-native';
import { Icon, type IconName } from './Art';

export const ink = '#103D34',
  paper = '#FAF5E8',
  white = '#FFFDF8',
  purple = '#176450',
  lime = '#FFCF44';
export const accents = [
  '#FFAC98',
  '#C2B2FF',
  '#95E2D4',
  '#FFE17E',
  '#FFA9DA',
  '#A4CFFF',
  '#CBF57B',
  '#FFC177',
];
export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  gap: { gap: 10 },
  grow: { flex: 1 },
  text: { fontFamily: 'DM', fontSize: 16, lineHeight: 22, color: ink },
  bold: { fontFamily: 'Bold' },
  sub: { fontSize: 14, lineHeight: 20, color: '#536660' },
  center: { textAlign: 'center' },
  h1: { fontFamily: 'Display', fontSize: 26, lineHeight: 33, letterSpacing: -1.1 },
  h2: { fontFamily: 'Display', fontSize: 18, lineHeight: 25, letterSpacing: -0.55 },
  label: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: 'Bold',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  panel: {
    borderRadius: 14,
    padding: 16,
    backgroundColor: white,
    borderWidth: 1,
    borderColor: '#D7D6C9',
    gap: 12,
  },
  input: {
    minWidth: 0,
    color: ink,
    fontFamily: 'DM',
    fontSize: 16,
    minHeight: 48,
    borderColor: '#BFC9C0',
    borderWidth: 1.3,
    backgroundColor: white,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  btn: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderColor: ink,
    borderWidth: 1.8,
    gap: 8,
  },
  shadow: { backgroundColor: ink, paddingBottom: 2, borderRadius: 12 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.6,
    borderColor: ink,
    backgroundColor: white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.4,
    borderColor: ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    maxWidth: '100%',
  },
  notice: { backgroundColor: '#E2EDE3', borderRadius: 14, padding: 12 },
  error: { backgroundColor: '#FFDCD5', borderRadius: 14, padding: 12 },
  bar: { height: 7, backgroundColor: '#E2DCE8', borderRadius: 5, overflow: 'hidden' },
  pop: {
    borderWidth: 1.8,
    borderColor: ink,
    borderRadius: 22,
    padding: 18,
    gap: 12,
    backgroundColor: '#FFE2A5',
  },
});
export function T({ style, ...props }: TextProps) {
  return <Text {...props} style={[s.text, style]} />;
}
export function Btn({
  label,
  icon,
  action,
  kind = 'dark',
  disabled = false,
}: {
  label: string;
  icon?: IconName;
  action: () => void;
  kind?: 'dark' | 'lime' | 'light' | 'plain';
  disabled?: boolean;
}) {
  const color = kind === 'dark' ? paper : ink;
  const bg = { dark: ink, light: white, lime, plain: 'transparent' }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={action}
      style={({ pressed }) => [
        kind === 'lime' && s.shadow,
        { opacity: disabled ? 0.48 : pressed ? 0.78 : 1 },
      ]}
    >
      <View
        style={[
          s.btn,
          { backgroundColor: bg },
          kind === 'plain' && { borderWidth: 0, minHeight: 45, paddingVertical: 5, paddingHorizontal: 2 },
        ]}
      >
        <T style={[s.bold, s.center, { color, flexShrink: 1, fontSize: 17 }]}>{label}</T>
        {icon && <Icon name={icon} color={color} />}
      </View>
    </Pressable>
  );
}
export function CircleButton({
  label,
  name,
  action,
}: {
  label: string;
  name: IconName;
  action: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={action}
      style={({ pressed }) => [s.icon, pressed && { opacity: 0.62 }]}
    >
      <Icon name={name} />
    </Pressable>
  );
}
export function Chip({
  label,
  on,
  action,
  disabled = false,
  flex = false,
}: {
  label: string;
  on: boolean;
  action: () => void;
  disabled?: boolean;
  flex?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on, disabled }}
      disabled={disabled}
      onPress={action}
      style={({ pressed }) => [
        s.chip,
        { backgroundColor: on ? ink : white, opacity: disabled ? 0.38 : pressed ? 0.7 : 1 },
        flex && s.grow,
      ]}
    >
      <T style={[s.bold, s.center, { color: on ? paper : ink, flexShrink: 1 }]}>{label}</T>
    </Pressable>
  );
}
export function Header({ title, back }: { title: string; back: () => void }) {
  return (
    <View style={s.row}>
      <CircleButton name="back" label="Wróć" action={back} />
      <T style={[s.h2, s.grow]}>{title}</T>
    </View>
  );
}
export function Badge({ i, text }: { i: number; text: string }) {
  return (
    <View style={[s.icon, { backgroundColor: accents[i % accents.length], width: 37, height: 37 }]}>
      <T style={s.bold}>{text}</T>
    </View>
  );
}
export function Message({ error = false, text }: { error?: boolean; text: string }) {
  if (!text) return null;
  return (
    <View accessibilityLiveRegion="polite" style={error ? s.error : s.notice}>
      <T style={{ fontSize: 15 }}>{text}</T>
    </View>
  );
}
