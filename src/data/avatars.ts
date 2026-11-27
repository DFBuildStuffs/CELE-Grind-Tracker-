import React from 'react';

export interface SimpleAvatar {
  id: string;
  name: string;
  iconName: string;
  bgGradient: string;
  borderColor: string;
  textColor: string;
}

export const SIMPLE_AVATARS: SimpleAvatar[] = [
  {
    id: 'hard-hat',
    name: 'Field Engineer',
    iconName: 'hardhat',
    bgGradient: 'from-amber-500 to-orange-500',
    borderColor: 'border-amber-400',
    textColor: 'text-black',
  },
  {
    id: 'compass',
    name: 'Drafting Master',
    iconName: 'compass',
    bgGradient: 'from-cyan-500 to-blue-600',
    borderColor: 'border-cyan-400',
    textColor: 'text-white',
  },
  {
    id: 'crane',
    name: 'Structural Wizard',
    iconName: 'crane',
    bgGradient: 'from-orange-500 to-rose-600',
    borderColor: 'border-orange-400',
    textColor: 'text-white',
  },
  {
    id: 'theodolite',
    name: 'Surveyor Scout',
    iconName: 'theodolite',
    bgGradient: 'from-emerald-500 to-teal-600',
    borderColor: 'border-emerald-400',
    textColor: 'text-white',
  },
  {
    id: 'calculator',
    name: 'Math Prodigy',
    iconName: 'calculator',
    bgGradient: 'from-yellow-400 to-amber-600',
    borderColor: 'border-yellow-400',
    textColor: 'text-black',
  },
  {
    id: 'hydraulics',
    name: 'Hydraulics Fluid',
    iconName: 'hydraulics',
    bgGradient: 'from-sky-400 to-indigo-600',
    borderColor: 'border-sky-400',
    textColor: 'text-white',
  },
  {
    id: 'structure',
    name: 'Bridge Builder',
    iconName: 'structure',
    bgGradient: 'from-violet-500 to-purple-700',
    borderColor: 'border-violet-400',
    textColor: 'text-white',
  },
  {
    id: 'trophy',
    name: 'CELE Topnotcher',
    iconName: 'trophy',
    bgGradient: 'from-amber-400 to-yellow-500',
    borderColor: 'border-yellow-300',
    textColor: 'text-black',
  },
  {
    id: 'cube',
    name: 'Concrete Tech',
    iconName: 'cube',
    bgGradient: 'from-stone-500 to-zinc-700',
    borderColor: 'border-stone-400',
    textColor: 'text-white',
  },
  {
    id: 'gear',
    name: 'Systems Engineer',
    iconName: 'gear',
    bgGradient: 'from-rose-500 to-pink-600',
    borderColor: 'border-rose-400',
    textColor: 'text-white',
  },
  {
    id: 'spark',
    name: 'High Energy',
    iconName: 'spark',
    bgGradient: 'from-teal-400 to-emerald-600',
    borderColor: 'border-teal-300',
    textColor: 'text-black',
  },
  {
    id: 'ruler',
    name: 'Highway Designer',
    iconName: 'ruler',
    bgGradient: 'from-blue-500 to-indigo-700',
    borderColor: 'border-blue-400',
    textColor: 'text-white',
  },
];

/**
 * Deterministically pick an avatar based on a string seed (e.g. UID or nickname)
 */
export function getAvatarForUser(avatarId?: string | null, seed?: string | null): SimpleAvatar {
  if (avatarId) {
    const found = SIMPLE_AVATARS.find((a) => a.id === avatarId);
    if (found) return found;
  }

  if (!seed) return SIMPLE_AVATARS[0];

  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % SIMPLE_AVATARS.length;
  return SIMPLE_AVATARS[index];
}
