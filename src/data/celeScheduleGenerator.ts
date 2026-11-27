import { CalendarEvent } from '../types';
import { FULL_CELE_SYLLABUS, CeleTopic } from './celeSyllabus';

/**
 * Generates the official CELE master study schedule from October 12 until January 31.
 *
 * Daily Schedule Structure based on official user guide:
 * - Weekdays (Monday to Friday):
 *   - 08:00 - 12:00 (Morning): Area 1 according to daily rotation
 *   - 13:00 - 17:00 (Afternoon): Area 2 according to daily rotation
 *   - 19:30 - 22:00 (Night): Recall and memorizing terms (integrated daily review of morning & afternoon areas)
 *
 * Daily Subject Rotation:
 *   - Monday: Morning = MSTE, Afternoon = PSAD
 *   - Tuesday: Morning = HPGE (HGE), Afternoon = MSTE
 *   - Wednesday: Morning = PSAD, Afternoon = HPGE (HGE)
 *   - Thursday: Morning = MSTE, Afternoon = PSAD
 *   - Friday: Morning = HPGE (HGE), Afternoon = MSTE
 *
 * Weekend Drills (Saturday & Sunday) using PRC's Standard Examination Times:
 *   - Saturday:
 *     - 08:00 - 14:00 (6-hour standard exam): PRC Standard Drill - PSAD (Principles of Structural Analysis & Design)
 *     - 19:30 - 22:00 (Evening Recall): Recall, High-Yield Formula Memorization & Mistake Ledger Review
 *   - Sunday:
 *     - 08:00 - 13:00 (5-hour standard exam): PRC Standard Drill - MSTE (Applied Math, Surveying & Transportation)
 *     - 14:00 - 18:00 (4-hour standard exam): PRC Standard Drill - HPGE (Hydraulics & Geotechnical Engineering)
 *     - 19:30 - 22:00 (Evening Recall): Weekly Mastery Assessment & Concept Memorization
 */

