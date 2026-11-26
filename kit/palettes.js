// Palettes prêtes. Rôles : bg fond, fg texte, primary joueur, secondary bonus,
// accent effets, danger ennemis, muted décor.
export const palettes = {
  sunset: { bg: '#2b1d3a', fg: '#fff4e6', primary: '#ff7a59', secondary: '#ffc15e', accent: '#5ee6c4', danger: '#ff3d6e', muted: '#4a3563' },
  ocean: { bg: '#0f2638', fg: '#eaf6ff', primary: '#3fc1e0', secondary: '#ffd166', accent: '#ef8354', danger: '#ff4d6d', muted: '#1f4460' },
  forest: { bg: '#1e2a22', fg: '#f1f0e1', primary: '#f2c14e', secondary: '#8fc56f', accent: '#e07a5f', danger: '#d64545', muted: '#3a4d3e' },
  candy: { bg: '#fff1f6', fg: '#3a2340', primary: '#ff6fa8', secondary: '#ffb627', accent: '#7ad3ff', danger: '#e63946', muted: '#f3d3e2' },
  retro: { bg: '#1a1c2c', fg: '#f4f4f4', primary: '#41a6f6', secondary: '#ffcd75', accent: '#38b764', danger: '#b13e53', muted: '#333c57' },
  mono: { bg: '#111214', fg: '#f2f2f2', primary: '#f2f2f2', secondary: '#ffcc00', accent: '#9a9a9a', danger: '#ff4040', muted: '#2a2b2f' },
  desert: { bg: '#f4e3c3', fg: '#3b2a1e', primary: '#2a9d8f', secondary: '#e9c46a', accent: '#f4a261', danger: '#c8553d', muted: '#e2c99a' },
  neon: { bg: '#0b0a1a', fg: '#e8e8ff', primary: '#00f0ff', secondary: '#f9f871', accent: '#b967ff', danger: '#ff2a6d', muted: '#1c1a3a' },
};

// Pose les couleurs en variables CSS (--bg, --primary...) et renvoie la palette.
export function applyPalette(p) {
  const s = document.documentElement.style;
  for (const [k, v] of Object.entries(p)) if (typeof v === 'string' && v.startsWith('#')) s.setProperty(`--${k}`, v);
  return p;
}
