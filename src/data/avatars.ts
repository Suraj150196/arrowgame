export interface AvatarDef {
  id: string;
  name: string;
  title: string;
  price: number; // 0 = free
  bgStart: string;
  bgEnd: string;
  accent: string;
  kind: 'emblem' | 'portrait';
}

export const AVATARS: AvatarDef[] = [
  {
    id: 'arrow_scout',
    name: 'Arrow Scout',
    title: 'Free Starter',
    price: 0,
    bgStart: '#0F172A',
    bgEnd: '#1E293B',
    accent: '#38BDF8',
    kind: 'emblem',
  },
  {
    id: 'prism_pilot',
    name: 'Prism Pilot',
    title: 'Free Starter',
    price: 0,
    bgStart: '#1E1B4B',
    bgEnd: '#312E81',
    accent: '#A78BFA',
    kind: 'emblem',
  },
  {
    id: 'marcus_pro',
    name: 'Marcus',
    title: 'Tactical Strategist',
    price: 150,
    bgStart: '#E2E8F0',
    bgEnd: '#CBD5E1',
    accent: '#38BDF8',
    kind: 'portrait',
  },
  {
    id: 'elena_ace',
    name: 'Elena',
    title: 'Logic Architect',
    price: 200,
    bgStart: '#E2E8F0',
    bgEnd: '#CBD5E1',
    accent: '#34D399',
    kind: 'portrait',
  },
  {
    id: 'devon_sage',
    name: 'Devon',
    title: 'Grid Master',
    price: 250,
    bgStart: '#E2E8F0',
    bgEnd: '#CBD5E1',
    accent: '#FBBF24',
    kind: 'portrait',
  },
  {
    id: 'aria_blaze',
    name: 'Aria',
    title: 'Speed Solver',
    price: 350,
    bgStart: '#E2E8F0',
    bgEnd: '#CBD5E1',
    accent: '#FB7185',
    kind: 'portrait',
  },
  {
    id: 'kenji_zen',
    name: 'Kenji',
    title: 'Grand Tactician',
    price: 450,
    bgStart: '#E2E8F0',
    bgEnd: '#CBD5E1',
    accent: '#818CF8',
    kind: 'portrait',
  },
  {
    id: 'zoe_nova',
    name: 'Zoe',
    title: 'Apex Challenger',
    price: 600,
    bgStart: '#E2E8F0',
    bgEnd: '#CBD5E1',
    accent: '#22D3EE',
    kind: 'portrait',
  },
];

export const DEFAULT_FREE_AVATARS = AVATARS.filter((a) => a.price === 0).map((a) => a.id);

export function getAvatarById(id: string | undefined): AvatarDef {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0];
}