function generateCycleForYear(startYear: number): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  // Categorize syllabus topics by module
  const hgeTopics = FULL_CELE_SYLLABUS.filter((t) => t.module === 'HGE');
  const psadTopics = FULL_CELE_SYLLABUS.filter((t) => t.module === 'PSAD');
  const msteTopics = FULL_CELE_SYLLABUS.filter((t) => t.module === 'MSTE');

  let hgeIndex = 0;
  let psadIndex = 0;
  let msteIndex = 0;

  const getNextTopic = (module: 'HGE' | 'PSAD' | 'MSTE'): { topic: CeleTopic; cycle: number } => {
    if (module === 'HGE') {
      const topic = hgeTopics[hgeIndex % hgeTopics.length];
      const cycle = Math.floor(hgeIndex / hgeTopics.length) + 1;
      hgeIndex++;
      return { topic, cycle };
    } else if (module === 'PSAD') {
      const topic = psadTopics[psadIndex % psadTopics.length];
      const cycle = Math.floor(psadIndex / psadTopics.length) + 1;
      psadIndex++;
      return { topic, cycle };
    } else {
      const topic = msteTopics[msteIndex % msteTopics.length];
      const cycle = Math.floor(msteIndex / msteTopics.length) + 1;
      msteIndex++;
      return { topic, cycle };
    }
  };

  const start = new Date(startYear, 9, 12); // Oct 12
  const end = new Date(startYear + 1, 0, 31); // Jan 31

  let drillSaturdayCount = 0;
  let drillSundayCount = 0;

  for (let cursor = new Date(start); cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    const dayOfWeek = cursor.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat

    if (dayOfWeek === 6) {
      // SATURDAY: PRC Standard Exam Drill - PSAD (8:00 AM - 2:00 PM)
      drillSaturdayCount++;
      events.push({
        id: `cal-drill-sat-${dateStr}-psad`,
        title: `🏛️ [8:00 AM - 2:00 PM] PRC Drill #${drillSaturdayCount}: PSAD (6-hr standard exam)`,
        shortTitle: `🏛️ PRC PSAD Drill #${drillSaturdayCount}`,
        topicCode: 'PRC-PSAD-DRILL',
        shift: 'Morning',
        date: dateStr,
        time: '08:00',
        category: 'Mock Board',
        priority: 'high',
        notes: `Official PRC CELE Day 1 standard exam block (6 hours: 8:00 AM to 2:00 PM). Timed test on Mechanics, Strength of Materials, Theory of Structures, Reinforced Concrete Design, Steel Design & Footings under strict PRC board conditions.`,
      });

      // Saturday Night Recall (7:30 - 10:00 PM)
      events.push({
        id: `cal-recall-${dateStr}`,
        title: `🧠 [7:30 PM - 10:00 PM] Recall & Mistake Ledger Review: PSAD Drill Solutions`,
        shortTitle: `🧠 PSAD Drill Recall`,
        shift: 'Night',
        date: dateStr,
        time: '19:30',
        category: 'PSAD',
        priority: 'medium',
        notes: `Review items missed in today's 6-hr PSAD mock drill. Log tricky formulas, sign conventions, and calculation traps into the Error Diary.`,
      });
    } else if (dayOfWeek === 0) {
      // SUNDAY: PRC Standard Exam Drills - MSTE (Morning) & HPGE (Afternoon)
      drillSundayCount++;
      events.push({
        id: `cal-drill-sun-${dateStr}-mste`,
        title: `📐 [8:00 AM - 1:00 PM] PRC Drill #${drillSundayCount}: MSTE (5-hr standard exam)`,
        shortTitle: `📐 PRC MSTE Drill #${drillSundayCount}`,
        topicCode: 'PRC-MSTE-DRILL',
        shift: 'Morning',
        date: dateStr,
        time: '08:00',
        category: 'Mock Board',
        priority: 'high',
        notes: `Official PRC CELE Day 2 morning standard exam block (5 hours: 8:00 AM to 1:00 PM). Mathematics, Surveying, Transportation, Highway Engineering & Construction Project Management.`,
      });

      events.push({
        id: `cal-drill-sun-${dateStr}-hpge`,
        title: `🌊 [2:00 PM - 6:00 PM] PRC Drill #${drillSundayCount}: HPGE (4-hr standard exam)`,
        shortTitle: `🌊 PRC HPGE Drill #${drillSundayCount}`,
        topicCode: 'PRC-HPGE-DRILL',
        shift: 'Afternoon',
        date: dateStr,
        time: '14:00',
        category: 'Mock Board',
        priority: 'high',
        notes: `Official PRC CELE Day 2 afternoon standard exam block (4 hours: 2:00 PM to 6:00 PM). Fluid Statics/Dynamics, Open Channels, Soil Mechanics, Foundation & Geotechnical Engineering.`,
      });

      // Sunday Night Recall (7:30 - 10:00 PM)
      events.push({
        id: `cal-recall-${dateStr}`,
        title: `🧠 [7:30 PM - 10:00 PM] Weekly Formula Mastery & Term Memorization Review`,
        shortTitle: `🧠 Weekly Mastery Recall`,
        shift: 'Night',
        date: dateStr,
        time: '19:30',
        category: 'General',
        priority: 'medium',
        notes: `7:30 PM - 10:00 PM: Comprehensive recall of all key terms, PRC test trends, and flashcard formulas across all 3 CELE areas.`,
      });
    } else {
      // WEEKDAYS (Mon - Fri)
      let morningArea: 'HGE' | 'PSAD' | 'MSTE';
      let afternoonArea: 'HGE' | 'PSAD' | 'MSTE';

      switch (dayOfWeek) {
        case 1: // Monday
          morningArea = 'MSTE';
          afternoonArea = 'PSAD';
          break;
        case 2: // Tuesday
          morningArea = 'HGE';
          afternoonArea = 'MSTE';
          break;
        case 3: // Wednesday
          morningArea = 'PSAD';
          afternoonArea = 'HGE';
          break;
        case 4: // Thursday
          morningArea = 'MSTE';
          afternoonArea = 'PSAD';
          break;
        case 5: // Friday
        default:
          morningArea = 'HGE';
          afternoonArea = 'MSTE';
          break;
      }

      // Morning Topic (8:00 AM - 12:00 PM)
      const morningItem = getNextTopic(morningArea);
      const morningCategory = morningArea === 'HGE' ? 'HPGE' : morningArea;
      events.push({
        id: `cal-${dateStr}-morning`,
        title: `🌅 [8:00 AM - 12:00 PM] ${morningCategory}: ${morningItem.topic.code} - ${morningItem.topic.title}`,
        shortTitle: `🌅 ${morningCategory}: ${morningItem.topic.code}`,
        topicCode: morningItem.topic.code,
        shift: 'Morning',
        date: dateStr,
        time: '08:00',
        category: morningCategory,
        priority: 'high',
        notes: `Area: ${morningItem.topic.module} • Cycle: Round ${morningItem.cycle} • Focus: ${morningItem.topic.remarks || 'Mastery of fundamental theories, past board problem sets, and key equations'}.`,
      });

      // Afternoon Topic (1:00 PM - 5:00 PM)
      const afternoonItem = getNextTopic(afternoonArea);
      const afternoonCategory = afternoonArea === 'HGE' ? 'HPGE' : afternoonArea;
      events.push({
        id: `cal-${dateStr}-afternoon`,
        title: `☀️ [1:00 PM - 5:00 PM] ${afternoonCategory}: ${afternoonItem.topic.code} - ${afternoonItem.topic.title}`,
        shortTitle: `☀️ ${afternoonCategory}: ${afternoonItem.topic.code}`,
        topicCode: afternoonItem.topic.code,
        shift: 'Afternoon',
        date: dateStr,
        time: '13:00',
        category: afternoonCategory,
        priority: 'high',
        notes: `Area: ${afternoonItem.topic.module} • Cycle: Round ${afternoonItem.cycle} • Focus: ${afternoonItem.topic.remarks || 'Detailed analysis, NSCP specifications, formulas, and drill questions'}.`,
      });

      // Night Recall & Memorizing Terms (7:30 PM - 10:00 PM)
      events.push({
        id: `cal-${dateStr}-night`,
        title: `🌙 [7:30 PM - 10:00 PM] Recall & Memorizing Terms (${morningCategory} & ${afternoonCategory})`,
        shortTitle: `🌙 Recall: ${morningCategory} & ${afternoonCategory}`,
        shift: 'Night',
        date: dateStr,
        time: '19:30',
        category: morningCategory,
        priority: 'medium',
        notes: `Spaced repetition session: Memorize standard definitions, governing NSCP specifications, conversion factors, and key equations covered in today's morning and afternoon sessions.`,
      });
    }
  }

  // Official CELE Board Exam Culmination
  events.push({
    id: `cal-board-day1-${startYear + 1}`,
    title: `🏆 CELE Board Exam - Day 1: PSAD (Official PRC Schedule)`,
    shortTitle: `🏆 CELE Board Exam - Day 1`,
    date: `${startYear + 1}-04-24`,
    time: '07:00',
    category: 'CELE Exam',
    priority: 'high',
    notes: `Official PRC Civil Engineering Licensure Examination Day 1: General instructions, NOA, calculators check & PSAD exam proper.`,
  });

  events.push({
    id: `cal-board-day2-${startYear + 1}`,
    title: `🏆 CELE Board Exam - Day 2: MSTE & HPGE (Official PRC Schedule)`,
    shortTitle: `🏆 CELE Board Exam - Day 2`,
    date: `${startYear + 1}-04-25`,
    time: '07:00',
    category: 'CELE Exam',
    priority: 'high',
    notes: `Official PRC Civil Engineering Licensure Examination Day 2: MSTE (8:00 AM - 1:00 PM) & HPGE (2:00 PM - 6:00 PM). Padayon, Engineer!`,
  });

  return events;
}

export function generateCeleStudyCalendar(): CalendarEvent[] {
  // Generate both 2026-2027 and 2025-2026 so that regardless of user's device year context,
  // the exact Oct 12 to Jan 31 dates will ALWAYS have all syllabus topics integrated!
  const cycle2026 = generateCycleForYear(2026);
  const cycle2025 = generateCycleForYear(2025);

  const combinedMap = new Map<string, CalendarEvent>();
  // 2025 events first, then 2026 events
  [...cycle2025, ...cycle2026].forEach((ev) => {
    combinedMap.set(ev.id, ev);
  });

  return Array.from(combinedMap.values());
}
