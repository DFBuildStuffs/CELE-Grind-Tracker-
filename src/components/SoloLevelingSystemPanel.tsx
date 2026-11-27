import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Brain,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Flame,
  Gauge,
  KeyRound,
  Shield,
  Swords,
  Timer,
  Zap,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { loadGateKeys } from '../utils/gateStorage';
import {
  computeHunterSystemStats,
  HunterStatAttribute,
  StatGrade,
  StatKey,
} from '../data/hunterStats';
import { resolveEquippedAvatar } from '../data/hunterAvatars';
import { HunterRankAvatar, RANK_VISUAL_CONFIG } from './HunterRankAvatar';
import { getRankButtonTheme } from '../utils/rankAuraTheme';

interface SoloLevelingSystemPanelProps {
  onOpenAvatarSelection: () => void;
  onJumpToSkillTree: () => void;
}

const STAT_ICONS: Record<StatKey, React.ReactNode> = {
  SPEED: <Zap className="w-3.5 h-3.5 text-sky-400" />,
  ACCURACY: <Crosshair className="w-3.5 h-3.5 text-emerald-400" />,
  ENDURANCE: <Flame className="w-3.5 h-3.5 text-orange-400" />,
  LOGIC: <Brain className="w-3.5 h-3.5 text-violet-400" />,
  PROBLEM_SOLVING: <Swords className="w-3.5 h-3.5 text-rose-400" />,
};

function getGradeColorClass(grade: StatGrade, isLight: boolean): string {
  switch (grade) {
    case 'S':
      return isLight ? 'text-amber-700' : 'text-amber-400';
    case 'A':
      return isLight ? 'text-orange-700' : 'text-orange-400';
    case 'B':
      return isLight ? 'text-violet-700' : 'text-violet-400';
    case 'C':
      return isLight ? 'text-sky-700' : 'text-sky-400';
    case 'D':
      return isLight ? 'text-emerald-700' : 'text-emerald-400';
    default:
      return isLight ? 'text-slate-600' : 'text-zinc-400';
  }
}

interface RadarTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: HunterStatAttribute }>;
  isLight: boolean;
}

