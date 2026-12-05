export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  icon: string;
  target: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_escape',
    title: 'First Escape',
    description: 'Complete your very first Arrow Escape level.',
    rewardCoins: 25,
    icon: '🚀',
    target: 1,
  },
  {
    id: 'perfectionist_10',
    title: 'Precision Tactician',
    description: 'Earn 3 stars on 10 different levels.',
    rewardCoins: 100,
    icon: '⭐',
    target: 10,
  },
  {
    id: 'chapter_1_clear',
    title: 'Neon Graduate',
    description: 'Complete all 100 levels in Chapter 1.',
    rewardCoins: 250,
    icon: '💠',
    target: 100,
  },
  {
    id: 'chapter_2_clear',
    title: 'Crystal Pathfinder',
    description: 'Complete all 100 levels in Chapter 2.',
    rewardCoins: 350,
    icon: '💎',
    target: 200,
  },
  {
    id: 'chapter_3_clear',
    title: 'Labyrinth Master',
    description: 'Complete all 100 levels in Chapter 3.',
    rewardCoins: 500,
    icon: '🏆',
    target: 300,
  },
  {
    id: 'chapter_4_clear',
    title: 'Matrix Breaker',
    description: 'Complete all 100 levels in Chapter 4.',
    rewardCoins: 750,
    icon: '🔥',
    target: 400,
  },
  {
    id: 'grandmaster_500',
    title: 'Arrow Grandmaster',
    description: 'Conquer all 500 levels of Arrow Escape Ultimate.',
    rewardCoins: 1500,
    icon: '👑',
    target: 500,
  },
  {
    id: 'daily_warrior',
    title: 'Daily Challenger',
    description: 'Complete 3 Daily Challenge puzzles.',
    rewardCoins: 150,
    icon: '📅',
    target: 3,
  },
  {
    id: 'collector',
    title: 'Style Collector',
    description: 'Unlock any new Board Theme or Arrow Skin.',
    rewardCoins: 100,
    icon: '🎨',
    target: 1,
  },
];
