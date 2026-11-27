import { StudyArea } from '../types';

export type CoreStudyArea = 'PSAD' | 'HPGE' | 'MSTE';

export const CORE_STUDY_AREAS: readonly CoreStudyArea[] = ['PSAD', 'HPGE', 'MSTE'];

export const COMBINED_ALL_AREAS: StudyArea = 'PSAD+HPGE+MSTE';

/**
 * Distributes a study log's hours across the three core CELE subject areas
 * (PSAD, HPGE, MSTE) so cumulative subject totals always sum cleanly to `hours`.
 */
export function allocateHoursByArea(
  area: string | undefined,
  hours: number
): Record<CoreStudyArea, number> {
  const safeHours = Number.isFinite(hours) ? Math.max(0, hours) : 0;
  if (safeHours === 0) {
    return { PSAD: 0, HPGE: 0, MSTE: 0 };
  }

  const normalized = (area || 'PSAD').trim().toUpperCase();

  if (normalized === 'PSAD') return { PSAD: safeHours, HPGE: 0, MSTE: 0 };
  if (normalized === 'HPGE') return { PSAD: 0, HPGE: safeHours, MSTE: 0 };
  if (normalized === 'MSTE') return { PSAD: 0, HPGE: 0, MSTE: safeHours };

  if (normalized === 'GENERAL' || normalized === 'ALL' || normalized === 'PSAD+HPGE+MSTE') {
    const share = safeHours / 3;
    return { PSAD: share, HPGE: share, MSTE: share };
  }

  if (normalized.includes('+')) {
    const parts = normalized
      .split('+')
      .map((p) => p.trim())
      .filter((p): p is CoreStudyArea => p === 'PSAD' || p === 'HPGE' || p === 'MSTE');
    const uniqueParts = Array.from(new Set(parts));
    if (uniqueParts.length > 0) {
      const share = safeHours / uniqueParts.length;
      return {
        PSAD: uniqueParts.includes('PSAD') ? share : 0,
        HPGE: uniqueParts.includes('HPGE') ? share : 0,
        MSTE: uniqueParts.includes('MSTE') ? share : 0,
      };
    }
  }

  return { PSAD: safeHours, HPGE: 0, MSTE: 0 };
}

export function isCombinedStudyArea(area: string | undefined): boolean {
  if (!area) return false;
  const upper = area.trim().toUpperCase();
  return upper === 'GENERAL' || upper === 'ALL' || upper.includes('+');
}

export function formatStudyAreaLabel(area: string | undefined): string {
  if (!area) return 'PSAD';
  const upper = area.trim().toUpperCase();
  if (upper === 'PSAD+HPGE+MSTE' || upper === 'ALL') return 'PSAD + HPGE + MSTE';
  if (upper === 'GENERAL') return 'All 3 Areas';
  if (upper.includes('+')) return upper.split('+').join(' + ');
  return area;
}