const RadarCustomTooltip: React.FC<RadarTooltipProps> = ({
  active,
  payload,
  isLight,
}) => {
  const item = active && payload && payload.length > 0 ? payload[0]?.payload : undefined;
  if (!item) return null;

  return (
    <div
      className={`rounded-xl border px-3 py-2 shadow-xl font-mono text-xs max-w-[220px] ${
        isLight
          ? 'bg-white border-sky-300 text-slate-900'
          : 'bg-slate-950/95 border-sky-500/50 text-slate-100'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-black">{item.label}</span>
        <span className="font-black tabular-nums text-sky-400">
          {item.value}/100 [{item.grade}]
        </span>
      </div>
      <div className={`text-[11px] mt-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
        {item.primaryMetric}
      </div>
    </div>
  );
};

export const SoloLevelingSystemPanel: React.FC<SoloLevelingSystemPanelProps> = ({
  onOpenAvatarSelection,
  onJumpToSkillTree,
}) => {
  const {
    userProfile,
    activeThemeId,
    soundSettings,
    ascensionState,
    ascensionMetrics,
    examScores,
    studyLogs,
    streak,
    ledgerEntries,
    gateTimerSeconds,
    generalStudySeconds,
    activeGateExam,
    setView,
  } = useApp();

  const isLight = isLightTheme(activeThemeId);
  const reducedMotion = soundSettings.reducedMotion;

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [selectedStatKey, setSelectedStatKey] = useState<StatKey>('SPEED');
  const [gateSyncRevision, setGateSyncRevision] = useState(0);

  useEffect(() => {
    const onGateKeysUpdated = () => setGateSyncRevision((n) => n + 1);
    window.addEventListener('cele_gate_keys_updated', onGateKeysUpdated);
    return () => window.removeEventListener('cele_gate_keys_updated', onGateKeysUpdated);
  }, []);

  const gateKeys = useMemo(
    () => loadGateKeys(),
    [gateTimerSeconds, examScores.length, activeGateExam, gateSyncRevision]
  );

  const stats = useMemo(
    () =>
      computeHunterSystemStats({
        ascensionMetrics,
        ascensionState,
        examScores,
        studyLogs,
        streak,
        ledgerEntries,
        gateTimerSeconds,
        generalStudySeconds,
        userProfile,
        gateKeys,
        activeGateExam,
      }),
    [
      ascensionMetrics,
      ascensionState,
      examScores,
      studyLogs,
      streak,
      ledgerEntries,
      gateTimerSeconds,
      generalStudySeconds,
      userProfile,
      gateKeys,
      activeGateExam,
    ]
  );

  const equippedAvatar = useMemo(
    () => resolveEquippedAvatar(ascensionState.equippedAvatarId, ascensionMetrics),
    [ascensionState.equippedAvatarId, ascensionMetrics]
  );

  const selectedAttr: HunterStatAttribute =
    stats.attributes.find((a) => a.key === selectedStatKey) || stats.attributes[0];

  const activeRankCfg = RANK_VISUAL_CONFIG[ascensionMetrics.effectiveRank.id];
  const rankBtnTheme = getRankButtonTheme(ascensionMetrics.effectiveRank.id, isLight);

  const handleActionTrigger = (
    target: HunterStatAttribute['improvementActionTarget']
  ) => {
    if (target === 'gate') setView('ascension-gate');
    else if (target === 'timer') setView('timer');
    else if (target === 'ledger') setView('ledger');
    else onJumpToSkillTree();
  };

  const levelPct = Math.round((stats.xpIntoLevel / stats.xpPerLevel) * 100);

  return (
    <section
      className={`relative rounded-3xl border overflow-hidden transition-colors ${
        isLight
          ? 'bg-[#f4f8ff] border-sky-300/90 text-slate-900 shadow-lg shadow-sky-900/5'
          : 'bg-[#070b14] border-sky-500/40 text-slate-100 shadow-2xl shadow-sky-950/60'
      }`}
      aria-label="Hunter System Status Window"
    >
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #38bdf8 1px, transparent 1px), linear-gradient(to bottom, #38bdf8 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
        aria-hidden="true"
      />

      {/* Top System Window Header Bar */}
      <div
        className={`relative z-10 px-4 sm:px-6 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${
          isLight
            ? 'bg-sky-100/75 border-sky-300/80'
            : 'bg-sky-950/40 border-sky-500/30'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
              isLight
                ? 'bg-white border-sky-400 text-sky-700'
                : 'bg-sky-500/15 border-sky-400/50 text-sky-300'
            }`}
          >
            <Activity className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono">
              <span
                className={`font-black uppercase tracking-[0.2em] ${
                  isLight ? 'text-sky-700' : 'text-sky-400'
                }`}
              >
                Status Window
              </span>
              <span className="opacity-40">&middot;</span>
              <span className="font-bold tabular-nums">
                Combat Index {stats.combatPower.toLocaleString()}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-mono font-bold truncate">
              <span>{stats.hunterJob}</span>
              <span className="opacity-40">&middot;</span>
              <span className={isLight ? 'text-sky-700' : 'text-sky-300'}>
                {equippedAvatar.name}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAvatarSelection}
            className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              isLight
                ? 'bg-white border-sky-300 text-sky-900 hover:border-sky-600'
                : 'bg-slate-900 border-sky-500/40 text-sky-200 hover:border-sky-400 hover:bg-sky-500/15'
            }`}
          >
            <HunterRankAvatar
              rankId={ascensionMetrics.effectiveRank.id}
              avatarId={equippedAvatar.id}
              size="sm"
              isLight={isLight}
              animated={false}
              showRankLabel={false}
              className="!w-5 !h-5 !rounded-md"
            />
            <span>Avatar Selection</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className={`p-2 rounded-xl border cursor-pointer transition-colors ${
              isLight
                ? 'bg-white border-sky-300 text-slate-700 hover:border-sky-500'
                : 'bg-slate-900 border-sky-500/30 text-sky-300 hover:border-sky-400'
            }`}
            aria-expanded={!isCollapsed}
            aria-label={
              isCollapsed
                ? 'Expand System Status Window'
                : 'Collapse System Status Window'
            }
          >
            {isCollapsed ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="relative z-10 p-4 sm:p-6 space-y-5">
          {/* Row 1: Level & HP / MP / Fatigue Vital Bars */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 flex items-center gap-4 min-w-0">
              <div
                className={`px-3.5 py-2.5 rounded-2xl border text-center shrink-0 ${
                  isLight
                    ? 'bg-white border-sky-300'
                    : 'bg-slate-900/90 border-sky-500/35'
                }`}
              >
                <span
                  className={`text-[10px] font-mono uppercase tracking-wider block ${
                    isLight ? 'text-sky-700' : 'text-sky-400'
                  }`}
                >
                  Level
                </span>
                <span className="text-2xl sm:text-3xl font-black font-mono tabular-nums leading-none">
                  {stats.level}
                </span>
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold truncate">
                    Rank{' '}
                    <span
                      style={{
                        color: isLight
                          ? activeRankCfg.primary
                          : activeRankCfg.secondary,
                      }}
                    >
                      {ascensionMetrics.effectiveRank.shortLabel}
                    </span>
                  </span>
                  <span className="tabular-nums opacity-75">
                    {stats.xpIntoLevel}/{stats.xpPerLevel} RP to Lv.
                    {stats.level + 1}
                  </span>
                </div>
                <div
                  className={`h-2 rounded-full overflow-hidden ${
                    isLight ? 'bg-sky-200/80' : 'bg-slate-800'
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-500"
                    style={{ width: `${Math.max(4, levelPct)}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono opacity-70 truncate">
                  {stats.summaryTelemetry.totalStudyHours}h study grind &middot;{' '}
                  {examScores.filter((e) => !e.isDeleted).length} logged exams
                </div>
              </div>
            </div>

            <div className="md:col-span-7 grid grid-cols-3 gap-2.5">
              <div
                className={`p-3 rounded-2xl border ${
                  isLight
                    ? 'bg-white border-sky-200'
                    : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="font-bold text-rose-500">HP</span>
                  <span className="font-black tabular-nums">{stats.hpPct}%</span>
                </div>
                <div
                  className={`mt-1.5 h-1.5 rounded-full overflow-hidden ${
                    isLight ? 'bg-slate-200' : 'bg-slate-800'
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400"
                    style={{ width: `${stats.hpPct}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono opacity-65 mt-1 block truncate">
                  Endurance Cap
                </span>
              </div>

              <div
                className={`p-3 rounded-2xl border ${
                  isLight
                    ? 'bg-white border-sky-200'
                    : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="font-bold text-sky-500">MP</span>
                  <span className="font-black tabular-nums">{stats.mpPct}%</span>
                </div>
                <div
                  className={`mt-1.5 h-1.5 rounded-full overflow-hidden ${
                    isLight ? 'bg-slate-200' : 'bg-slate-800'
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-400"
                    style={{ width: `${stats.mpPct}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono opacity-65 mt-1 block truncate">
                  Logic Mana
                </span>
              </div>

              <div
                className={`p-3 rounded-2xl border ${
                  isLight
                    ? 'bg-white border-sky-200'
                    : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="font-bold text-amber-500">FTG</span>
                  <span className="font-black tabular-nums">
                    {stats.fatiguePct}%
                  </span>
                </div>
                <div
                  className={`mt-1.5 h-1.5 rounded-full overflow-hidden ${
                    isLight ? 'bg-slate-200' : 'bg-slate-800'
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400"
                    style={{ width: `${Math.max(4, stats.fatiguePct)}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono opacity-65 mt-1 block truncate">
                  {stats.summaryTelemetry.todayHours}h Today
                </span>
              </div>
            </div>
          </div>

          {/* Row 2: Recharts 5-Axis Performance Radar + 5 Attribute Breakdown Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left: Recharts Pentagon Radar (Speed, Accuracy, Endurance, Logic, Problem-Solving) */}
            <div
              className={`lg:col-span-6 rounded-2xl border p-4 flex flex-col justify-between min-w-0 ${
                isLight
                  ? 'bg-white border-sky-200'
                  : 'bg-slate-950/85 border-sky-500/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className="font-bold inline-flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-sky-500" />
                  <span>Performance Radar</span>
                </span>
                <span className="text-[11px] opacity-70">
                  5 Core Attributes (0–100)
                </span>
              </div>

              <div className="w-full h-[270px] sm:h-[290px] min-w-0 my-1">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart
                    cx="50%"
                    cy="52%"
                    outerRadius="68%"
                    data={stats.attributes}
                    margin={{ top: 14, right: 32, bottom: 14, left: 32 }}
                  >
                    <PolarGrid
                      gridType="polygon"
                      stroke={isLight ? '#cbd5e1' : '#1e3a5f'}
                      strokeDasharray="3 3"
                    />
                    <PolarAngleAxis
                      dataKey="label"
                      tick={(props: {
                        x?: number | string;
                        y?: number | string;
                        payload?: { value?: string };
                        textAnchor?: string;
                      }) => {
                        const label = props.payload?.value || '';
                        const match = stats.attributes.find(
                          (a) => a.label === label
                        );
                        const isActive = match?.key === selectedAttr.key;
                        const xNum = Number(props.x ?? 0);
                        const yNum = Number(props.y ?? 0);
                        const anchor =
                          (props.textAnchor as
                            | 'start'
                            | 'middle'
                            | 'end'
                            | 'inherit') || 'middle';
                        return (
                          <g
                            className="cursor-pointer"
                            onClick={() => {
                              if (match) setSelectedStatKey(match.key);
                            }}
                          >
                            <text
                              x={xNum}
                              y={yNum}
                              textAnchor={anchor}
                              dominantBaseline="central"
                              className="font-mono text-[11px] font-bold"
                              fill={
                                isActive
                                  ? '#f59e0b'
                                  : isLight
                                  ? '#0f172a'
                                  : '#e2e8f0'
                              }
                            >
                              {label}
                            </text>
                          </g>
                        );
                      }}
                    />
                    <PolarRadiusAxis
                      angle={90}
                      domain={[0, 100]}
                      tickCount={5}
                      tick={false}
                      axisLine={false}
                    />
                    <Tooltip
                      content={<RadarCustomTooltip isLight={isLight} />}
                    />
                    <Radar
                      name="Hunter Stats"
                      dataKey="value"
                      stroke={isLight ? '#0284c7' : '#38bdf8'}
                      strokeWidth={2.5}
                      fill={isLight ? '#0ea5e9' : '#38bdf8'}
                      fillOpacity={isLight ? 0.22 : 0.28}
                      isAnimationActive={!reducedMotion}
                      dot={{
                        r: 4.5,
                        fill: '#38bdf8',
                        stroke: isLight ? '#ffffff' : '#070b14',
                        strokeWidth: 2,
                      }}
                      activeDot={{
                        r: 6.5,
                        fill: '#f59e0b',
                        stroke: '#ffffff',
                        strokeWidth: 2,
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="w-full pt-2.5 border-t border-sky-500/20 flex items-center justify-between text-[11px] font-mono">
                <span>
                  Peak:{' '}
                  <strong className="text-emerald-500 tabular-nums">
                    {stats.strongestAttribute.label} (
                    {stats.strongestAttribute.value})
                  </strong>
                </span>
                <span>
                  Focus:{' '}
                  <strong className="text-amber-500 tabular-nums">
                    {stats.weakestAttribute.label} (
                    {stats.weakestAttribute.value})
                  </strong>
                </span>
              </div>
            </div>

            {/* Right: 5 Stat Attribute Rows */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-2.5">
              {stats.attributes.map((attr) => {
                const isSelected = attr.key === selectedAttr.key;
                const gradeClass = getGradeColorClass(attr.grade, isLight);

                return (
                  <button
                    key={attr.key}
                    type="button"
                    onClick={() => setSelectedStatKey(attr.key)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelected
                        ? isLight
                          ? 'bg-sky-50 border-sky-500 ring-1 ring-sky-500/30'
                          : 'bg-sky-950/35 border-sky-400/70 ring-1 ring-sky-400/25'
                        : isLight
                        ? 'bg-white border-sky-200 hover:border-sky-400'
                        : 'bg-slate-900/75 border-slate-800 hover:border-sky-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                            isLight
                              ? 'bg-slate-50 border-slate-200'
                              : 'bg-slate-950 border-slate-800'
                          }`}
                        >
                          {STAT_ICONS[attr.key]}
                        </span>
                        <div className="min-w-0">
                          <div className="font-mono font-black text-xs truncate">
                            {attr.label}{' '}
                            <span className="opacity-50 font-bold">
                              ({attr.code})
                            </span>
                          </div>
                          <div
                            className={`text-[11px] font-mono truncate ${
                              isLight ? 'text-slate-600' : 'text-zinc-400'
                            }`}
                          >
                            {attr.primaryMetric}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <span className="text-base font-black">{attr.value}</span>
                        <span
                          className={`text-[11px] font-black ml-1.5 ${gradeClass}`}
                        >
                          [{attr.grade}]
                        </span>
                      </div>
                    </div>

                    <div
                      className={`h-1.5 rounded-full overflow-hidden ${
                        isLight ? 'bg-slate-200' : 'bg-slate-800'
                      }`}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${attr.value}%`,
                          background: isSelected
                            ? rankBtnTheme.barGradient
                            : 'linear-gradient(90deg, #0ea5e9, #22d3ee)',
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 3: Selected Metric Breakdown & Action */}
          <div
            className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isLight
                ? 'bg-white border-sky-200'
                : 'bg-slate-900/90 border-sky-500/30'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                  isLight
                    ? 'bg-sky-50 border-sky-200 text-sky-700'
                    : 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                }`}
              >
                {selectedAttr.key === 'SPEED' ? (
                  <Timer className="w-4 h-4" />
                ) : (
                  <Shield className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 space-y-0.5 font-mono">
                <div className="text-xs font-black tabular-nums">
                  {selectedAttr.label} · {selectedAttr.fullTitle} (
                  {selectedAttr.value}/100)
                </div>
                <p
                  className={`text-[11px] ${
                    isLight ? 'text-slate-700' : 'text-zinc-300'
                  }`}
                >
                  {selectedAttr.detailLine}
                </p>
                <p
                  className={`text-[10px] ${
                    isLight ? 'text-slate-500' : 'text-zinc-400'
                  }`}
                >
                  {selectedAttr.howComputed}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                handleActionTrigger(selectedAttr.improvementActionTarget)
              }
              className={`px-4 py-2 rounded-xl font-mono font-black text-xs inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer transition-colors ${rankBtnTheme.primaryBtn}`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{selectedAttr.improvementActionLabel}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
