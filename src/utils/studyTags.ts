export const PRESET_STUDY_TAGS: string[] = [
  'Hydraulics',
  'Steel Design',
  'Review',
  'Reinforced Concrete',
  'Geotechnical',
  'Surveying',
  'Structural Analysis',
  'Fluid Mechanics',
  'Formulas',
  'Mock Drill',
];

export function normalizeTagLabel(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .replace(/\s+/g, ' ')
    .slice(0, 28)
    .trim();
}

export function normalizeTags(tags?: string[]): string[] {
  if (!Array.isArray(tags) || tags.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of tags) {
    if (typeof raw !== 'string') continue;
    const cleaned = normalizeTagLabel(raw);
    if (!cleaned) continue;

    // Preserve canonical preset casing when matching case-insensitively
    const presetMatch = PRESET_STUDY_TAGS.find(
      (p) => p.toLowerCase() === cleaned.toLowerCase()
    );
    const finalLabel = presetMatch || cleaned;
    const key = finalLabel.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(finalLabel);
    }
  }

  return result;
}

export function parseTagInput(input: string): string[] {
  if (!input.trim()) return [];
  return normalizeTags(input.split(','));
}

export function hasTag(tags: string[] | undefined, targetTag: string): boolean {
  if (!tags || tags.length === 0 || !targetTag) return false;
  const target = targetTag.trim().toLowerCase();
  return tags.some((t) => t.trim().toLowerCase() === target);
}

const DARK_TAG_PALETTE = [
  'bg-sky-500/15 text-sky-300 border-sky-500/35 hover:bg-sky-500/25',
  'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25',
  'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25',
  'bg-orange-500/15 text-orange-300 border-orange-500/35 hover:bg-orange-500/25',
  'bg-violet-500/15 text-violet-300 border-violet-500/35 hover:bg-violet-500/25',
  'bg-teal-500/15 text-teal-300 border-teal-500/35 hover:bg-teal-500/25',
  'bg-indigo-500/15 text-indigo-300 border-indigo-500/35 hover:bg-indigo-500/25',
  'bg-rose-500/15 text-rose-300 border-rose-500/35 hover:bg-rose-500/25',
];

const LIGHT_TAG_PALETTE = [
  'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100',
  'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100',
  'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
  'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100',
  'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100',
  'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100',
  'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100',
  'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
];

const KNOWN_TAG_INDEX: Record<string, number> = {
  hydraulics: 0,
  'fluid mechanics': 0,
  'steel design': 3,
  'structural analysis': 3,
  'reinforced concrete': 1,
  review: 2,
  'mock drill': 4,
  geotechnical: 5,
  surveying: 6,
  formulas: 7,
};

export function getTagBadgeClasses(tag: string, isLight: boolean): string {
  const key = tag.trim().toLowerCase();
  let idx = KNOWN_TAG_INDEX[key];
  if (idx === undefined) {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    }
    idx = hash % DARK_TAG_PALETTE.length;
  }
  return isLight ? LIGHT_TAG_PALETTE[idx] : DARK_TAG_PALETTE[idx];
}
