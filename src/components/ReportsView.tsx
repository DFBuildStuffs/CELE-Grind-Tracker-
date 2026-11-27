import React, { useId, useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ExamRecordType, ExamScoreRecord } from '../types';
import {
  BookOpen,
  Plus,
  Trash2,
  X,
  Edit3,
  Calendar,
  Percent,
  CheckCircle2,
  AlertCircle,
  Filter,
  Search,
  RotateCcw,
  BarChart3,
  TrendingUp,
  Award,
  Layers,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { SwipeableModalCard } from './SwipeableModalCard';
import { PrintReportModal } from './PrintReportModal';
import {
  DateRangeFilter,
  DateRangeValue,
  formatDateRangeLabel,
  getLocalDateString,
} from './DateRangeFilter';
import {
  DEFAULT_WATERMARK_TEXT,
  isWithinDateRange,
  resolveRecordDateIso,
} from '../utils/pdfReportGenerator';

export const ReportsView: React.FC = () => {
  const { examScores, addExamScore, updateExamScore, deleteExamScore, userProfile, showToast, ascensionState } = useApp();
  const isLight = userProfile?.theme === 'light';
  const uid = useId().replace(/:/g, '');
  const gradPsadId = `grad-psad-${uid}`;
  const gradHpgeId = `grad-hpge-${uid}`;
  const gradMsteId = `grad-mste-${uid}`;
  const gradAll3Id = `grad-all3-${uid}`;
  const gradGwaId = `grad-gwa-${uid}`;
  const nodeGlowId = `node-glow-${uid}`;

  // Compact Filter States
  const [selectedArea, setSelectedArea] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'score-desc' | 'score-asc'>('date-desc');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    preset: 'all',
    startDate: '',
    endDate: '',
  });

  // Graph View Modes: 'timeline' (Multi-Series Trendline), 'area' (by Subject), 'type' (by Exam Type)
  const [graphMode, setGraphMode] = useState<'timeline' | 'area' | 'type'>('timeline');

  // Standardized Print / PDF Report Modal & Watermark Settings
  const [isPrintReportOpen, setIsPrintReportOpen] = useState<boolean>(false);
  const [pdfWatermarkEnabled, setPdfWatermarkEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cele_pdf_watermark_enabled') === 'true';
    } catch {
      return false;
    }
  });
  const [pdfWatermarkText, setPdfWatermarkText] = useState<string>(() => {
    try {
      return localStorage.getItem('cele_pdf_watermark_text') || DEFAULT_WATERMARK_TEXT;
    } catch {
      return DEFAULT_WATERMARK_TEXT;
    }
  });

  const handleTogglePdfWatermark = (nextEnabled: boolean) => {
    setPdfWatermarkEnabled(nextEnabled);
    try {
      localStorage.setItem('cele_pdf_watermark_enabled', String(nextEnabled));
    } catch {
      // ignore storage errors
    }
  };

  const handleChangePdfWatermarkText = (nextText: string) => {
    setPdfWatermarkText(nextText);
    try {
      localStorage.setItem('cele_pdf_watermark_text', nextText);
    } catch {
      // ignore storage errors
    }
  };

  // Multi-Series Trendline State
  const [selectedTrendSeries, setSelectedTrendSeries] = useState<string[]>([
    'PSAD',
    'HPGE',
    'MSTE',
    'All 3 Areas',
    'Board Exam GWA',
  ]);
  const [trendTimeframe, setTrendTimeframe] = useState<'all' | '10' | '20'>('all');
  const [trendViewMode, setTrendViewMode] = useState<'chronological' | 'attempt'>('chronological');
  const [hoveredTrendPoint, setHoveredTrendPoint] = useState<{
    id: string;
    area: string;
    type: string;
    date: string;
    percentage: number;
    correctItems: number;
    totalItems: number;
    notes?: string;
    x: number;
    y: number;
    passed: boolean;
  } | null>(null);

  // Add Exam Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [examName, setExamName] = useState('');
  const [examType, setExamType] = useState<ExamRecordType>('Mockboard');
  const [scoreCategory, setScoreCategory] = useState<'problems' | 'terms'>('problems');
  const [area, setArea] = useState<'PSAD' | 'HPGE' | 'MSTE' | 'All 3 Areas' | 'Board Exam GWA'>('PSAD');
  const [correctItems, setCorrectItems] = useState<number>(55);
  const [totalItems, setTotalItems] = useState<number>(75);
  const [examDate, setExamDate] = useState<string>(() => getLocalDateString());

  // Edit Exam Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<string>('Mockboard');
  const [editCategory, setEditCategory] = useState<'problems' | 'terms'>('problems');
  const [editArea, setEditArea] = useState<string>('PSAD');
  const [editCorrectItems, setEditCorrectItems] = useState<number>(0);
  const [editTotalItems, setEditTotalItems] = useState<number>(0);
  const [editDate, setEditDate] = useState<string>('');

  // Extract unique types
  const availableTypes = useMemo(() => {
    const defaults = [
      'Mockboard',
      'Quiz',
      'Official CELE Calculation',
      'Practice Raid',
      'Red Gate',
      'Practice Problems',
      'Evaluation Exam',
      'Preboards Exam',
      'Assessment',
    ];
    const fromScores = examScores.map((e) => e.type).filter(Boolean);
    return Array.from(new Set([...defaults, ...fromScores]));
  }, [examScores]);

  // Area counts
  const areaCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: examScores.length,
      PSAD: 0,
      HPGE: 0,
      MSTE: 0,
      'All 3 Areas': 0,
      'Board Exam GWA': 0,
    };
    examScores.forEach((exam) => {
      if (counts[exam.area] !== undefined) {
        counts[exam.area]++;
      }
    });
    return counts;
  }, [examScores]);

  // Type counts
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    examScores.forEach((exam) => {
      counts[exam.type] = (counts[exam.type] || 0) + 1;
    });
    return counts;
  }, [examScores]);

  // Filtered & Sorted Exams
  const filteredExams = useMemo(() => {
    return examScores
      .filter((exam) => {
        if (selectedArea !== 'ALL' && exam.area !== selectedArea) return false;
        if (selectedType !== 'ALL' && exam.type !== selectedType) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = (exam.notes || '').toLowerCase().includes(q) || (exam.gateTitle || '').toLowerCase().includes(q);
          const matchType = (exam.type || '').toLowerCase().includes(q);
          const matchArea = (exam.area || '').toLowerCase().includes(q);
          const matchDate = (exam.date || '').toLowerCase().includes(q);
          if (!matchTitle && !matchType && !matchArea && !matchDate) return false;
        }
        if (dateRange.startDate || dateRange.endDate) {
          const recDate = resolveRecordDateIso(exam.date, exam.timestamp);
          if (!isWithinDateRange(recDate, dateRange.startDate, dateRange.endDate)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') {
          const dA = resolveRecordDateIso(a.date, a.timestamp);
          const dB = resolveRecordDateIso(b.date, b.timestamp);
          return dB.localeCompare(dA) || (b.timestamp || 0) - (a.timestamp || 0);
        }
        if (sortBy === 'date-asc') {
          const dA = resolveRecordDateIso(a.date, a.timestamp);
          const dB = resolveRecordDateIso(b.date, b.timestamp);
          return dA.localeCompare(dB) || (a.timestamp || 0) - (b.timestamp || 0);
        }
        if (sortBy === 'score-desc') return b.percentage - a.percentage;
        if (sortBy === 'score-asc') return a.percentage - b.percentage;
        return 0;
      });
  }, [examScores, selectedArea, selectedType, searchQuery, sortBy, dateRange]);

  const hasActiveFilters =
    selectedArea !== 'ALL' ||
    selectedType !== 'ALL' ||
    searchQuery.trim() !== '' ||
    sortBy !== 'date-desc' ||
    dateRange.preset !== 'all' ||
    Boolean(dateRange.startDate || dateRange.endDate);

  const handleResetFilters = () => {
    setSelectedArea('ALL');
    setSelectedType('ALL');
    setSearchQuery('');
    setSortBy('date-desc');
    setDateRange({ preset: 'all', startDate: '', endDate: '' });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalItems <= 0) {
      showToast('Total items must be greater than zero.');
      return;
    }
    if (correctItems < 0) {
      showToast('Correct items cannot be negative.');
      return;
    }
    if (correctItems > totalItems) {
      showToast('Correct items cannot exceed total items.');
      return;
    }

    const pct = Number(((correctItems / totalItems) * 100).toFixed(1));
    const finalDate = examDate || getLocalDateString();

    addExamScore({
      type: examType,
      area,
      correctItems,
      totalItems,
      percentage: pct,
      date: finalDate,
      notes: examName.trim() || undefined,
      category: scoreCategory,
    });

    setExamName('');
    setIsModalOpen(false);
  };

  const handleOpenEdit = (exam: ExamScoreRecord) => {
    const cleanGateTitle = exam.gateTitle
      ? `${exam.gateTitle}${exam.attemptNumber ? ` (Attempt #${exam.attemptNumber})` : ''}`
      : '';
    setEditingExamId(exam.id);
    setEditName(cleanGateTitle || exam.notes || '');
    setEditType(exam.type || 'Mockboard');
    setEditCategory(exam.category || (exam.type === 'Quiz' ? 'terms' : 'problems'));
    setEditArea(exam.area || 'PSAD');
    setEditCorrectItems(exam.correctItems);
    setEditTotalItems(exam.totalItems);
    setEditDate(exam.date || getLocalDateString());
    setIsEditModalOpen(true);
  };

  const handleUpdateSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExamId) return;

    if (editTotalItems <= 0) {
      showToast('Total items must be greater than zero.');
      return;
    }
    if (editCorrectItems < 0) {
      showToast('Correct items cannot be negative.');
      return;
    }
    if (editCorrectItems > editTotalItems) {
      showToast('Correct items cannot exceed total items.');
      return;
    }

    const pct = Number(((editCorrectItems / editTotalItems) * 100).toFixed(1));
    const finalDate = editDate || getLocalDateString();

    updateExamScore(editingExamId, {
      notes: editName.trim() || undefined,
      type: editType,
      category: editCategory,
      area: editArea,
      correctItems: editCorrectItems,
      totalItems: editTotalItems,
      percentage: pct,
      date: finalDate,
    });

    setIsEditModalOpen(false);
    setEditingExamId(null);
  };

  // Calculations for stats & graphs
  const avgPct =
    filteredExams.length > 0
      ? (
          filteredExams.reduce((acc, it) => acc + it.percentage, 0) /
          filteredExams.length
        ).toFixed(1)
      : '0.0';

  const overallAvgPct =
    examScores.length > 0
      ? (
          examScores.reduce((acc, it) => acc + it.percentage, 0) /
          examScores.length
        ).toFixed(1)
      : '0.0';

  const passedCount = filteredExams.filter((it) => it.percentage >= 70).length;
  const passRate = filteredExams.length > 0 ? Math.round((passedCount / filteredExams.length) * 100) : 0;

  // --- SMART GRAPH DATA GENERATION ---
  // 1. Data per Area
  const areaGraphData = useMemo(() => {
    const areas = ['PSAD', 'HPGE', 'MSTE', 'All 3 Areas', 'Board Exam GWA'];
    const overallNum = Number(overallAvgPct) || 70;

    return areas.map((a) => {
      const records = examScores.filter((e) => e.area === a);
      const count = records.length;
      const avg = count > 0 ? Number((records.reduce((acc, r) => acc + r.percentage, 0) / count).toFixed(1)) : 0;
      const diffFromTarget = count > 0 ? Number((avg - 70).toFixed(1)) : 0;
      const diffFromOverall = count > 0 ? Number((avg - overallNum).toFixed(1)) : 0;
      const highest = count > 0 ? Math.max(...records.map((r) => r.percentage)) : 0;
      const lowest = count > 0 ? Math.min(...records.map((r) => r.percentage)) : 0;

      return {
        area: a,
        count,
        avg,
        diffFromTarget,
        diffFromOverall,
        highest,
        lowest,
        color:
          a === 'PSAD'
            ? 'emerald'
            : a === 'HPGE'
            ? 'blue'
            : a === 'MSTE'
            ? 'orange'
            : a === 'All 3 Areas'
            ? 'cyan'
            : 'purple',
      };
    });
  }, [examScores, overallAvgPct]);

  // 2. Data per Type
  const typeGraphData = useMemo(() => {
    const types = [
      'Mockboard',
      'Quiz',
      'Official CELE Calculation',
      'Practice Raid',
      'Red Gate',
      'Practice Problems',
      'Evaluation Exam',
      'Preboards Exam',
      'Assessment',
    ];
    const overallNum = Number(overallAvgPct) || 70;

    return types
      .map((t) => {
        const records = examScores.filter((e) => e.type === t);
        const count = records.length;
        const avg = count > 0 ? Number((records.reduce((acc, r) => acc + r.percentage, 0) / count).toFixed(1)) : 0;
        const diffFromTarget = count > 0 ? Number((avg - 70).toFixed(1)) : 0;
        const diffFromOverall = count > 0 ? Number((avg - overallNum).toFixed(1)) : 0;
        return {
          type: t,
          count,
          avg,
          diffFromTarget,
          diffFromOverall,
        };
      })
      .filter((d) => d.count > 0 || ['Mockboard', 'Quiz', 'Official CELE Calculation'].includes(d.type));
  }, [examScores, overallAvgPct]);

  // --- MULTI-SERIES TRENDLINE DEFINITIONS & STATS ---
  // Blue for HPGE, Green for PSAD, and Orange for MSTE (CELE standards)
  const TREND_SUBJECTS = useMemo(
    () => [
      {
        code: 'PSAD',
        name: 'Structural Engineering & Construction (PSAD)',
        short: 'PSAD',
        color: '#10b981',
        stroke: '#10b981',
        fill: 'rgba(16, 185, 129, 0.14)',
        gradientId: gradPsadId,
        badgeBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
        badgeBgLight: 'bg-emerald-100 border-emerald-200 text-emerald-800',
        badgeText: 'text-emerald-400',
        badgeTextLight: 'text-emerald-700',
        border: 'border-emerald-500/40',
        borderLight: 'border-emerald-300',
      },
      {
        code: 'HPGE',
        name: 'Hydraulics & Geotechnical Engineering (HPGE)',
        short: 'HPGE',
        color: '#3b82f6',
        stroke: '#3b82f6',
        fill: 'rgba(59, 130, 246, 0.14)',
        gradientId: gradHpgeId,
        badgeBg: 'bg-blue-500/15 border-blue-500/30 text-blue-400',
        badgeBgLight: 'bg-blue-100 border-blue-200 text-blue-800',
        badgeText: 'text-blue-400',
        badgeTextLight: 'text-blue-700',
        border: 'border-blue-500/40',
        borderLight: 'border-blue-300',
      },
      {
        code: 'MSTE',
        name: 'Mathematics, Surveying & Transportation (MSTE)',
        short: 'MSTE',
        color: '#f97316',
        stroke: '#f97316',
        fill: 'rgba(249, 115, 22, 0.14)',
        gradientId: gradMsteId,
        badgeBg: 'bg-orange-500/15 border-orange-500/30 text-orange-400',
        badgeBgLight: 'bg-orange-100 border-orange-200 text-orange-800',
        badgeText: 'text-orange-400',
        badgeTextLight: 'text-orange-700',
        border: 'border-orange-500/40',
        borderLight: 'border-orange-300',
      },
      {
        code: 'All 3 Areas',
        name: 'All 3 Areas (MSTE + PSAD + HPGE)',
        short: 'All 3',
        color: '#06b6d4',
        stroke: '#06b6d4',
        fill: 'rgba(6, 182, 212, 0.14)',
        gradientId: gradAll3Id,
        badgeBg: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400',
        badgeBgLight: 'bg-cyan-100 border-cyan-200 text-cyan-800',
        badgeText: 'text-cyan-400',
        badgeTextLight: 'text-cyan-700',
        border: 'border-cyan-500/40',
        borderLight: 'border-cyan-300',
      },
      {
        code: 'Board Exam GWA',
        name: 'Consolidated Board Exam GWA',
        short: 'GWA',
        color: '#a855f7',
        stroke: '#a855f7',
        fill: 'rgba(168, 85, 247, 0.14)',
        gradientId: gradGwaId,
        badgeBg: 'bg-purple-500/15 border-purple-500/30 text-purple-400',
        badgeBgLight: 'bg-purple-100 border-purple-200 text-purple-800',
        badgeText: 'text-purple-400',
        badgeTextLight: 'text-purple-700',
        border: 'border-purple-500/40',
        borderLight: 'border-purple-300',
      },
    ],
    [gradPsadId, gradHpgeId, gradMsteId, gradAll3Id, gradGwaId]
  );

  // Multi-Series Trendline Processed Data
  const trendlineProcessedData = useMemo(() => {
    // 1. Chronologically sorted exams
    const allSorted = [...examScores].sort(
      (a, b) => new Date(a.date || a.timestamp).getTime() - new Date(b.date || b.timestamp).getTime()
    );

    // 2. Filter by timeframe
    const scopedExams =
      trendTimeframe === '10'
        ? allSorted.slice(-10)
        : trendTimeframe === '20'
        ? allSorted.slice(-20)
        : allSorted;

    // 3. Stats and progression per area
    const areaStats: Record<
      string,
      {
        count: number;
        firstPct: number;
        latestPct: number;
        delta: number;
        avg: number;
        peak: number;
        lowest: number;
        passingCount: number;
        records: ExamScoreRecord[];
        trendStatus: 'accelerating' | 'declining' | 'stable';
      }
    > = {};

    TREND_SUBJECTS.forEach((sub) => {
      const records = scopedExams.filter((e) => e.area === sub.code);
      const count = records.length;
      if (count === 0) {
        areaStats[sub.code] = {
          count: 0,
          firstPct: 0,
          latestPct: 0,
          delta: 0,
          avg: 0,
          peak: 0,
          lowest: 0,
          passingCount: 0,
          records: [],
          trendStatus: 'stable',
        };
      } else {
        const firstPct = records[0].percentage;
        const latestPct = records[records.length - 1].percentage;
        const delta = Number((latestPct - firstPct).toFixed(1));
        const avg = Number((records.reduce((acc, r) => acc + r.percentage, 0) / count).toFixed(1));
        const peak = Math.max(...records.map((r) => r.percentage));
        const lowest = Math.min(...records.map((r) => r.percentage));
        const passingCount = records.filter((r) => r.percentage >= 70).length;
        const trendStatus = delta > 1.5 ? 'accelerating' : delta < -1.5 ? 'declining' : 'stable';

        areaStats[sub.code] = {
          count,
          firstPct,
          latestPct,
          delta,
          avg,
          peak,
          lowest,
          passingCount,
          records,
          trendStatus,
        };
      }
    });

    // 4. Calculate maximum attempts for attempt-based mode
    const maxAttempts = Math.max(
      1,
      ...TREND_SUBJECTS.map((sub) => areaStats[sub.code]?.count || 0)
    );

    return {
      allSorted,
      scopedExams,
      areaStats,
      maxAttempts,
    };
  }, [examScores, trendTimeframe, TREND_SUBJECTS]);

  const handleToggleTrendSeries = (code: string) => {
    setSelectedTrendSeries((prev) => {
      if (prev.includes(code)) {
        if (prev.length === 1) return prev; // Keep at least one active
        return prev.filter((c) => c !== code);
      }
      return [...prev, code];
    });
  };

  const handleSelectAllTrendSeries = () => {
    setSelectedTrendSeries(['PSAD', 'HPGE', 'MSTE', 'All 3 Areas', 'Board Exam GWA']);
  };

  const handleIsolateTrendSeries = (code: string) => {
    setSelectedTrendSeries([code]);
  };

  const handleSeedDemoScores = () => {
    const demo: Array<Omit<ExamScoreRecord, 'id' | 'timestamp'>> = [
      {
        type: 'Quiz',
        area: 'PSAD',
        correctItems: 42,
        totalItems: 75,
        percentage: 56.0,
        date: '2026-10-01',
        notes: 'PSAD Diagnostic Drill 1',
      },
      {
        type: 'Quiz',
        area: 'HPGE',
        correctItems: 49,
        totalItems: 75,
        percentage: 65.3,
        date: '2026-10-05',
        notes: 'Fluid Mechanics & Soils Quiz',
      },
      {
        type: 'Quiz',
        area: 'MSTE',
        correctItems: 46,
        totalItems: 75,
        percentage: 61.3,
        date: '2026-10-10',
        notes: 'Surveying & Geometry Basics',
      },
      {
        type: 'Mockboard',
        area: 'PSAD',
        correctItems: 51,
        totalItems: 75,
        percentage: 68.0,
        date: '2026-10-14',
        notes: 'Steel & Timber Design Practice',
      },
      {
        type: 'Mockboard',
        area: 'HPGE',
        correctItems: 55,
        totalItems: 75,
        percentage: 73.3,
        date: '2026-10-18',
        notes: 'Hydraulics Pipe Networks Sim',
      },
      {
        type: 'Mockboard',
        area: 'MSTE',
        correctItems: 53,
        totalItems: 75,
        percentage: 70.7,
        date: '2026-10-22',
        notes: 'Highway & Transportation Exam',
      },
      {
        type: 'Official CELE Calculation',
        area: 'PSAD',
        correctItems: 58,
        totalItems: 75,
        percentage: 77.3,
        date: '2026-10-25',
        notes: 'Full PSAD Mockboard Exam #2',
      },
      {
        type: 'Official CELE Calculation',
        area: 'HPGE',
        correctItems: 61,
        totalItems: 75,
        percentage: 81.3,
        date: '2026-10-27',
        notes: 'Geotech Retaining Walls Mastery',
      },
      {
        type: 'Official CELE Calculation',
        area: 'Board Exam GWA',
        correctItems: 76,
        totalItems: 100,
        percentage: 76.0,
        date: '2026-10-28',
        notes: 'Consolidated CELE GWA Simulation',
      },
    ];
    demo.forEach((d) => addExamScore(d));
    showToast('✓ Loaded sample CELE mockboard progression records!');
  };

  const editPct =
    editTotalItems > 0 ? Number(((editCorrectItems / editTotalItems) * 100).toFixed(1)) : 0;
  const editPassed = editPct >= 70;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div
        className={`p-5 sm:p-8 rounded-3xl border shadow-2xl relative overflow-hidden flex flex-col xl:flex-row xl:items-center justify-between gap-4 ${
          isLight
            ? 'bg-gradient-to-r from-amber-50 via-orange-50/50 to-white border-amber-200/80 shadow-amber-500/5'
            : 'bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border-zinc-800'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div
            className={`inline-flex items-center space-x-2 px-3 py-1 rounded-lg border text-xs font-mono font-bold mb-3 max-w-full ${
              isLight
                ? 'bg-amber-100 border-amber-300 text-amber-800'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">GRADEBOOK & PERFORMANCE RECORDS</span>
          </div>
          <h1
            className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
              isLight ? 'text-zinc-900' : 'text-white'
            }`}
          >
            Gradebook
          </h1>
          <p
            className={`text-xs mt-1 font-mono ${
              isLight ? 'text-zinc-600' : 'text-zinc-400'
            }`}
          >
            Visual analytics, score difference breakdowns, and recorded mock board exams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start xl:self-auto min-w-0 max-w-full">
          <button
            type="button"
            onClick={() => setIsPrintReportOpen(true)}
            className={`px-4 py-3 rounded-2xl border font-bold font-mono text-xs transition-all flex items-center space-x-2 cursor-pointer active:scale-95 whitespace-nowrap shrink-0 ${
              isLight
                ? 'bg-white hover:bg-zinc-50 border-zinc-300 text-zinc-800 shadow-sm'
                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-100'
            }`}
            title="Open standardized PDF & Print report preview for Gradebook"
          >
            <Printer className="w-4 h-4 text-amber-500 shrink-0" />
            <span>PRINT REPORT</span>
          </button>

          <button
            onClick={() => {
              setExamDate(getLocalDateString());
              setIsModalOpen(true);
            }}
            className={`px-4 sm:px-5 py-3 rounded-2xl text-black font-extrabold font-mono text-xs transition-all flex items-center space-x-2 shadow-lg shadow-amber-500/20 cursor-pointer active:scale-95 whitespace-nowrap shrink-0 ${
              isLight
                ? 'bg-amber-500 hover:bg-amber-600'
                : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400'
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>RECORD EXAM IN GRADEBOOK</span>
          </button>
        </div>
      </div>

      {/* Dynamic Summary Metric Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className={`p-5 rounded-2xl border space-y-1 shadow-lg transition-all ${
            isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-mono font-bold ${
                isLight ? 'text-zinc-500' : 'text-zinc-400'
              }`}
            >
              {hasActiveFilters ? 'FILTERED EXAMS' : 'TOTAL RECORDED EXAMS'}
            </span>
            <BookOpen className={`w-4 h-4 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
          </div>
          <div className="flex items-baseline space-x-2">
            <span
              className={`text-3xl font-extrabold font-mono ${
                isLight ? 'text-zinc-900' : 'text-white'
              }`}
            >
              {filteredExams.length}
            </span>
            {hasActiveFilters && (
              <span className={`text-xs font-mono ${isLight ? 'text-zinc-500' : 'text-zinc-500'}`}>
                of {examScores.length} total
              </span>
            )}
          </div>
        </div>

        <div
          className={`p-5 rounded-2xl border space-y-1 shadow-lg transition-all ${
            isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-mono font-bold ${
                isLight ? 'text-zinc-500' : 'text-zinc-400'
              }`}
            >
              {hasActiveFilters ? 'FILTERED AVERAGE' : 'AVERAGE MOCK RATING'}
            </span>
            <Percent className={`w-4 h-4 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
          </div>
          <div className="flex items-baseline space-x-2">
            <span
              className={`text-3xl font-extrabold font-mono ${
                Number(avgPct) >= 70
                  ? isLight
                    ? 'text-emerald-600'
                    : 'text-emerald-400'
                  : isLight
                  ? 'text-amber-600'
                  : 'text-amber-400'
              }`}
            >
              {avgPct}%
            </span>
            {hasActiveFilters && (
              <span className={`text-xs font-mono ${isLight ? 'text-zinc-500' : 'text-zinc-500'}`}>
                (Overall: {overallAvgPct}%)
              </span>
            )}
          </div>
        </div>

        <div
          className={`p-5 rounded-2xl border space-y-1 shadow-lg transition-all ${
            isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-mono font-bold ${
                isLight ? 'text-zinc-500' : 'text-zinc-400'
              }`}
            >
              PRC PASSING RATE
            </span>
            <Award className={`w-4 h-4 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
          </div>
          <div className="flex items-baseline space-x-2">
            <span
              className={`text-3xl font-extrabold font-mono ${
                passRate >= 70
                  ? isLight
                    ? 'text-emerald-600'
                    : 'text-emerald-400'
                  : isLight
                  ? 'text-amber-600'
                  : 'text-amber-400'
              }`}
            >
              {passRate}%
            </span>
            <span className={`text-xs font-mono ${isLight ? 'text-zinc-500' : 'text-zinc-500'}`}>
              ({passedCount}/{filteredExams.length} passed)
            </span>
          </div>
        </div>
      </div>

      {/* SMART GRAPH FOR VISUAL SCORE PRESENTATION & DIFFERENCES */}
      <div
        className={`p-5 sm:p-6 rounded-3xl border shadow-xl space-y-5 transition-all min-w-0 overflow-hidden ${
          isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/90 border-zinc-800'
        }`}
      >
        {/* Graph Header with View Toggle Tabs */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b pb-4 border-zinc-800/60 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center space-x-2">
              <div
                className={`p-1.5 rounded-xl shrink-0 ${
                  isLight ? 'bg-amber-100 text-amber-800' : 'bg-amber-500/20 text-amber-400'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
              </div>
              <h3
                className={`font-extrabold text-base ${
                  isLight ? 'text-zinc-900' : 'text-white'
                }`}
              >
                Smart Score Analytics Graph
              </h3>
            </div>
            <p className={`text-xs mt-0.5 font-mono ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
              Comparative visual breakdown showing differences across exam formats and subject clusters
            </p>
          </div>

          {/* Graph Mode Buttons */}
          <div
            className={`flex flex-wrap items-center gap-1 p-1 rounded-2xl border self-start xl:self-auto max-w-full text-xs font-mono font-bold ${
              isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
            }`}
          >
            <button
              onClick={() => setGraphMode('timeline')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center space-x-1.5 whitespace-nowrap ${
                graphMode === 'timeline'
                  ? 'bg-amber-500 text-black shadow-sm font-extrabold'
                  : isLight
                  ? 'text-zinc-600 hover:text-zinc-900'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 shrink-0" />
              <span>Multi-Series Trendline</span>
            </button>
            <button
              onClick={() => setGraphMode('area')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                graphMode === 'area'
                  ? 'bg-amber-500 text-black shadow-sm font-extrabold'
                  : isLight
                  ? 'text-zinc-600 hover:text-zinc-900'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              By Subject Area
            </button>
            <button
              onClick={() => setGraphMode('type')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                graphMode === 'type'
                  ? 'bg-amber-500 text-black shadow-sm font-extrabold'
                  : isLight
                  ? 'text-zinc-600 hover:text-zinc-900'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              By Exam Type
            </button>
          </div>
        </div>

        {/* 2. SUBJECT AREA COMPARISON GRAPH */}
        {graphMode === 'area' && (
          <div className="space-y-4">
            <div className="text-xs font-mono text-zinc-400 flex flex-wrap items-center justify-between gap-2">
              <span>COMPARATIVE RATINGS BY CELE CLUSTER (VS 70% PASSING BENCHMARK)</span>
              <span className="text-amber-400 font-bold whitespace-nowrap">Passing Line: 70.0%</span>
            </div>

            <div className="space-y-3.5">
              {areaGraphData.map((d) => {
                const hasExams = d.count > 0;
                const isPassed = d.avg >= 70;
                return (
                  <div
                    key={d.area}
                    className={`p-4 rounded-2xl border space-y-2 ${
                      isLight ? 'bg-zinc-50/70 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 font-mono text-xs">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`font-black uppercase px-2 py-0.5 rounded text-[10px] ${
                            d.area === 'PSAD'
                              ? isLight
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-emerald-500/20 text-emerald-400'
                              : d.area === 'HPGE'
                              ? isLight
                                ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                : 'bg-blue-500/20 text-blue-400'
                              : d.area === 'MSTE'
                              ? isLight
                                ? 'bg-orange-100 text-orange-800 border border-orange-200'
                                : 'bg-orange-500/20 text-orange-400'
                              : d.area === 'All 3 Areas'
                              ? isLight
                                ? 'bg-cyan-100 text-cyan-800 border border-cyan-200'
                                : 'bg-cyan-500/20 text-cyan-400'
                              : isLight
                              ? 'bg-purple-100 text-purple-800 border border-purple-200'
                              : 'bg-purple-500/20 text-purple-400'
                          }`}
                        >
                          {d.area}
                        </span>
                        <span className={`font-bold ${isLight ? 'text-zinc-800' : 'text-white'}`}>
                          {d.area === 'PSAD'
                            ? 'Structural Analysis & Design'
                            : d.area === 'HPGE'
                            ? 'Hydraulics & Geotechnical'
                            : d.area === 'MSTE'
                            ? 'Mathematics, Surveying & Highway'
                            : d.area === 'All 3 Areas'
                            ? 'All 3 Areas (MSTE + PSAD + HPGE)'
                            : 'Board Exam GWA (Combined)'}
                        </span>
                        <span className={`text-[11px] ${isLight ? 'text-zinc-500' : 'text-zinc-500'}`}>
                          ({d.count} exams)
                        </span>
                      </div>

                      <div className="flex items-center space-x-3 self-end sm:self-auto">
                        <span
                          className={`text-base font-extrabold ${
                            isPassed
                              ? isLight
                                ? 'text-emerald-700'
                                : 'text-emerald-400'
                              : isLight
                              ? 'text-amber-700'
                              : 'text-amber-400'
                          }`}
                        >
                          {hasExams ? `${d.avg}%` : '0.0%'}
                        </span>
                        {hasExams && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              d.diffFromTarget >= 0
                                ? isLight
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : 'bg-emerald-500/20 text-emerald-400'
                                : isLight
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : 'bg-rose-500/20 text-rose-400'
                            }`}
                          >
                            {d.diffFromTarget >= 0 ? `+${d.diffFromTarget}%` : `${d.diffFromTarget}%`} vs Target
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Progress Bar with 70% threshold needle */}
                    <div
                      className={`w-full h-3 rounded-full overflow-hidden relative border ${
                        isLight ? 'bg-zinc-200 border-zinc-200' : 'bg-zinc-900 border-zinc-800'
                      }`}
                    >
                      {/* 70% Benchmark Line */}
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-amber-400 z-10 shadow-[0_0_4px_rgba(251,191,36,0.8)]"
                        style={{ left: '70%' }}
                      />
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          isPassed
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                            : hasExams
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                            : 'bg-transparent'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, d.avg))}%` }}
                      />
                    </div>

                    {hasExams && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-zinc-500 pt-0.5">
                        <span>Range: {d.lowest}% (Lowest) &mdash; {d.highest}% (Highest)</span>
                        <span>
                          {d.diffFromOverall >= 0
                            ? `+${d.diffFromOverall}% above overall GWA`
                            : `${d.diffFromOverall}% below overall GWA`}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. EXAM TYPE COMPARISON GRAPH */}
        {graphMode === 'type' && (
          <div className="space-y-4 min-w-0 max-w-full">
            <div className="text-xs font-mono text-zinc-400 flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0">COMPARATIVE RATINGS BY TEST FORMAT (MOCKBOARD VS QUIZ VS SIMULATION)</span>
              <span className="text-amber-400 font-bold shrink-0">Target: &ge; 70%</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 min-w-0 max-w-full">
              {typeGraphData.map((d) => {
                const hasExams = d.count > 0;
                const isPassed = d.avg >= 70;

                return (
                  <div
                    key={d.type}
                    className={`p-4 rounded-2xl border space-y-2.5 overflow-hidden min-w-0 max-w-full ${
                      isLight ? 'bg-zinc-50/70 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span
                        className={`font-mono font-bold text-xs truncate min-w-0 max-w-full ${
                          isLight ? 'text-zinc-900' : 'text-white'
                        }`}
                      >
                        {d.type}
                      </span>
                      <span className={`text-[10px] font-mono shrink-0 ${isLight ? 'text-zinc-500' : 'text-zinc-500'}`}>
                        {d.count} exam{d.count === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between font-mono">
                      <span
                        className={`text-2xl font-black ${
                          isPassed
                            ? isLight
                              ? 'text-emerald-700'
                              : 'text-emerald-400'
                            : isLight
                            ? 'text-amber-700'
                            : 'text-amber-400'
                        }`}
                      >
                        {hasExams ? `${d.avg}%` : 'N/A'}
                      </span>
                      {hasExams && (
                        <span
                          className={`text-[10px] font-bold ${
                            d.diffFromTarget >= 0
                              ? isLight
                                ? 'text-emerald-700'
                                : 'text-emerald-400'
                              : isLight
                              ? 'text-rose-700'
                              : 'text-rose-400'
                          }`}
                        >
                          {d.diffFromTarget >= 0 ? `+${d.diffFromTarget}%` : `${d.diffFromTarget}%`} vs 70%
                        </span>
                      )}
                    </div>

                    {/* Bar */}
                    <div
                      className={`w-full h-2 rounded-full overflow-hidden relative border ${
                        isLight ? 'bg-zinc-200 border-zinc-200' : 'bg-zinc-900 border-zinc-800'
                      }`}
                    >
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-zinc-500 z-10"
                        style={{ left: '70%' }}
                      />
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isPassed
                            ? 'bg-emerald-500'
                            : hasExams
                            ? 'bg-amber-500'
                            : 'bg-transparent'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, d.avg))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. MULTI-SERIES SCORE PROGRESSION OVER TIME (TRENDLINE) */}
        {graphMode === 'timeline' && (
          <div className="space-y-5 min-w-0 max-w-full">
            {/* Trendline Controls Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-2 border-b border-zinc-800/50 min-w-0 max-w-full">
              {/* Left: Legend & Subject Series Toggles */}
              <div className="space-y-1.5 min-w-0 max-w-full">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs font-mono font-extrabold uppercase tracking-wider ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                    Active Subject Series (Click to Toggle)
                  </span>
                  <div className="flex items-center space-x-1 text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={handleSelectAllTrendSeries}
                      className="text-amber-500 hover:underline cursor-pointer font-bold"
                    >
                      All
                    </button>
                    <span className="text-zinc-600">&bull;</span>
                    <span className={`text-[10px] ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                      {selectedTrendSeries.length} of {TREND_SUBJECTS.length} visible
                    </span>
                  </div>
                </div>

                {/* Subject Series Legend Badges */}
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  {TREND_SUBJECTS.map((sub) => {
                    const isSelected = selectedTrendSeries.includes(sub.code);
                    const stats = trendlineProcessedData.areaStats[sub.code];
                    const count = stats?.count || 0;

                    return (
                      <div
                        key={sub.code}
                        className="inline-flex items-center rounded-xl border transition-all text-xs font-mono group"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleTrendSeries(sub.code)}
                          className={`px-2.5 py-1 rounded-l-xl flex items-center space-x-1.5 transition-all cursor-pointer ${
                            isSelected
                              ? isLight
                                ? `${sub.badgeBgLight} font-bold shadow-sm`
                                : `${sub.badgeBg} font-bold shadow-sm`
                              : isLight
                              ? 'bg-zinc-100 border-zinc-200 text-zinc-400 hover:text-zinc-700'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                          }`}
                          title={`Toggle ${sub.name} on trendline`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 transition-transform group-hover:scale-110"
                            style={{
                              backgroundColor: isSelected ? sub.color : '#71717a',
                              boxShadow: isSelected ? `0 0 6px ${sub.color}88` : 'none',
                            }}
                          />
                          <span>{sub.short}</span>
                          <span className={`text-[10px] px-1 rounded ${
                            isSelected
                              ? isLight ? 'bg-white/70' : 'bg-black/40'
                              : 'bg-zinc-800/40 text-zinc-500'
                          }`}>
                            {count}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleIsolateTrendSeries(sub.code)}
                          className={`px-1.5 py-1 text-[10px] rounded-r-xl border-l transition-all cursor-pointer font-bold ${
                            isSelected
                              ? isLight
                                ? 'bg-white/80 hover:bg-white text-zinc-700 border-amber-200'
                                : 'bg-black/30 hover:bg-black/60 text-zinc-300 border-zinc-700'
                              : isLight
                              ? 'bg-zinc-100 text-zinc-400 border-zinc-200 hover:text-zinc-700'
                              : 'bg-zinc-950 text-zinc-500 border-zinc-800 hover:text-zinc-300'
                          }`}
                          title={`Isolate ${sub.short} exclusively`}
                        >
                          Solo
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Timeframe & View Mode Selectors */}
              <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                {/* View Mode Toggle (Date Timeline vs Attempt Sequence) */}
                <div
                  className={`flex items-center p-0.5 rounded-xl border text-[11px] font-mono font-bold ${
                    isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setTrendViewMode('chronological')}
                    className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                      trendViewMode === 'chronological'
                        ? 'bg-amber-500 text-black shadow-sm font-extrabold'
                        : isLight
                        ? 'text-zinc-600 hover:text-zinc-900'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                    title="Plot score progression by actual calendar dates"
                  >
                    Dates
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrendViewMode('attempt')}
                    className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                      trendViewMode === 'attempt'
                        ? 'bg-amber-500 text-black shadow-sm font-extrabold'
                        : isLight
                        ? 'text-zinc-600 hover:text-zinc-900'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                    title="Align attempts #1, #2, #3 across subjects for comparison"
                  >
                    Attempts
                  </button>
                </div>

                {/* Timeframe Scope Selector */}
                <div
                  className={`flex items-center p-0.5 rounded-xl border text-[11px] font-mono font-bold ${
                    isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setTrendTimeframe('10')}
                    className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                      trendTimeframe === '10'
                        ? 'bg-amber-500 text-black shadow-sm font-extrabold'
                        : isLight
                        ? 'text-zinc-600 hover:text-zinc-900'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Last 10
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrendTimeframe('20')}
                    className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                      trendTimeframe === '20'
                        ? 'bg-amber-500 text-black shadow-sm font-extrabold'
                        : isLight
                        ? 'text-zinc-600 hover:text-zinc-900'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Last 20
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrendTimeframe('all')}
                    className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                      trendTimeframe === 'all'
                        ? 'bg-amber-500 text-black shadow-sm font-extrabold'
                        : isLight
                        ? 'text-zinc-600 hover:text-zinc-900'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    All ({examScores.length})
                  </button>
                </div>
              </div>
            </div>

            {/* SVG MULTI-SERIES TRENDLINE CANVAS */}
            {trendlineProcessedData.scopedExams.length > 0 ? (
              <div
                className={`relative rounded-2xl border p-2 sm:p-4 transition-all overflow-hidden min-w-0 max-w-full ${
                  isLight ? 'bg-zinc-50/60 border-zinc-200' : 'bg-zinc-950/80 border-zinc-800'
                }`}
              >
                {/* SVG Chart */}
                <div className="w-full max-w-full overflow-x-auto">
                  <svg
                    viewBox="0 0 860 280"
                    className="w-full h-56 sm:h-64 md:h-72 select-none"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      {/* Gradient fills for each subject (Blue for HPGE, Green for PSAD, Orange for MSTE, Purple for GWA) */}
                      <linearGradient id={gradPsadId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id={gradHpgeId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id={gradMsteId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f97316" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id={gradAll3Id} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id={gradGwaId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity="0.0" />
                      </linearGradient>

                      {/* Drop shadow for hovering nodes */}
                      <filter id={nodeGlowId} x="-50%" y="-50%" width="200%" height="200%">
                        <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#f59e0b" floodOpacity="0.6" />
                      </filter>
                    </defs>

                    {/* Chart Geometry constants:
                        padLeft: 46, padRight: 24, padTop: 22, padBottom: 38
                        chartWidth: 790, chartHeight: 220
                    */}

                    {/* Horizontal Gridlines & Y-Axis Labels */}
                    {[
                      { pct: 100, label: '100%' },
                      { pct: 75, label: '75%' },
                      { pct: 70, label: '70% PRC' },
                      { pct: 50, label: '50%' },
                      { pct: 25, label: '25%' },
                      { pct: 0, label: '0%' },
                    ].map((grid) => {
                      const yPos = 22 + 220 * (1 - grid.pct / 100);
                      const isPassingLine = grid.pct === 70;

                      return (
                        <g key={grid.pct}>
                          <line
                            x1="46"
                            y1={yPos}
                            x2="836"
                            y2={yPos}
                            stroke={
                              isPassingLine
                                ? '#f59e0b'
                                : isLight
                                ? 'rgba(0, 0, 0, 0.08)'
                                : 'rgba(255, 255, 255, 0.08)'
                            }
                            strokeWidth={isPassingLine ? '1.5' : '1'}
                            strokeDasharray={isPassingLine ? '5,4' : '2,4'}
                          />
                          <text
                            x="40"
                            y={yPos + 3.5}
                            textAnchor="end"
                            fill={isPassingLine ? '#f59e0b' : isLight ? '#78716c' : '#71717a'}
                            fontSize="9"
                            fontFamily="monospace"
                            fontWeight={isPassingLine ? 'bold' : 'normal'}
                          >
                            {grid.label}
                          </text>
                        </g>
                      );
                    })}

                    {/* 70% PRC Benchmark Indicator Badge on Right Edge */}
                    <g transform="translate(730, 78)">
                      <rect
                        x="-10"
                        y="-10"
                        width="114"
                        height="18"
                        rx="5"
                        fill={isLight ? '#fef3c7' : '#451a03'}
                        stroke="#f59e0b"
                        strokeWidth="1"
                      />
                      <text
                        x="47"
                        y="2.5"
                        textAnchor="middle"
                        fill="#f59e0b"
                        fontSize="8.5"
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        PRC 70% PASSING LINE
                      </text>
                    </g>

                    {/* Multi-Series Line Plots */}
                    {TREND_SUBJECTS.map((sub) => {
                      if (!selectedTrendSeries.includes(sub.code)) return null;

                      // Extract points for this subject
                      const scoped = trendlineProcessedData.scopedExams;
                      let seriesPoints: Array<{
                        x: number;
                        y: number;
                        exam: ExamScoreRecord;
                        attemptNumber: number;
                      }> = [];

                      if (trendViewMode === 'chronological') {
                        // Chronological mode: x mapped by overall chronological index
                        const totalChron = Math.max(1, scoped.length);
                        seriesPoints = scoped
                          .map((ex, idx) => ({
                            ex,
                            idx,
                          }))
                          .filter((item) => item.ex.area === sub.code)
                          .map((item, areaIdx) => {
                            const x =
                              totalChron === 1
                                ? 46 + 790 / 2
                                : 46 + (item.idx / (totalChron - 1)) * 790;
                            const y = 22 + 220 * (1 - Math.min(100, Math.max(0, item.ex.percentage)) / 100);
                            return {
                              x,
                              y,
                              exam: item.ex,
                              attemptNumber: areaIdx + 1,
                            };
                          });
                      } else {
                        // Attempt sequence mode: x mapped by attempt index
                        const areaExams = scoped.filter((e) => e.area === sub.code);
                        const maxAttempts = Math.max(1, trendlineProcessedData.maxAttempts);

                        seriesPoints = areaExams.map((ex, attemptIdx) => {
                          const x =
                            maxAttempts === 1
                              ? 46 + 790 / 2
                              : 46 + (attemptIdx / Math.max(1, maxAttempts - 1)) * 790;
                          const y = 22 + 220 * (1 - Math.min(100, Math.max(0, ex.percentage)) / 100);
                          return {
                            x,
                            y,
                            exam: ex,
                            attemptNumber: attemptIdx + 1,
                          };
                        });
                      }

                      if (seriesPoints.length === 0) return null;

                      // Smooth Bezier path string
                      let pathD = `M ${seriesPoints[0].x.toFixed(1)} ${seriesPoints[0].y.toFixed(1)}`;
                      for (let i = 0; i < seriesPoints.length - 1; i++) {
                        const p0 = seriesPoints[i];
                        const p1 = seriesPoints[i + 1];
                        const cpX = ((p0.x + p1.x) / 2).toFixed(1);
                        pathD += ` C ${cpX} ${p0.y.toFixed(1)}, ${cpX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
                      }

                      // Area gradient path closed at bottom y = 242 (22 + 220)
                      const areaD =
                        seriesPoints.length > 1
                          ? `${pathD} L ${seriesPoints[seriesPoints.length - 1].x.toFixed(1)} 242 L ${seriesPoints[0].x.toFixed(1)} 242 Z`
                          : '';

                      return (
                        <g key={`series-${sub.code}`}>
                          {/* Shaded Area fill under curve */}
                          {areaD && (
                            <path
                              d={areaD}
                              fill={`url(#${sub.gradientId})`}
                              opacity="0.6"
                              className="transition-all duration-300"
                            />
                          )}

                          {/* Line Path */}
                          {seriesPoints.length > 1 && (
                            <path
                              d={pathD}
                              fill="none"
                              stroke={sub.stroke}
                              strokeWidth="2.75"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="transition-all duration-300 drop-shadow-md"
                            />
                          )}

                          {/* Single-point guide line */}
                          {seriesPoints.length === 1 && (
                            <line
                              x1={seriesPoints[0].x - 20}
                              y1={seriesPoints[0].y}
                              x2={seriesPoints[0].x + 20}
                              y2={seriesPoints[0].y}
                              stroke={sub.stroke}
                              strokeWidth="2"
                              strokeDasharray="3,3"
                            />
                          )}

                          {/* Data Points */}
                          {seriesPoints.map((pt, pIdx) => {
                            const isLatest = pIdx === seriesPoints.length - 1;
                            const isHovered = hoveredTrendPoint?.id === pt.exam.id;
                            const passed = pt.exam.percentage >= 70;

                            return (
                              <g key={`pt-${sub.code}-${pt.exam.id || pIdx}`}>
                                {/* Pulsing halo on latest point */}
                                {isLatest && (
                                  <circle
                                    cx={pt.x}
                                    cy={pt.y}
                                    r="8"
                                    fill={sub.color}
                                    opacity="0.25"
                                    className="animate-ping"
                                  />
                                )}

                                {/* Main Data Circle */}
                                <circle
                                  cx={pt.x}
                                  cy={pt.y}
                                  r={isHovered ? 6.5 : isLatest ? 5.5 : 4}
                                  fill={sub.color}
                                  stroke={isLight ? '#ffffff' : '#09090b'}
                                  strokeWidth={isHovered ? '2.5' : '2'}
                                  className="cursor-pointer transition-transform duration-150 hover:scale-125"
                                  onMouseEnter={() =>
                                    setHoveredTrendPoint({
                                      id: pt.exam.id,
                                      area: pt.exam.area,
                                      type: pt.exam.type,
                                      date: pt.exam.date,
                                      percentage: pt.exam.percentage,
                                      correctItems: pt.exam.correctItems,
                                      totalItems: pt.exam.totalItems,
                                      notes: pt.exam.notes,
                                      x: pt.x,
                                      y: pt.y,
                                      passed,
                                    })
                                  }
                                  onMouseLeave={() => setHoveredTrendPoint(null)}
                                  onClick={() =>
                                    setHoveredTrendPoint({
                                      id: pt.exam.id,
                                      area: pt.exam.area,
                                      type: pt.exam.type,
                                      date: pt.exam.date,
                                      percentage: pt.exam.percentage,
                                      correctItems: pt.exam.correctItems,
                                      totalItems: pt.exam.totalItems,
                                      notes: pt.exam.notes,
                                      x: pt.x,
                                      y: pt.y,
                                      passed,
                                    })
                                  }
                                />
                              </g>
                            );
                          })}
                        </g>
                      );
                    })}

                    {/* X-Axis Dates or Attempt Numbers */}
                    {trendViewMode === 'chronological' ? (
                      // Chronological date labels (pick up to 7 evenly spaced dates)
                      (() => {
                        const exams = trendlineProcessedData.scopedExams;
                        const count = exams.length;
                        if (count === 0) return null;
                        const step = Math.max(1, Math.floor(count / 6));
                        const labelIndices = [0];
                        for (let k = step; k < count - 1; k += step) {
                          labelIndices.push(k);
                        }
                        if (count > 1 && !labelIndices.includes(count - 1)) {
                          labelIndices.push(count - 1);
                        }

                        return labelIndices.map((idx) => {
                          const ex = exams[idx];
                          const x = count === 1 ? 46 + 790 / 2 : 46 + (idx / (count - 1)) * 790;
                          const rawDate = ex.date || '';
                          const label = rawDate ? rawDate.slice(5) : `#${idx + 1}`;

                          return (
                            <text
                              key={`xlabel-${idx}`}
                              x={x}
                              y="262"
                              textAnchor="middle"
                              fill={isLight ? '#78716c' : '#71717a'}
                              fontSize="8.5"
                              fontFamily="monospace"
                            >
                              {label}
                            </text>
                          );
                        });
                      })()
                    ) : (
                      // Attempt number labels
                      (() => {
                        const maxAttempts = trendlineProcessedData.maxAttempts;
                        const labels = Array.from({ length: maxAttempts }, (_, i) => i + 1);
                        return labels.map((attemptNum, i) => {
                          const x =
                            maxAttempts === 1
                              ? 46 + 790 / 2
                              : 46 + (i / Math.max(1, maxAttempts - 1)) * 790;
                          return (
                            <text
                              key={`xattempt-${attemptNum}`}
                              x={x}
                              y="262"
                              textAnchor="middle"
                              fill={isLight ? '#78716c' : '#71717a'}
                              fontSize="8.5"
                              fontFamily="monospace"
                            >
                              Att #{attemptNum}
                            </text>
                          );
                        });
                      })()
                    )}
                  </svg>
                </div>

                {/* Floating Interactive Tooltip */}
                {hoveredTrendPoint && (
                  <div
                    className={`absolute z-30 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-3 px-3 py-2 rounded-xl border shadow-2xl font-mono text-xs max-w-[calc(100%-1rem)] sm:max-w-xs transition-all duration-150 ${
                      isLight
                        ? 'bg-white/95 border-amber-300 text-zinc-900 shadow-stone-300'
                        : 'bg-zinc-900/95 border-amber-500/50 text-white shadow-black'
                    }`}
                    style={{
                      left: `${Math.min(92, Math.max(8, (hoveredTrendPoint.x / 860) * 100))}%`,
                      top: `${Math.max(10, (hoveredTrendPoint.y / 280) * 100)}%`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 border-b pb-1 mb-1 border-zinc-700/40">
                      <span className="font-extrabold text-amber-500">
                        {hoveredTrendPoint.area}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {hoveredTrendPoint.date || 'Recorded Date'}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-black">
                        {hoveredTrendPoint.percentage}%
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          hoveredTrendPoint.passed
                            ? isLight ? 'text-emerald-700' : 'text-emerald-400'
                            : isLight ? 'text-rose-700' : 'text-rose-400'
                        }`}
                      >
                        {hoveredTrendPoint.passed ? '✓ PASSED (≥70%)' : '⚠️ BELOW 70%'}
                      </span>
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">
                      {hoveredTrendPoint.correctItems} / {hoveredTrendPoint.totalItems} items ({hoveredTrendPoint.type})
                    </div>
                    {hoveredTrendPoint.notes && (
                      <div className="text-[10px] italic text-zinc-500 mt-1 truncate max-w-[200px]">
                        &ldquo;{hoveredTrendPoint.notes}&rdquo;
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* Empty State when no scores exist */
              <div
                className={`p-8 rounded-2xl border text-center space-y-4 ${
                  isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-500 flex items-center justify-center mx-auto">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div className="max-w-md mx-auto space-y-1">
                  <h4 className={`font-bold font-mono text-sm ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                    No Exam Progress Records Yet
                  </h4>
                  <p className={`text-xs font-mono ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                    Record mockboard exams or load sample data to visualize your multi-series performance trendline across PSAD, HPGE, and MSTE.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleSeedDemoScores}
                    className={`px-4 py-2 rounded-xl text-black font-mono font-extrabold text-xs shadow-lg hover:brightness-110 cursor-pointer flex items-center space-x-1.5 ${
                      isLight
                        ? 'bg-amber-500 hover:bg-amber-600'
                        : 'bg-gradient-to-r from-amber-500 to-orange-500'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Load Benchmark Demo Records</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className={`px-4 py-2 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                      isLight
                        ? 'bg-white hover:bg-zinc-100 border-zinc-300 text-zinc-800'
                        : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                    }`}
                  >
                    Record First Score
                  </button>
                </div>
              </div>
            )}

            {/* PERFORMANCE PATTERN & VELOCITY INSIGHTS CARDS */}
            <div className="space-y-2.5 min-w-0 max-w-full">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-zinc-400">
                <span className="flex items-center space-x-1.5 min-w-0">
                  <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>PERFORMANCE PATTERN & VELOCITY BREAKDOWN</span>
                </span>
                <span className="text-[11px] text-zinc-500 shrink-0">
                  Target: &ge; 70.0% PRC Passing GWA
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 min-w-0 max-w-full">
                {TREND_SUBJECTS.map((sub) => {
                  const stats = trendlineProcessedData.areaStats[sub.code];
                  const hasTests = (stats?.count || 0) > 0;
                  const delta = stats?.delta || 0;
                  const isUp = delta > 0;
                  const isPassing = (stats?.latestPct || 0) >= 70;

                  return (
                    <div
                      key={`card-${sub.code}`}
                      className={`p-3.5 rounded-2xl border transition-all space-y-2 relative overflow-hidden min-w-0 max-w-full ${
                        isLight ? 'bg-zinc-50/70 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
                      }`}
                    >
                      {/* Top decorative color strip */}
                      <div
                        className="absolute top-0 inset-x-0 h-1"
                        style={{ backgroundColor: sub.color }}
                      />

                      {/* Header */}
                      <div className="flex items-center justify-between pt-0.5">
                        <span
                          className={`text-xs font-mono font-extrabold ${
                            isLight ? 'text-zinc-900' : 'text-white'
                          }`}
                        >
                          {sub.short}
                        </span>
                        {hasTests && (
                          <span
                            className={`inline-flex items-center text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                              isUp
                                ? isLight
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-emerald-500/20 text-emerald-400'
                                : delta < 0
                                ? isLight
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-rose-500/20 text-rose-400'
                                : isLight
                                ? 'bg-zinc-200 text-zinc-700'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {isUp ? <ArrowUpRight className="w-3 h-3 mr-0.5" /> : delta < 0 ? <ArrowDownRight className="w-3 h-3 mr-0.5" /> : null}
                            {isUp ? `+${delta}%` : `${delta}%`}
                          </span>
                        )}
                      </div>

                      {/* Score Metrics */}
                      <div className="flex items-baseline justify-between font-mono">
                        <div>
                          <div className="text-[10px] text-zinc-500 uppercase">Latest Score</div>
                          <div
                            className={`text-xl font-black ${
                              isPassing
                                ? isLight ? 'text-emerald-700' : 'text-emerald-400'
                                : hasTests
                                ? isLight ? 'text-amber-700' : 'text-amber-400'
                                : isLight ? 'text-zinc-400' : 'text-zinc-600'
                            }`}
                          >
                            {hasTests ? `${stats.latestPct}%` : 'No data'}
                          </div>
                        </div>

                        {hasTests && (
                          <div className="text-right">
                            <div className="text-[10px] text-zinc-500 uppercase">Initial &rarr; Peak</div>
                            <div className="text-xs font-bold text-zinc-400">
                              {stats.firstPct}% &rarr; <span className="text-amber-400">{stats.peak}%</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Mini Progress Bar showing relative position vs 70% threshold */}
                      {hasTests ? (
                        <div className="space-y-1 pt-1">
                          <div
                            className={`w-full h-1.5 rounded-full overflow-hidden relative border ${
                              isLight ? 'bg-zinc-200 border-zinc-200' : 'bg-zinc-900 border-zinc-800'
                            }`}
                          >
                            <div
                              className="absolute top-0 bottom-0 w-0.5 bg-zinc-500 z-10"
                              style={{ left: '70%' }}
                              title="70% passing threshold"
                            />
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${Math.min(100, Math.max(0, stats.latestPct))}%`,
                                backgroundColor: sub.color,
                              }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[9px] font-mono text-zinc-500">
                            <span>{stats.count} exam{stats.count === 1 ? '' : 's'} recorded</span>
                            <span>{stats.passingCount} passed (&ge;70%)</span>
                          </div>
                        </div>
                      ) : (
                        <p className={`text-[10px] font-mono italic pt-1 ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>
                          No recorded scores yet.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* COMPACT & SLEEK FILTER TOOLBAR */}
      <div
        className={`p-4 rounded-2xl border shadow-lg space-y-3 transition-all overflow-hidden min-w-0 max-w-full ${
          isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/90 border-zinc-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center space-x-2 text-xs font-mono font-bold">
            <Filter className={`w-3.5 h-3.5 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
            <span className={isLight ? 'text-zinc-900' : 'text-white'}>Filter Scores</span>
            {hasActiveFilters && (
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full ${
                  isLight ? 'bg-amber-100 text-amber-900' : 'bg-amber-500/20 text-amber-400'
                }`}
              >
                {filteredExams.length} matches
              </span>
            )}
          </div>

          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="text-xs font-mono font-bold text-amber-500 hover:underline flex items-center space-x-1 cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Compact Dropdown Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-mono">
          {/* Dropdown for Subject Area (Per user request: compact dropdown instead of big pills) */}
          <div className="relative">
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className={`w-full p-2.5 pl-3 pr-8 rounded-xl border font-bold focus:outline-none focus:border-amber-500 transition-colors appearance-none ${
                selectedArea !== 'ALL'
                  ? isLight
                    ? 'bg-amber-50 border-amber-400 text-amber-900'
                    : 'bg-amber-500/15 border-amber-500/50 text-amber-400'
                  : isLight
                  ? 'bg-zinc-50 border-zinc-300 text-zinc-800'
                  : 'bg-zinc-950 border-zinc-800 text-white'
              }`}
            >
              <option value="ALL">All Subject Areas ({areaCounts.ALL})</option>
              <option value="PSAD">PSAD (Structures) ({areaCounts.PSAD})</option>
              <option value="HPGE">HPGE (Hydraulics) ({areaCounts.HPGE})</option>
              <option value="MSTE">MSTE (Math/Surveying) ({areaCounts.MSTE})</option>
              <option value="All 3 Areas">All 3 Areas (MSTE + PSAD + HPGE) ({areaCounts['All 3 Areas']})</option>
              <option value="Board Exam GWA">Board Exam GWA ({areaCounts['Board Exam GWA']})</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-3.5 text-zinc-400 pointer-events-none" />
          </div>

          {/* Dropdown for Exam Type */}
          <div className="relative">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className={`w-full p-2.5 pl-3 pr-8 rounded-xl border font-bold focus:outline-none focus:border-amber-500 transition-colors appearance-none ${
                selectedType !== 'ALL'
                  ? isLight
                    ? 'bg-amber-50 border-amber-400 text-amber-900'
                    : 'bg-amber-500/15 border-amber-500/50 text-amber-400'
                  : isLight
                  ? 'bg-zinc-50 border-zinc-300 text-zinc-800'
                  : 'bg-zinc-950 border-zinc-800 text-white'
              }`}
            >
              <option value="ALL">All Exam Types ({examScores.length})</option>
              {availableTypes.map((t) => (
                <option key={t} value={t}>
                  {t} {typeCounts[t] ? `(${typeCounts[t]})` : ''}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-3.5 text-zinc-400 pointer-events-none" />
          </div>

          {/* Sort By Dropdown */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className={`w-full p-2.5 pl-3 pr-8 rounded-xl border focus:outline-none focus:border-amber-500 appearance-none ${
                isLight
                  ? 'bg-zinc-50 border-zinc-300 text-zinc-800'
                  : 'bg-zinc-950 border-zinc-800 text-white'
              }`}
            >
              <option value="date-desc">Newest Date First</option>
              <option value="date-asc">Oldest Date First</option>
              <option value="score-desc">Rating % (High &rarr; Low)</option>
              <option value="score-asc">Rating % (Low &rarr; High)</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-3.5 text-zinc-400 pointer-events-none" />
          </div>

          {/* Compact Search Input */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, date..."
              className={`w-full p-2.5 pl-3 pr-8 rounded-xl border focus:outline-none focus:border-amber-500 ${
                isLight
                  ? 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder:text-zinc-400'
                  : 'bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-500'
              }`}
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className={`absolute right-2.5 top-2.5 cursor-pointer transition-colors ${
                  isLight ? 'text-zinc-500 hover:text-zinc-900' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <Search className="w-3.5 h-3.5 absolute right-3 top-3 text-zinc-500 pointer-events-none" />
            )}
          </div>
        </div>

        {/* Study Period Date-Range Filter (Syncs with Gradebook & PDF Report) */}
        <DateRangeFilter value={dateRange} onChange={setDateRange} isLight={isLight} />

        {/* PDF Export Watermark Setting */}
        <div
          className={`pt-3 mt-1 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isLight ? 'border-zinc-200' : 'border-zinc-800/80'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className={`w-4 h-4 shrink-0 ${
                pdfWatermarkEnabled
                  ? isLight
                    ? 'text-amber-700'
                    : 'text-amber-400'
                  : isLight
                  ? 'text-zinc-400'
                  : 'text-zinc-500'
              }`}
            />
            <div>
              <div
                className={`text-xs font-mono font-bold ${
                  isLight ? 'text-zinc-800' : 'text-zinc-200'
                }`}
              >
                PDF Report Watermark
              </div>
              <div className={`text-[11px] ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                Stamp a diagonal mark across exported PDF and print pages.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            {pdfWatermarkEnabled && (
              <input
                type="text"
                aria-label="Watermark label text"
                value={pdfWatermarkText}
                onChange={(e) => handleChangePdfWatermarkText(e.target.value)}
                placeholder={DEFAULT_WATERMARK_TEXT}
                maxLength={56}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono w-full sm:w-60 min-w-0 focus:outline-none focus:border-amber-500 ${
                  isLight
                    ? 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder:text-zinc-400'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-100 placeholder:text-zinc-500'
                }`}
              />
            )}

            <button
              type="button"
              role="switch"
              aria-checked={pdfWatermarkEnabled}
              onClick={() => handleTogglePdfWatermark(!pdfWatermarkEnabled)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-mono font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                pdfWatermarkEnabled
                  ? isLight
                    ? 'bg-amber-600 border-amber-600 text-[#fdfbf7]'
                    : 'bg-amber-500 border-amber-500 text-zinc-950'
                  : isLight
                  ? 'bg-zinc-100 hover:bg-zinc-200 border-zinc-300 text-zinc-700'
                  : 'bg-zinc-950 hover:bg-zinc-800 border-zinc-700 text-zinc-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  pdfWatermarkEnabled
                    ? isLight
                      ? 'bg-white'
                      : 'bg-zinc-950'
                    : isLight
                    ? 'bg-zinc-400'
                    : 'bg-zinc-500'
                }`}
              />
              <span>{pdfWatermarkEnabled ? 'Watermark: ON' : 'Watermark: OFF'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Scores Table / Card List */}
      <div
        className={`p-5 sm:p-6 rounded-2xl border space-y-4 shadow-xl overflow-hidden min-w-0 max-w-full ${
          isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/90 border-zinc-800'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            className={`font-bold text-base ${
              isLight ? 'text-zinc-900' : 'text-white'
            }`}
          >
            Historical Exam Submissions
          </h3>
          <span
            className={`text-xs font-mono ${
              isLight ? 'text-zinc-500' : 'text-zinc-400'
            }`}
          >
            {filteredExams.length} of {examScores.length} record{examScores.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="space-y-3 min-w-0 max-w-full">
          {filteredExams.map((exam) => {
            const passed = exam.percentage >= 70;

            return (
              <div
                key={exam.id}
                className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden min-w-0 max-w-full ${
                  isLight
                    ? 'bg-zinc-50/70 border-zinc-200 hover:border-zinc-300'
                    : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase shrink-0 ${
                        exam.area === 'PSAD'
                          ? isLight
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-emerald-500/20 text-emerald-400'
                          : exam.area === 'HPGE'
                          ? isLight
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'bg-blue-500/20 text-blue-400'
                          : exam.area === 'MSTE'
                          ? isLight
                            ? 'bg-orange-100 text-orange-800 border border-orange-200'
                            : 'bg-orange-500/20 text-orange-400'
                          : exam.area === 'All 3 Areas'
                          ? isLight
                            ? 'bg-cyan-100 text-cyan-800 border border-cyan-200'
                            : 'bg-cyan-500/20 text-cyan-400'
                          : isLight
                          ? 'bg-purple-100 text-purple-800 border border-purple-200'
                          : 'bg-purple-500/20 text-purple-400'
                      }`}
                    >
                      {exam.area}
                    </span>
                    <h4
                      className={`font-bold text-sm break-words ${
                        isLight ? 'text-zinc-900' : 'text-white'
                      }`}
                    >
                      {exam.gateTitle
                        ? `${exam.gateTitle}${exam.attemptNumber ? ` (Attempt #${exam.attemptNumber})` : ''}`
                        : exam.notes || `${exam.type} - ${exam.area}`}
                    </h4>
                  </div>
                  <span
                    className={`text-xs font-mono block break-words ${
                      isLight ? 'text-zinc-500' : 'text-zinc-500'
                    }`}
                  >
                    Type: <strong className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>{exam.type}</strong> &bull; Date: {exam.date}
                    {!(exam.gateTitle || exam.gateId) && (
                      <>
                        {' '}
                        &bull;{' '}
                        <span className="font-semibold text-amber-500">
                          {exam.category === 'terms' ? '📖 Terms' : '📐 Problems'}
                        </span>
                      </>
                    )}
                    {exam.isMonarchDomain && (
                      <>
                        {' '}
                        &bull;{' '}
                        <span className="font-semibold text-violet-400">Monarch&apos;s Domain</span>
                      </>
                    )}
                    {(() => {
                      const rewardInfo = ascensionState?.assessmentRewards?.[exam.id];
                      if (!rewardInfo || rewardInfo.rpAwarded <= 0) return null;
                      return (
                        <>
                          {' '}
                          &bull;{' '}
                          <span className="font-bold text-amber-500 tabular-nums">
                            +{rewardInfo.rpAwarded} Ascension RP
                          </span>
                        </>
                      );
                    })()}
                  </span>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0">
                  <div className="text-left sm:text-right">
                    <div
                      className={`font-mono text-xl font-extrabold ${
                        isLight ? 'text-zinc-900' : 'text-white'
                      }`}
                    >
                      {exam.correctItems} / {exam.totalItems}
                    </div>
                    <span
                      className={`text-xs font-mono font-bold ${
                        passed
                          ? isLight
                            ? 'text-emerald-600'
                            : 'text-emerald-400'
                          : isLight
                          ? 'text-amber-600'
                          : 'text-amber-400'
                      }`}
                    >
                      {exam.percentage.toFixed(1)}% {passed ? '(PASSED 🎯)' : '(BELOW 70%)'}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      onClick={() => handleOpenEdit(exam)}
                      className={`p-2 rounded-lg transition-colors cursor-pointer ${
                        isLight
                          ? 'bg-white hover:bg-amber-100 border border-zinc-200 text-zinc-600 hover:text-amber-700'
                          : 'bg-zinc-900 hover:bg-amber-500/20 text-zinc-400 hover:text-amber-400'
                      }`}
                      title="Edit score and exam details"
                      aria-label="Edit exam score"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => deleteExamScore(exam.id)}
                      className={`p-2 rounded-lg transition-colors cursor-pointer ${
                        isLight
                          ? 'bg-white hover:bg-rose-100 border border-zinc-200 text-zinc-500 hover:text-rose-600'
                          : 'bg-zinc-900 hover:bg-rose-950/40 text-zinc-500 hover:text-rose-400'
                      }`}
                      title="Delete record"
                      aria-label="Delete exam score"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredExams.length === 0 && examScores.length > 0 && (
            <div
              className={`py-12 text-center font-mono text-sm space-y-3 ${
                isLight ? 'text-zinc-500' : 'text-zinc-400'
              }`}
            >
              <AlertCircle className="w-8 h-8 mx-auto text-amber-500/70" />
              <p>No recorded exam scores match your active filters.</p>
              <div className="text-xs text-zinc-500">
                Area: <strong className="text-amber-400">{selectedArea}</strong> &bull; Type:{' '}
                <strong className="text-amber-400">{selectedType}</strong> &bull; Period:{' '}
                <strong className="text-amber-400">{formatDateRangeLabel(dateRange)}</strong>
              </div>
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl bg-amber-500 text-black font-extrabold text-xs cursor-pointer shadow-md shadow-amber-500/20 transition-all hover:bg-amber-400"
              >
                Reset Filters
              </button>
            </div>
          )}

          {examScores.length === 0 && (
            <div
              className={`py-12 text-center font-mono text-sm ${
                isLight ? 'text-zinc-400' : 'text-zinc-500'
              }`}
            >
              No exam records yet. Complete an exam in Mockboard Simulation or click &ldquo;RECORD EXAM IN GRADEBOOK&rdquo;!
            </div>
          )}
        </div>
      </div>

      {/* Add Exam Modal */}
      {isModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 landscape:p-2 overflow-y-auto"
        >
          <SwipeableModalCard
            onClose={() => setIsModalOpen(false)}
            isLight={isLight}
            className={`w-full max-w-md sm:max-w-xl landscape:max-w-4xl md:max-w-3xl border rounded-3xl p-5 sm:p-7 landscape:p-4 space-y-4 landscape:space-y-2.5 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[96vh] overflow-y-auto ${
              isLight
                ? 'bg-white border-zinc-300 text-zinc-900'
                : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div
              className={`flex items-center justify-between border-b pb-2.5 ${
                isLight ? 'border-zinc-200' : 'border-zinc-800'
              }`}
            >
              <div>
                <h3
                  className={`font-extrabold text-base sm:text-lg ${
                    isLight ? 'text-zinc-900' : 'text-white'
                  }`}
                >
                  Record Score in Gradebook
                </h3>
                <p className={`text-[10px] font-mono ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                  Instant visual grade entry &bull; Visible without scrolling in landscape
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className={`p-1.5 sm:p-2 rounded-xl cursor-pointer ${
                  isLight
                    ? 'text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 landscape:space-y-2.5 text-xs font-mono">
              <div className="grid grid-cols-1 landscape:grid-cols-2 md:grid-cols-2 gap-3.5 landscape:gap-4">
                {/* Left Column: Exam Identity & Subject */}
                <div className="space-y-3 landscape:space-y-2">
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      EXAM / SET TITLE
                    </label>
                    <input
                      type="text"
                      value={examName}
                      onChange={(e) => setExamName(e.target.value)}
                      placeholder="e.g. Megareview Pre-board 1 or Besavilla Drill"
                      className={`w-full p-2.5 sm:p-3 rounded-xl border focus:outline-none focus:border-amber-500 ${
                        isLight
                          ? 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder:text-zinc-400'
                          : 'bg-zinc-900 border-zinc-800 text-white'
                      }`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                        EXAM TYPE
                      </label>
                      <select
                        value={examType}
                        onChange={(e) => setExamType(e.target.value as any)}
                        className={`w-full p-2.5 sm:p-3 rounded-xl border font-bold focus:outline-none focus:border-amber-500 ${
                          isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                            : 'bg-zinc-900 border-zinc-800 text-white'
                        }`}
                      >
                        <option value="Mockboard">Mockboard Exam</option>
                        <option value="Quiz">Modular Quiz</option>
                        <option value="Official CELE Calculation">Full Diagnostic Simulation</option>
                        <option value="Practice Problems">Practice Problems</option>
                        <option value="Evaluation Exam">Evaluation Exam</option>
                        <option value="Preboards Exam">Preboards Exam</option>
                        <option value="Assessment">Assessment</option>
                      </select>
                    </div>

                    <div>
                      <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                        SUBJECT AREA
                      </label>
                      <select
                        value={area}
                        onChange={(e) => setArea(e.target.value as any)}
                        className={`w-full p-2.5 sm:p-3 rounded-xl border font-bold focus:outline-none focus:border-amber-500 ${
                          isLight
                            ? 'bg-zinc-50 border-zinc-300 text-amber-700'
                            : 'bg-zinc-900 border-zinc-800 text-amber-400'
                        }`}
                      >
                        <option value="PSAD">PSAD (Structural)</option>
                        <option value="HPGE">HPGE (Hydraulics/Geo)</option>
                        <option value="MSTE">MSTE (Math/Surveying)</option>
                        <option value="All 3 Areas">All 3 Areas (MSTE + PSAD + HPGE)</option>
                        <option value="Board Exam GWA">Board Exam GWA</option>
                      </select>
                    </div>
                  </div>

                  {/* Question Category: Terms Answered vs Problems Answered */}
                  <div>
                    <label className={`block mb-1 font-bold flex items-center justify-between ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      <span>COUNT TOWARDS (ANALYTICS)</span>
                      <span className="text-[10px] font-mono text-amber-500 font-extrabold">
                        +{totalItems || 0} to {scoreCategory === 'terms' ? 'Terms' : 'Problems'}
                      </span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setScoreCategory('problems')}
                        className={`py-2 px-2.5 rounded-xl border font-mono text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                          scoreCategory === 'problems'
                            ? 'bg-amber-500 text-black border-amber-500 shadow-md font-extrabold'
                            : isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-600 hover:bg-zinc-100'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                        }`}
                      >
                        <span>📐 Problems Answered</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setScoreCategory('terms')}
                        className={`py-2 px-2.5 rounded-xl border font-mono text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                          scoreCategory === 'terms'
                            ? 'bg-amber-500 text-black border-amber-500 shadow-md font-extrabold'
                            : isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-600 hover:bg-zinc-100'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                        }`}
                      >
                        <span>📖 Terms Answered</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Column: Date, Scoring & Action Buttons */}
                <div className="space-y-3 landscape:space-y-2 flex flex-col justify-between">
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      EXAM DATE
                    </label>
                    <input
                      type="date"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      className={`w-full p-2.5 sm:p-3 rounded-xl border focus:outline-none focus:border-amber-500 ${
                        isLight
                          ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                          : 'bg-zinc-900 border-zinc-800 text-white'
                      }`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                        CORRECT ITEMS
                      </label>
                      <input
                        type="number"
                        required
                        min="0"
                        value={correctItems}
                        onChange={(e) => setCorrectItems(Number(e.target.value))}
                        className={`w-full p-2.5 sm:p-3 rounded-xl border font-bold text-base focus:outline-none focus:border-amber-500 ${
                          isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                            : 'bg-zinc-900 border-zinc-800 text-white'
                        }`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                        TOTAL ITEMS
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={totalItems}
                        onChange={(e) => setTotalItems(Number(e.target.value))}
                        className={`w-full p-2.5 sm:p-3 rounded-xl border font-bold text-base focus:outline-none focus:border-amber-500 ${
                          isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                            : 'bg-zinc-900 border-zinc-800 text-white'
                        }`}
                      />
                    </div>
                  </div>

                  <div
                    className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-between font-mono ${
                      isLight
                        ? 'bg-zinc-50 border-zinc-200'
                        : 'bg-zinc-900 border-zinc-800'
                    }`}
                  >
                    <span className={`text-[11px] ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      Calculated Rating:
                    </span>
                    <div className="flex items-center space-x-2">
                      <span
                        className={`font-black text-base sm:text-lg ${
                          totalItems > 0 && (correctItems / totalItems) * 100 >= 70
                            ? isLight ? 'text-emerald-700' : 'text-emerald-400'
                            : isLight ? 'text-amber-700' : 'text-amber-400'
                        }`}
                      >
                        {totalItems > 0 ? ((correctItems / totalItems) * 100).toFixed(1) : 0}%
                      </span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          totalItems > 0 && (correctItems / totalItems) * 100 >= 70
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-amber-500/20 text-amber-400'
                        }`}
                      >
                        {totalItems > 0 && (correctItems / totalItems) * 100 >= 70 ? 'PASS 🎯' : 'REVIEW'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-end space-x-2.5">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className={`px-4 py-2.5 rounded-xl cursor-pointer ${
                        isLight
                          ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className={`flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-black font-extrabold cursor-pointer transition-all shadow-md shadow-amber-500/20 ${
                        isLight
                          ? 'bg-amber-500 hover:bg-amber-600'
                          : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400'
                      }`}
                    >
                      SAVE EXAM SCORE
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </SwipeableModalCard>
        </div>
      )}

      {/* Edit Exam Modal */}
      {isEditModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEditModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 landscape:p-2 overflow-y-auto"
        >
          <SwipeableModalCard
            onClose={() => setIsEditModalOpen(false)}
            isLight={isLight}
            className={`w-full max-w-md sm:max-w-xl landscape:max-w-4xl md:max-w-3xl border rounded-3xl p-5 sm:p-7 landscape:p-4 space-y-4 landscape:space-y-2.5 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[96vh] overflow-y-auto ${
              isLight
                ? 'bg-white border-zinc-300 text-zinc-900'
                : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div
              className={`flex items-center justify-between border-b pb-2.5 ${
                isLight ? 'border-zinc-200' : 'border-zinc-800'
              }`}
            >
              <div className="flex items-center space-x-2">
                <div
                  className={`p-1.5 sm:p-2 rounded-xl ${
                    isLight ? 'bg-amber-100 text-amber-700' : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  <Edit3 className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div>
                  <h3
                    className={`font-extrabold text-base sm:text-lg leading-tight ${
                      isLight ? 'text-zinc-900' : 'text-white'
                    }`}
                  >
                    Edit Gradebook Score
                  </h3>
                  <p
                    className={`text-[10px] font-mono ${
                      isLight ? 'text-zinc-500' : 'text-zinc-400'
                    }`}
                  >
                    Update items, rating, or title &bull; Instant view in landscape
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingExamId(null);
                }}
                className={`p-1.5 sm:p-2 rounded-xl cursor-pointer ${
                  isLight
                    ? 'text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSave} className="space-y-4 landscape:space-y-2.5 text-xs font-mono">
              <div className="grid grid-cols-1 landscape:grid-cols-2 md:grid-cols-2 gap-3.5 landscape:gap-4">
                {/* Left Column: Metadata & Category */}
                <div className="space-y-3 landscape:space-y-2">
                  <div>
                    <label
                      className={`block mb-1 font-bold ${
                        isLight ? 'text-zinc-600' : 'text-zinc-400'
                      }`}
                    >
                      EXAM / SET TITLE
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="e.g. Megareview Pre-board 1 or Besavilla Drill"
                      className={`w-full p-2.5 sm:p-3 rounded-xl border focus:outline-none focus:border-amber-500 ${
                        isLight
                          ? 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder:text-zinc-400'
                          : 'bg-zinc-900 border-zinc-800 text-white'
                      }`}
                    />
                  </div>

                  {/* Question Category: Terms vs Problems Answered */}
                  <div>
                    <label
                      className={`block mb-1 font-bold ${
                        isLight ? 'text-zinc-600' : 'text-zinc-400'
                      }`}
                    >
                      CATEGORY
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setEditCategory('problems')}
                        className={`py-2 px-2.5 rounded-xl border font-mono text-xs font-bold flex items-center justify-center space-x-1 transition-all cursor-pointer ${
                          editCategory === 'problems'
                            ? 'bg-amber-500 text-black border-amber-500 shadow-md font-extrabold'
                            : isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-600 hover:bg-zinc-100'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                        }`}
                      >
                        <span>📐 Problems Answered</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditCategory('terms')}
                        className={`py-2 px-2.5 rounded-xl border font-mono text-xs font-bold flex items-center justify-center space-x-1 transition-all cursor-pointer ${
                          editCategory === 'terms'
                            ? 'bg-amber-500 text-black border-amber-500 shadow-md font-extrabold'
                            : isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-600 hover:bg-zinc-100'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                        }`}
                      >
                        <span>📖 Terms Answered</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        className={`block mb-1 font-bold ${
                          isLight ? 'text-zinc-600' : 'text-zinc-400'
                        }`}
                      >
                        EXAM TYPE
                      </label>
                      <select
                        value={editType}
                        onChange={(e) => setEditType(e.target.value)}
                        className={`w-full p-2.5 sm:p-3 rounded-xl border font-bold focus:outline-none focus:border-amber-500 ${
                          isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                            : 'bg-zinc-900 border-zinc-800 text-white'
                        }`}
                      >
                        <option value="Mockboard">Mockboard Exam</option>
                        <option value="Quiz">Modular Quiz</option>
                        <option value="Official CELE Calculation">Full Diagnostic Simulation</option>
                        <option value="Practice Problems">Practice Problems</option>
                        <option value="Evaluation Exam">Evaluation Exam</option>
                        <option value="Preboards Exam">Preboards Exam</option>
                        <option value="Assessment">Assessment</option>
                      </select>
                    </div>

                    <div>
                      <label
                        className={`block mb-1 font-bold ${
                          isLight ? 'text-zinc-600' : 'text-zinc-400'
                        }`}
                      >
                        SUBJECT AREA
                      </label>
                      <select
                        value={editArea}
                        onChange={(e) => setEditArea(e.target.value)}
                        className={`w-full p-2.5 sm:p-3 rounded-xl border font-bold focus:outline-none focus:border-amber-500 ${
                          isLight
                            ? 'bg-zinc-50 border-zinc-300 text-amber-700'
                            : 'bg-zinc-900 border-zinc-800 text-amber-400'
                        }`}
                      >
                        <option value="PSAD">PSAD (Structural)</option>
                        <option value="HPGE">HPGE (Hydraulics)</option>
                        <option value="MSTE">MSTE (Math/Surveying)</option>
                        <option value="All 3 Areas">All 3 Areas (MSTE + PSAD + HPGE)</option>
                        <option value="Board Exam GWA">Board Exam GWA</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Right Column: Date, Scoring & Instant Update */}
                <div className="space-y-3 landscape:space-y-2 flex flex-col justify-between">
                  <div>
                    <label
                      className={`block mb-1 font-bold ${
                        isLight ? 'text-zinc-600' : 'text-zinc-400'
                      }`}
                    >
                      EXAM DATE
                    </label>
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className={`w-full p-2.5 sm:p-3 rounded-xl border focus:outline-none focus:border-amber-500 ${
                        isLight
                          ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                          : 'bg-zinc-900 border-zinc-800 text-white'
                      }`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label
                        className={`block mb-1 font-bold ${
                          isLight ? 'text-zinc-600' : 'text-zinc-400'
                        }`}
                      >
                        CORRECT ITEMS
                      </label>
                      <input
                        type="number"
                        required
                        min="0"
                        value={editCorrectItems}
                        onChange={(e) => setEditCorrectItems(Number(e.target.value))}
                        className={`w-full p-2.5 sm:p-3 rounded-xl border focus:outline-none focus:border-amber-500 font-mono font-bold text-base ${
                          isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                            : 'bg-zinc-900 border-zinc-800 text-white'
                        }`}
                      />
                    </div>
                    <div>
                      <label
                        className={`block mb-1 font-bold ${
                          isLight ? 'text-zinc-600' : 'text-zinc-400'
                        }`}
                      >
                        TOTAL ITEMS
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={editTotalItems}
                        onChange={(e) => setEditTotalItems(Number(e.target.value))}
                        className={`w-full p-2.5 sm:p-3 rounded-xl border focus:outline-none focus:border-amber-500 font-mono font-bold text-base ${
                          isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                            : 'bg-zinc-900 border-zinc-800 text-white'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Dynamic Equivalent Rating Card */}
                  <div
                    className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-between font-mono ${
                      isLight
                        ? 'bg-zinc-50 border-zinc-200'
                        : 'bg-zinc-900 border-zinc-800'
                    }`}
                  >
                    <div>
                      <span className={`block text-[10px] sm:text-[11px] ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                        RECALCULATED RATING
                      </span>
                      <div className="flex items-center space-x-1.5 mt-0.5">
                        <span
                          className={`text-lg sm:text-xl font-extrabold ${
                            editPassed
                              ? isLight
                                ? 'text-emerald-600'
                                : 'text-emerald-400'
                              : isLight
                              ? 'text-amber-600'
                              : 'text-amber-400'
                          }`}
                        >
                          {editPct}%
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            editPassed
                              ? isLight
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-emerald-500/20 text-emerald-400'
                              : isLight
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-amber-500/20 text-amber-400'
                          }`}
                        >
                          {editPassed ? 'PASSED 🎯' : 'BELOW 70%'}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className={`text-[10px] block ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                        RATIO
                      </span>
                      <span
                        className={`font-extrabold text-sm ${
                          isLight ? 'text-zinc-800' : 'text-white'
                        }`}
                      >
                        {editCorrectItems} / {editTotalItems}
                      </span>
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-end space-x-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditModalOpen(false);
                        setEditingExamId(null);
                      }}
                      className={`px-4 py-2.5 rounded-xl cursor-pointer ${
                        isLight
                          ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className={`flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-black font-extrabold cursor-pointer transition-all shadow-md shadow-amber-500/20 flex items-center justify-center space-x-1.5 ${
                        isLight
                          ? 'bg-amber-500 hover:bg-amber-600'
                          : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400'
                      }`}
                    >
                      <span>UPDATE SCORE</span>
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </SwipeableModalCard>
        </div>
      )}

      {/* Standardized Gradebook Print & PDF Report Preview */}
      <PrintReportModal
        isOpen={isPrintReportOpen}
        onClose={() => setIsPrintReportOpen(false)}
        defaultScope="gradebook"
        defaultWatermarkEnabled={pdfWatermarkEnabled}
        defaultWatermarkText={pdfWatermarkText}
        onWatermarkEnabledChange={handleTogglePdfWatermark}
        gradebookFilter={{
          selectedArea,
          selectedType,
          searchQuery,
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          datePreset: dateRange.preset,
          filteredExams,
        }}
      />
    </div>
  );
};
