export interface BoardTheme {
  id: string;
  name: string;
  description: string;
  price: number; // 0 = unlocked by default
  bgTop: string;
  bgBottom: string;
  boardFill: number;
  boardBorder: number;
  cellFill: number;
  cellBorder: number;
  obstacleFill: number;
  obstacleAccent: number;
  glowColor: number;
}

export interface ArrowSkin {
  id: string;
  name: string;
  description: string;
  price: number;
  /** 8 distinct glossy color pairs [mainHex, highlightHex, shadowHex] */
  palette: Array<{ main: number; highlight: number; shadow: number; glow: number }>;
  style: 'glossy' | 'neon' | 'metallic' | 'gem' | 'snake' | 'spider' | 'scorpion';
}

export const FOREST_THEME_PRICE = 800;

export function hexNumToCss(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

export function hexNumToRgbTuple(n: number): string {
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `${r}, ${g}, ${b}`;
}

export function getThemeCssVars(theme: BoardTheme): Record<string, string> {
  const accentNum = theme.id === 'midnight_sapphire' ? 0xe4e4e7 : theme.obstacleAccent;
  return {
    '--bg-top': theme.bgTop,
    '--bg-bottom': theme.bgBottom,
    '--theme-accent': hexNumToCss(accentNum),
    '--theme-accent-rgb': hexNumToRgbTuple(accentNum),
    '--theme-glow': hexNumToCss(theme.glowColor),
    '--theme-glow-rgb': hexNumToRgbTuple(theme.glowColor),
    '--theme-surface-rgb': hexNumToRgbTuple(theme.boardFill),
    '--theme-border-rgb': hexNumToRgbTuple(theme.boardBorder),
    '--theme-glass-bg': `rgba(${hexNumToRgbTuple(theme.boardFill)}, 0.58)`,
    '--theme-glass-elevated': `rgba(${hexNumToRgbTuple(theme.cellFill)}, 0.68)`,
    '--theme-glass-border': `rgba(${hexNumToRgbTuple(accentNum)}, 0.2)`,
    '--theme-panel-bg': `rgba(${hexNumToRgbTuple(theme.boardFill)}, 0.9)`,
  };
}

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: 'midnight_sapphire',
    name: 'Obsidian Mono',
    description: 'Pure matte black monochrome board built to make colorful 3D arrows pop.',
    price: 0,
    bgTop: '#000000',
    bgBottom: '#09090B',
    boardFill: 0x09090b,
    boardBorder: 0x27272a,
    cellFill: 0x111115,
    cellBorder: 0x1f1f24,
    obstacleFill: 0x27272a,
    obstacleAccent: 0x71717a,
    glowColor: 0xffffff,
  },
  {
    id: 'obsidian_gold',
    name: 'Obsidian Gold',
    description: 'Luxurious carbon-black surface accented with warm 24k gold.',
    price: 250,
    bgTop: '#09090B',
    bgBottom: '#1C1917',
    boardFill: 0x141416,
    boardBorder: 0x785b28,
    cellFill: 0x1e1d20,
    cellBorder: 0x3a3222,
    obstacleFill: 0x292524,
    obstacleAccent: 0xfbbf24,
    glowColor: 0xf59e0b,
  },
  {
    id: 'emerald_sanctum',
    name: 'Emerald Sanctum',
    description: 'Jade-infused twilight board with crisp mint grid lines.',
    price: 400,
    bgTop: '#041C16',
    bgBottom: '#0B3529',
    boardFill: 0x07261d,
    boardBorder: 0x15614a,
    cellFill: 0x0c3428,
    cellBorder: 0x195240,
    obstacleFill: 0x1e3a32,
    obstacleAccent: 0x34d399,
    glowColor: 0x10b981,
  },
  {
    id: 'cyber_amethyst',
    name: 'Cyber Amethyst',
    description: 'Electric violet synthwave grid with plasma highlights.',
    price: 600,
    bgTop: '#130724',
    bgBottom: '#250D44',
    boardFill: 0x190b2e,
    boardBorder: 0x6d28d9,
    cellFill: 0x231140,
    cellBorder: 0x4c1d95,
    obstacleFill: 0x311957,
    obstacleAccent: 0xc084fc,
    glowColor: 0xa855f7,
  },
  {
    id: 'forest_canopy',
    name: 'Forest Theme',
    description: 'Natural emerald woodland canopy with floating leaves & moss highlights.',
    price: FOREST_THEME_PRICE,
    bgTop: '#04140B',
    bgBottom: '#0B2B18',
    boardFill: 0x061f11,
    boardBorder: 0x15803d,
    cellFill: 0x0b2d1a,
    cellBorder: 0x166534,
    obstacleFill: 0x14532d,
    obstacleAccent: 0x4ade80,
    glowColor: 0x22c55e,
  },
  {
    id: 'ocean_abyss',
    name: 'Ocean Theme',
    description: 'Deep blue underwater trench with rising bubbles & coral aqua glow.',
    price: 1200,
    bgTop: '#03111E',
    bgBottom: '#072744',
    boardFill: 0x051a2e,
    boardBorder: 0x0284c7,
    cellFill: 0x092845,
    cellBorder: 0x0369a1,
    obstacleFill: 0x0c4a6e,
    obstacleAccent: 0x38bdf8,
    glowColor: 0x0ea5e9,
  },
  {
    id: 'volcano_magma',
    name: 'Volcano Theme',
    description: 'Dark volcanic charcoal veined with glowing lava & rising fire sparks.',
    price: 1400,
    bgTop: '#160604',
    bgBottom: '#2F0D07',
    boardFill: 0x1d0905,
    boardBorder: 0xea580c,
    cellFill: 0x290e09,
    cellBorder: 0x9a3412,
    obstacleFill: 0x431407,
    obstacleAccent: 0xfb923c,
    glowColor: 0xf97316,
  },
  {
    id: 'ice_kingdom',
    name: 'Ice Kingdom Theme',
    description: 'Frozen crystal kingdom with falling snowflakes & glacial rim light.',
    price: 1500,
    bgTop: '#061523',
    bgBottom: '#0F304D',
    boardFill: 0x0a2033,
    boardBorder: 0x67e8f9,
    cellFill: 0x102e47,
    cellBorder: 0x155e75,
    obstacleFill: 0x164e63,
    obstacleAccent: 0xa5f3fc,
    glowColor: 0x22d3ee,
  },
  {
    id: 'cosmic_galaxy',
    name: 'Galaxy Theme',
    description: 'Deep space nebula with twinkling stars, planets & cosmic radiance.',
    price: 1800,
    bgTop: '#080318',
    bgBottom: '#1B0A3E',
    boardFill: 0x100629,
    boardBorder: 0xc026d3,
    cellFill: 0x1a0b3d,
    cellBorder: 0x701a75,
    obstacleFill: 0x3b0764,
    obstacleAccent: 0xf0abfc,
    glowColor: 0xd946ef,
  },
];

