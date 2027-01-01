export const colors = {
  bg: '#0E0D14',       // screen background
  surface: '#1C1A27',  // cards, rows, bottom bar
  raised: '#292637',   // text fields and cards inside a board column
  line: '#3A364B',     // soft borders and loading blocks
  text: '#F5F3FC',     // main text
  muted: '#A8A3BD',    // secondary text, only on bg, surface or raised
  primary: '#DCCFFB',  // primary button and active option, with ink text
  ink: '#17152B',      // text and marks on any light color
  white: '#FFFFFF',    // avatars and icon buttons on a project color
  doing: '#FFCF4A',    // "in progress" state
  error: '#FF9D8F',
} as const;

// Chosen when creating a project. Tints its card and its dashboard.
export const projectColors = {
  sky: '#BFE3F5',
  peach: '#FFD0C2',
  lilac: '#DCCFFB',
  mint: '#C5EBD3',
  lemon: '#FBE7A1',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { check: 9, pill: 10, field: 16, button: 18, row: 20, card: 28, sheet: 32, round: 999 } as const;

export const fonts = {
  title: 'BricolageGrotesque_700Bold',
  body: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  strong: 'Figtree_600SemiBold',
} as const;

export const type = {
  number: { fontFamily: fonts.title, fontSize: 92, lineHeight: 100 },  // dashboard percentage
  screen: { fontFamily: fonts.title, fontSize: 32, lineHeight: 38 },   // screen title
  header: { fontFamily: fonts.title, fontSize: 24, lineHeight: 30 },   // title next to a back button
  section: { fontFamily: fonts.title, fontSize: 20, lineHeight: 26 },
  item: { fontFamily: fonts.strong, fontSize: 16, lineHeight: 21 },    // task title
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  button: { fontFamily: fonts.strong, fontSize: 17, lineHeight: 22 },
  label: { fontFamily: fonts.strong, fontSize: 14, lineHeight: 20 },
  meta: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },      // dates and details
} as const;
