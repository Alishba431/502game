// theme.js — one place for colours, spacing and fonts so every screen looks consistent.
export const colors = {
  bg: '#0B2E35', // deep teal background
  bgDeep: '#071F24',
  felt: '#11505A', // the "table"
  feltEdge: '#1C6B76',
  panel: '#123C45',
  panelLight: '#1A4C56',
  accent: '#FFB547', // amber — primary actions, current turn
  accentDark: '#E08F12',
  mint: '#5EE6C0', // positive / playable
  danger: '#FF6B6B', // penalties, elimination
  text: '#F4F1E8',
  textDim: '#A9C2C4',
  card: '#FFF8EC',
  cardEdge: '#E8DCC4',
  red: '#D7263D',
  black: '#1D2B36',
  back1: '#6C4AB6', // card back
  back2: '#8D72E1',
};

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const font = {
  title: { fontSize: 34, fontWeight: '900', letterSpacing: 1 },
  h2: { fontSize: 20, fontWeight: '800' },
  body: { fontSize: 15, fontWeight: '500' },
  small: { fontSize: 12, fontWeight: '600' },
};