export const ARROW_SKINS: ArrowSkin[] = [
  {
    id: 'prism_gloss',
    name: 'Prism Gloss',
    description: 'Signature 3D lacquered glass arrows with specular highlights.',
    price: 0,
    style: 'glossy',
    palette: [
      { main: 0xa78bfa, highlight: 0xddd6fe, shadow: 0x5b21b6, glow: 0xc4b5fd }, // Lavender Purple
      { main: 0xf472b6, highlight: 0xfbcfe8, shadow: 0x9d174d, glow: 0xf9a8d4 }, // Coral Pink
      { main: 0x60a5fa, highlight: 0xbfdbfe, shadow: 0x1d4ed8, glow: 0x93c5fd }, // Sky Blue
      { main: 0xfbbf24, highlight: 0xfef08a, shadow: 0xb45309, glow: 0xfde047 }, // Warm Gold
      { main: 0x4ade80, highlight: 0xbbf7d0, shadow: 0x15803d, glow: 0x86efac }, // Mint Green
      { main: 0x38bdf8, highlight: 0xbae6fd, shadow: 0x0369a1, glow: 0x7dd3fc }, // Cyan
      { main: 0xfb7185, highlight: 0xfecdd3, shadow: 0xbe123c, glow: 0xfda4af }, // Rose
      { main: 0xc084fc, highlight: 0xf3e8ff, shadow: 0x6b21a8, glow: 0xd8b4fe }, // Violet
    ],
  },
  {
    id: 'cyber_neon',
    name: 'Cyber Neon',
    description: 'High-contrast luminous tubes with vibrant outer aura.',
    price: 300,
    style: 'neon',
    palette: [
      { main: 0x00f0ff, highlight: 0xb8ffff, shadow: 0x007b8a, glow: 0x00f0ff },
      { main: 0x39ff14, highlight: 0xc9ffbd, shadow: 0x178004, glow: 0x39ff14 },
      { main: 0xff007f, highlight: 0xffb3d9, shadow: 0x8a0045, glow: 0xff007f },
      { main: 0xffe600, highlight: 0xfff7ad, shadow: 0x948500, glow: 0xffe600 },
      { main: 0xbf00ff, highlight: 0xebb3ff, shadow: 0x610085, glow: 0xbf00ff },
      { main: 0xff5e00, highlight: 0xffcaa8, shadow: 0x8f3400, glow: 0xff5e00 },
      { main: 0x00ffaa, highlight: 0xb5ffe6, shadow: 0x008055, glow: 0x00ffaa },
      { main: 0x4d79ff, highlight: 0xc2d1ff, shadow: 0x1a3b9e, glow: 0x4d79ff },
    ],
  },
  {
    id: 'royal_metallic',
    name: 'Royal Metallic',
    description: 'Brushed titanium, rose gold, bronze, and platinum finishes.',
    price: 500,
    style: 'metallic',
    palette: [
      { main: 0xd4af37, highlight: 0xfcf6ba, shadow: 0x8a6d1c, glow: 0xfbbf24 },
      { main: 0x94a3b8, highlight: 0xf1f5f9, shadow: 0x475569, glow: 0xcbd5e1 },
      { main: 0xe07a5f, highlight: 0xfbc4ab, shadow: 0x8f3d28, glow: 0xf4a261 },
      { main: 0x60a5fa, highlight: 0xdbeafe, shadow: 0x1e40af, glow: 0x93c5fd },
      { main: 0xc084fc, highlight: 0xf3e8ff, shadow: 0x6b21a8, glow: 0xd8b4fe },
      { main: 0x2dd4bf, highlight: 0xccfbf1, shadow: 0x115e59, glow: 0x5eead4 },
      { main: 0xfb7185, highlight: 0xffe4e6, shadow: 0x9f1239, glow: 0xfda4af },
      { main: 0xa3e635, highlight: 0xecfccb, shadow: 0x3f6212, glow: 0xbef264 },
    ],
  },
  {
    id: 'snake_viper',
    name: 'Viper Snake (Premium)',
    description: 'Slithering serpent arrows with forked tongues & live snake hiss audio.',
    price: 2000,
    style: 'snake',
    palette: [
      { main: 0x10b981, highlight: 0x6ee7b7, shadow: 0x064e3b, glow: 0x34d399 },
      { main: 0x84cc16, highlight: 0xd9f99d, shadow: 0x365314, glow: 0xa3e635 },
      { main: 0xf59e0b, highlight: 0xfde68a, shadow: 0x78350f, glow: 0xfbbf24 },
      { main: 0x14b8a6, highlight: 0x99f6e4, shadow: 0x134e4a, glow: 0x2dd4bf },
      { main: 0xec4899, highlight: 0xfbcfe8, shadow: 0x831843, glow: 0xf472b6 },
      { main: 0x06b6d4, highlight: 0xa5f3fc, shadow: 0x164e63, glow: 0x22d3ee },
      { main: 0xf97316, highlight: 0xfed7aa, shadow: 0x7c2d12, glow: 0xfb923c },
      { main: 0xa855f7, highlight: 0xe9d5ff, shadow: 0x581c87, glow: 0xc084fc },
    ],
  },
  {
    id: 'spider_widow',
    name: 'Shadow Spider (Premium)',
    description: 'Eight-legged arachnid arrows with fang heads & scurry sound FX.',
    price: 2000,
    style: 'spider',
    palette: [
      { main: 0xe11d48, highlight: 0xfda4af, shadow: 0x881337, glow: 0xfb7185 },
      { main: 0x9333ea, highlight: 0xd8b4fe, shadow: 0x4c1d95, glow: 0xa855f7 },
      { main: 0x64748b, highlight: 0xe2e8f0, shadow: 0x1e293b, glow: 0x94a3b8 },
      { main: 0xd97706, highlight: 0xfde68a, shadow: 0x78350f, glow: 0xf59e0b },
      { main: 0x0ea5e9, highlight: 0xbae6fd, shadow: 0x0c4a6e, glow: 0x38bdf8 },
      { main: 0x10b981, highlight: 0xa7f3d0, shadow: 0x064e3b, glow: 0x34d399 },
      { main: 0xf43f5e, highlight: 0xffcdd2, shadow: 0x881337, glow: 0xfb7185 },
      { main: 0x8b5cf6, highlight: 0xddd6fe, shadow: 0x4c1d95, glow: 0xa78bfa },
    ],
  },
  {
    id: 'scorpion_sting',
    name: 'Desert Scorpion (Premium)',
    description: 'Armored scorpion arrows with pincers, stinger tail & snap audio.',
    price: 2000,
    style: 'scorpion',
    palette: [
      { main: 0xf59e0b, highlight: 0xfef08a, shadow: 0x78350f, glow: 0xfbbf24 },
      { main: 0xef4444, highlight: 0xfecaca, shadow: 0x7f1d1d, glow: 0xf87171 },
      { main: 0x06b6d4, highlight: 0xa5f3fc, shadow: 0x164e63, glow: 0x22d3ee },
      { main: 0xa855f7, highlight: 0xe9d5ff, shadow: 0x581c87, glow: 0xc084fc },
      { main: 0x22c55e, highlight: 0xbbf7d0, shadow: 0x14532d, glow: 0x4ade80 },
      { main: 0xf97316, highlight: 0xfed7aa, shadow: 0x7c2d12, glow: 0xfb923c },
      { main: 0xec4899, highlight: 0xfbcfe8, shadow: 0x831843, glow: 0xf472b6 },
      { main: 0x3b82f6, highlight: 0xbfdbfe, shadow: 0x1e3a8a, glow: 0x60a5fa },
    ],
  },
];
