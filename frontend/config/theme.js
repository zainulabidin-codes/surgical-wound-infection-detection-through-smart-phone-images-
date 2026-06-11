const COLORS = {
  background: '#1C1C1C',
  surface: '#262626',
  surfaceAlt: '#2E2E2E',
  lime: '#A8E63C',
  limeDim: '#8DC82E',
  limeMutedBg: '#192510',
  orange: '#F5821F',
  orangeMutedBg: '#2A1500',
  text: '#FFFFFF',
  textMuted: '#888888',
  textSoft: '#555555',
  border: 'rgba(168, 230, 60, 0.12)',
  ghost: 'rgba(168, 230, 60, 0.10)',
  successBorder: 'rgba(168, 230, 60, 0.24)',
  alertBg: '#2A1500',
  black: '#111111',
};

const TYPOGRAPHY = {
  font: {
    display: 'Manrope',
    body: 'Inter',
  },
  weight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
  size: {
    xs: 10,
    sm: 11,
    md: 13,
    base: 14,
    lg: 15,
    xl: 16,
    xxl: 20,
    hero: 36,
    title: 42,
  },
  tracking: {
    tight: -0.8,
    wide: 2,
    wider: 2.2,
    button: 0.84,
    caps: 1.6,
  },
};

export { COLORS, TYPOGRAPHY };
