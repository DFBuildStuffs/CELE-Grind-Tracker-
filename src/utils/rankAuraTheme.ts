import { HunterRankId } from '../types';

export interface RankButtonTheme {
  primaryBtn: string;
  tabActive: string;
  softBtn: string;
  outlineBtn: string;
  accentText: string;
  barGradient: string;
}

export function getRankButtonTheme(rankId: HunterRankId, isLight: boolean): RankButtonTheme {
  switch (rankId) {
    case 'E':
      return {
        primaryBtn: isLight
          ? 'bg-slate-700 hover:bg-slate-800 border border-slate-700 text-[#fdfbf7] shadow-sm'
          : 'bg-slate-300 hover:bg-slate-200 border border-slate-300 text-slate-950 shadow-lg shadow-slate-400/20',
        tabActive: isLight
          ? 'bg-slate-700 border-slate-700 text-[#fdfbf7] shadow-md'
          : 'bg-slate-300 border-slate-200 text-slate-950 shadow-lg shadow-slate-400/20',
        softBtn: isLight
          ? 'bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900'
          : 'bg-slate-400/15 hover:bg-slate-400/25 border border-slate-400/40 text-slate-200',
        outlineBtn: isLight
          ? 'bg-white border-slate-300 text-[#28231d] hover:border-slate-500'
          : 'bg-zinc-900 border-slate-500/40 text-zinc-200 hover:border-slate-300 hover:text-slate-100',
        accentText: isLight ? 'text-slate-700' : 'text-slate-300',
        barGradient: 'linear-gradient(90deg, #64748b, #cbd5e1)',
      };
    case 'D':
      return {
        primaryBtn: isLight
          ? 'bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-[#fdfbf7] shadow-md shadow-emerald-600/20'
          : 'bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 border border-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/25',
        tabActive: isLight
          ? 'bg-emerald-600 border-emerald-700 text-[#fdfbf7] shadow-md shadow-emerald-600/20'
          : 'bg-emerald-400 border-emerald-300 text-slate-950 shadow-lg shadow-emerald-500/25',
        softBtn: isLight
          ? 'bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900'
          : 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-300',
        outlineBtn: isLight
          ? 'bg-white border-emerald-300 text-emerald-950 hover:border-emerald-500'
          : 'bg-zinc-900 border-emerald-500/40 text-emerald-200 hover:border-emerald-400 hover:text-emerald-100',
        accentText: isLight ? 'text-emerald-700' : 'text-emerald-400',
        barGradient: 'linear-gradient(90deg, #10b981, #6ee7b7)',
      };
    case 'C':
      return {
        primaryBtn: isLight
          ? 'bg-sky-600 hover:bg-sky-700 border border-sky-700 text-[#fdfbf7] shadow-md shadow-sky-600/20'
          : 'bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 border border-sky-400 text-slate-950 shadow-lg shadow-sky-500/25',
        tabActive: isLight
          ? 'bg-sky-600 border-sky-700 text-[#fdfbf7] shadow-md shadow-sky-600/20'
          : 'bg-sky-400 border-sky-300 text-slate-950 shadow-lg shadow-sky-500/25',
        softBtn: isLight
          ? 'bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-900'
          : 'bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/45 text-sky-300',
        outlineBtn: isLight
          ? 'bg-white border-sky-300 text-sky-950 hover:border-sky-500'
          : 'bg-zinc-900 border-sky-500/40 text-sky-200 hover:border-sky-400 hover:text-sky-100',
        accentText: isLight ? 'text-sky-700' : 'text-sky-400',
        barGradient: 'linear-gradient(90deg, #0ea5e9, #7dd3fc)',
      };
    case 'B':
      return {
        primaryBtn: isLight
          ? 'bg-violet-600 hover:bg-violet-700 border border-violet-700 text-[#fdfbf7] shadow-md shadow-violet-600/20'
          : 'bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 hover:from-violet-400 hover:to-indigo-400 border border-violet-400 text-white shadow-lg shadow-violet-500/25',
        tabActive: isLight
          ? 'bg-violet-600 border-violet-700 text-[#fdfbf7] shadow-md shadow-violet-600/20'
          : 'bg-violet-500 border-violet-400 text-white shadow-lg shadow-violet-500/25',
        softBtn: isLight
          ? 'bg-violet-50 hover:bg-violet-100 border border-violet-300 text-violet-900'
          : 'bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/45 text-violet-300',
        outlineBtn: isLight
          ? 'bg-white border-violet-300 text-violet-950 hover:border-violet-500'
          : 'bg-zinc-900 border-violet-500/40 text-violet-200 hover:border-violet-400 hover:text-violet-100',
        accentText: isLight ? 'text-violet-700' : 'text-violet-400',
        barGradient: 'linear-gradient(90deg, #8b5cf6, #c4b5fd)',
      };
    case 'A':
      return {
        primaryBtn: isLight
          ? 'bg-orange-600 hover:bg-orange-700 border border-orange-700 text-[#fdfbf7] shadow-md shadow-orange-600/20'
          : 'bg-gradient-to-r from-orange-500 to-amber-400 hover:from-orange-400 hover:to-amber-300 border border-orange-400 text-black shadow-lg shadow-orange-500/25',
        tabActive: isLight
          ? 'bg-orange-600 border-orange-700 text-[#fdfbf7] shadow-md shadow-orange-600/20'
          : 'bg-orange-400 border-orange-300 text-black shadow-lg shadow-orange-500/25',
        softBtn: isLight
          ? 'bg-orange-50 hover:bg-orange-100 border border-orange-300 text-orange-950'
          : 'bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/45 text-orange-300',
        outlineBtn: isLight
          ? 'bg-white border-orange-300 text-orange-950 hover:border-orange-500'
          : 'bg-zinc-900 border-orange-500/40 text-orange-200 hover:border-orange-400 hover:text-orange-100',
        accentText: isLight ? 'text-orange-700' : 'text-orange-400',
        barGradient: 'linear-gradient(90deg, #f97316, #fdba74)',
      };
    case 'NATIONAL':
      return {
        primaryBtn: isLight
          ? 'bg-rose-600 hover:bg-rose-700 border border-rose-700 text-[#fdfbf7] shadow-md shadow-rose-600/20'
          : 'bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 hover:from-rose-400 hover:to-amber-300 border border-rose-400 text-white shadow-lg shadow-rose-500/25',
        tabActive: isLight
          ? 'bg-rose-600 border-rose-700 text-[#fdfbf7] shadow-md shadow-rose-600/20'
          : 'bg-rose-500 border-rose-400 text-white shadow-lg shadow-rose-500/25',
        softBtn: isLight
          ? 'bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-950'
          : 'bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/45 text-rose-300',
        outlineBtn: isLight
          ? 'bg-white border-rose-300 text-rose-950 hover:border-rose-500'
          : 'bg-zinc-900 border-rose-500/40 text-rose-200 hover:border-rose-400 hover:text-rose-100',
        accentText: isLight ? 'text-rose-700' : 'text-rose-400',
        barGradient: 'linear-gradient(90deg, #f43f5e, #fbbf24)',
      };
    case 'S':
    default:
      return {
        primaryBtn: isLight
          ? 'bg-amber-500 hover:bg-amber-600 border border-amber-600 text-black shadow-md shadow-amber-500/20'
          : 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-yellow-300 border border-amber-400 text-black shadow-lg shadow-amber-500/25',
        tabActive: isLight
          ? 'bg-amber-500 border-amber-600 text-black shadow-md shadow-amber-500/20'
          : 'bg-amber-400 border-amber-300 text-black shadow-lg shadow-amber-500/25',
        softBtn: isLight
          ? 'bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950'
          : 'bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/45 text-amber-300',
        outlineBtn: isLight
          ? 'bg-white border-amber-300 text-amber-950 hover:border-amber-500'
          : 'bg-zinc-900 border-amber-500/40 text-amber-200 hover:border-amber-400 hover:text-amber-100',
        accentText: isLight ? 'text-amber-700' : 'text-amber-400',
        barGradient: 'linear-gradient(90deg, #f59e0b, #fde68a)',
      };
  }
}
