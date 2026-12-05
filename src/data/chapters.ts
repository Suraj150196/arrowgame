import { DifficultyTier } from '../engine/types';

export interface ChapterMeta {
  id: number;
  title: string;
  subtitle: string;
  difficulty: DifficultyTier;
  startLevel: number;
  endLevel: number;
  accentColor: string;
  gradient: string;
  description: string;
}

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 1,
    title: 'Neon Awakening',
    subtitle: 'Beginner',
    difficulty: 'Beginner',
    startLevel: 1,
    endLevel: 100,
    accentColor: '#38BDF8',
    gradient: 'linear-gradient(135deg, #0284C7 0%, #38BDF8 100%)',
    description: 'Master the fundamentals of directional flow on compact grids.',
  },
  {
    id: 2,
    title: 'Crystal Corridors',
    subtitle: 'Easy',
    difficulty: 'Easy',
    startLevel: 101,
    endLevel: 200,
    accentColor: '#34D399',
    gradient: 'linear-gradient(135deg, #059669 0%, #34D399 100%)',
    description: 'Navigate around stone blockers and bent L-shaped arrows.',
  },
  {
    id: 3,
    title: 'Amber Labyrinth',
    subtitle: 'Medium',
    difficulty: 'Medium',
    startLevel: 201,
    endLevel: 300,
    accentColor: '#FBBF24',
    gradient: 'linear-gradient(135deg, #D97706 0%, #FBBF24 100%)',
    description: 'Untangle multi-layered interlocking chains with tactical precision.',
  },
  {
    id: 4,
    title: 'Crimson Matrix',
    subtitle: 'Hard',
    difficulty: 'Hard',
    startLevel: 301,
    endLevel: 400,
    accentColor: '#FB7185',
    gradient: 'linear-gradient(135deg, #E11D48 0%, #FB7185 100%)',
    description: 'Dense boards with tight corridors and deceptive exit orders.',
  },
  {
    id: 5,
    title: 'Astral Citadel',
    subtitle: 'Expert',
    difficulty: 'Expert',
    startLevel: 401,
    endLevel: 500,
    accentColor: '#A78BFA',
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #A78BFA 100%)',
    description: 'Grandmaster 9x9 puzzles demanding deep lookahead and mastery.',
  },
];
