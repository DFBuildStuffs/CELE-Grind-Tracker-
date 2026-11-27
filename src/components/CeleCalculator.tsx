import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import {
  Calculator,
  Award,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Save,
  RotateCcw,
  Layers,
  Sparkles,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

export const CeleCalculator: React.FC = () => {
  const { saveCeleCalcResult, showToast, activeThemeId } = useApp();

  const isLight = isLightTheme(activeThemeId);
  const [activeTab, setActiveTab] = useState<'rating' | 'target-solver' | 'quick-calc'>('rating');

  // Rating Simulator State
  // Default values: good passing scores
  const [msteRaw, setMsteRaw] = useState<number>(60);
  const [hpgeRaw, setHpgeRaw] = useState<number>(40);
  const [psadRaw, setPsadRaw] = useState<number>(58);

  // Computations
  const mstePct = Math.min(100, Math.max(0, (msteRaw / 75) * 100));
  const hpgePct = Math.min(100, Math.max(0, (hpgeRaw / 50) * 100));
  const psadPct = Math.min(100, Math.max(0, (psadRaw / 75) * 100));

  // Weights: MSTE 35%, HPGE 30%, PSAD 35%
  const gwa = mstePct * 0.35 + hpgePct * 0.3 + psadPct * 0.35;

  const hasSub50 = mstePct < 50 || hpgePct < 50 || psadPct < 50;
  const isPassed = gwa >= 70 && !hasSub50;
  const isConditional = gwa >= 70 && hasSub50;
  const isFailed = gwa < 70;

  // What-If Target Solver State
  const [targetGwa, setTargetGwa] = useState<number>(75);
  const [solverMste, setSolverMste] = useState<number>(55);
  const [solverHpge, setSolverHpge] = useState<number>(38);

  // Solve for required PSAD %:
  // targetGwa = 0.35*mstePct + 0.30*hpgePct + 0.35*psadPct
  // psadPct = (targetGwa - 0.35*mstePct - 0.30*hpgePct) / 0.35
  const solverMstePct = (solverMste / 75) * 100;
  const solverHpgePct = (solverHpge / 50) * 100;
  const requiredPsadPct = (targetGwa - 0.35 * solverMstePct - 0.3 * solverHpgePct) / 0.35;
  const requiredPsadItems = Math.ceil((requiredPsadPct / 100) * 75);

  // Concrete Mix State
  const [concreteVol, setConcreteVol] = useState<number>(5); // m3
  const [mixClass, setMixClass] = useState<'A' | 'B' | 'C' | 'D'>('A');

  // Mix proportions per m3 (40kg cement bags, sand m3, gravel m3)
  const mixFactors = {
    A: { name: 'Class A (1:2:4)', cement: 9.0, sand: 0.5, gravel: 1.0, psi: '3000 psi (Beams, Columns, Slabs)' },
    B: { name: 'Class B (1:2.5:5)', cement: 7.5, sand: 0.5, gravel: 1.0, psi: '2400 psi (Curbs, Footings, Pathways)' },
    C: { name: 'Class C (1:3:6)', cement: 6.0, sand: 0.5, gravel: 1.0, psi: '2000 psi (Planting beds, lean concrete)' },
    D: { name: 'Class D (1:3.5:7)', cement: 5.0, sand: 0.5, gravel: 1.0, psi: '1500 psi (Massive fill)' },
  };

  const handleSaveResult = () => {
    let status = 'PASSED 🎯';
    if (isConditional) status = 'CONDITIONAL ⚠️';
    if (isFailed) status = 'FAILED 🛑';
    saveCeleCalcResult(msteRaw, hpgeRaw, psadRaw, gwa, status);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div
        className={`p-5 sm:p-8 rounded-3xl border relative overflow-hidden shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          isLight
            ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
            : 'bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border-zinc-800 text-white'
        }`}
      >
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 min-w-0 flex-1">
          <div className="flex items-center space-x-2 text-amber-500 font-mono text-xs font-bold uppercase tracking-wider mb-2">
            <Calculator className="w-4 h-4 shrink-0" />
            <span>PRC Board Exam Simulator</span>
          </div>
          <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${isLight ? 'text-zinc-900' : 'text-white'}`}>
            Rating Calculator
          </h1>
          <p className={`text-xs mt-1 font-mono ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
            Simulate your CELE General Weighted Average, test target thresholds, and estimate field materials.
          </p>
        </div>

        {/* Tab Selector */}
        <div className={`relative z-10 flex flex-wrap items-center gap-1 p-1.5 rounded-2xl border self-start lg:self-auto max-w-full ${
          isLight ? 'bg-stone-200/70 border-stone-300' : 'bg-zinc-950 border-zinc-800'
        }`}>
          <button
            onClick={() => setActiveTab('rating')}
            className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'rating'
                ? 'bg-amber-500 text-black shadow-md'
                : isLight
                ? 'text-stone-700 hover:text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Rating Simulator
          </button>
          <button
            onClick={() => setActiveTab('target-solver')}
            className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'target-solver'
                ? 'bg-amber-500 text-black shadow-md'
                : isLight
                ? 'text-stone-700 hover:text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Target Solver
          </button>
          <button
            onClick={() => setActiveTab('quick-calc')}
            className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'quick-calc'
                ? 'bg-amber-500 text-black shadow-md'
                : isLight
                ? 'text-stone-700 hover:text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Field Calcs
          </button>
        </div>
      </div>

      {/* TAB 1: RATING SIMULATOR */}
      {activeTab === 'rating' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Input Sliders & Number Controls */}
          <div className="lg:col-span-2 space-y-6">
            <div className={`p-6 rounded-2xl border space-y-6 shadow-lg ${
              isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800'
            }`}>
              <div className="flex items-center justify-between border-b border-zinc-800/60 pb-4">
                <h3 className={`font-bold text-base flex items-center space-x-2 ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                  <span>Enter Raw Correct Scores</span>
                </h3>
                <span className="text-xs font-mono text-zinc-400">Total: 200 Items</span>
              </div>

              {/* MSTE Subject Input */}
              <div className={`space-y-2 p-4 rounded-xl border ${
                isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-950 border-zinc-800/80'
              }`}>
                <div className="flex flex-wrap justify-between items-center gap-2 min-w-0">
                  <div className="min-w-0">
                    <h4 className={`font-bold text-sm ${isLight ? 'text-zinc-900' : 'text-white'}`}>MSTE</h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Mathematics, Surveying & Transportation (35% Weight)</p>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <input
                      type="number"
                      min="0"
                      max="75"
                      value={msteRaw}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setMsteRaw(Math.min(75, Math.max(0, Number(e.target.value) || 0)))}
                      className={`w-20 p-2 text-center rounded-lg border font-mono font-bold text-lg focus:outline-none focus:border-amber-500 ${
                        isLight ? 'bg-white border-stone-300 text-amber-700' : 'bg-zinc-900 border-zinc-700 text-amber-400'
                      }`}
                    />
                    <span className="text-xs font-mono text-zinc-500">/ 75</span>
                  </div>
                </div>
                <div className="flex items-center space-x-3 pt-2">
                  <input
                    type="range"
                    min="0"
                    max="75"
                    value={msteRaw}
                    onChange={(e) => setMsteRaw(Number(e.target.value))}
                    className="flex-1 accent-amber-500 cursor-pointer h-2 bg-zinc-700 dark:bg-zinc-800 rounded-lg"
                  />
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                      mstePct >= 70
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                        : mstePct >= 50
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-400'
                        : 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {mstePct.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* HPGE Subject Input */}
              <div className={`space-y-2 p-4 rounded-xl border ${
                isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-950 border-zinc-800/80'
              }`}>
                <div className="flex flex-wrap justify-between items-center gap-2 min-w-0">
                  <div className="min-w-0">
                    <h4 className={`font-bold text-sm ${isLight ? 'text-zinc-900' : 'text-white'}`}>HPGE</h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Hydraulics & Geotechnical Engineering (30% Weight)</p>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={hpgeRaw}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setHpgeRaw(Math.min(50, Math.max(0, Number(e.target.value) || 0)))}
                      className={`w-20 p-2 text-center rounded-lg border font-mono font-bold text-lg focus:outline-none focus:border-amber-500 ${
                        isLight ? 'bg-white border-stone-300 text-amber-700' : 'bg-zinc-900 border-zinc-700 text-amber-400'
                      }`}
                    />
                    <span className="text-xs font-mono text-zinc-500">/ 50</span>
                  </div>
                </div>
                <div className="flex items-center space-x-3 pt-2">
                  <input
                    type="range"
                    min="0"
                    max="50"
                    value={hpgeRaw}
                    onChange={(e) => setHpgeRaw(Number(e.target.value))}
                    className="flex-1 accent-amber-500 cursor-pointer h-2 bg-zinc-700 dark:bg-zinc-800 rounded-lg"
                  />
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                      hpgePct >= 70
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                        : hpgePct >= 50
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-400'
                        : 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {hpgePct.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* PSAD Subject Input */}
              <div className={`space-y-2 p-4 rounded-xl border ${
                isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-950 border-zinc-800/80'
              }`}>
                <div className="flex flex-wrap justify-between items-center gap-2 min-w-0">
                  <div className="min-w-0">
                    <h4 className={`font-bold text-sm ${isLight ? 'text-zinc-900' : 'text-white'}`}>PSAD</h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Structural Analysis & Design (35% Weight)</p>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <input
                      type="number"
                      min="0"
                      max="75"
                      value={psadRaw}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setPsadRaw(Math.min(75, Math.max(0, Number(e.target.value) || 0)))}
                      className={`w-20 p-2 text-center rounded-lg border font-mono font-bold text-lg focus:outline-none focus:border-amber-500 ${
                        isLight ? 'bg-white border-stone-300 text-amber-700' : 'bg-zinc-900 border-zinc-700 text-amber-400'
                      }`}
                    />
                    <span className="text-xs font-mono text-zinc-500">/ 75</span>
                  </div>
                </div>
                <div className="flex items-center space-x-3 pt-2">
                  <input
                    type="range"
                    min="0"
                    max="75"
                    value={psadRaw}
                    onChange={(e) => setPsadRaw(Number(e.target.value))}
                    className="flex-1 accent-amber-500 cursor-pointer h-2 bg-zinc-700 dark:bg-zinc-800 rounded-lg"
                  />
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                      psadPct >= 70
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                        : psadPct >= 50
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-400'
                        : 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {psadPct.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Guidelines Box */}
              <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                isLight ? 'bg-amber-50/70 border-amber-200 text-stone-700' : 'bg-amber-500/5 border-amber-500/20 text-zinc-300'
              }`}>
                <div className="font-bold text-amber-600 dark:text-amber-400 flex items-center space-x-1.5 mb-1">
                  <HelpCircle className="w-4 h-4" />
                  <span>PRC Board of Civil Engineering Criteria:</span>
                </div>
                <p>&bull; <strong>Passing Rating:</strong> General Weighted Average (GWA) must be &ge; 70.00%.</p>
                <p>&bull; <strong>Removal / Conditional Threshold:</strong> No subject rating below 50.00%.</p>
                <p>&bull; <strong>Weights:</strong> MSTE (35%), HPGE (30%), PSAD (35%). Total 200 items.</p>
              </div>
            </div>
          </div>

          {/* Right Column: Real-Time Results & Passing Verdict */}
          <div className="space-y-6">
            <div className={`p-6 rounded-2xl border space-y-6 shadow-xl relative overflow-hidden ${
              isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800'
            }`}>
              <div className="text-center space-y-2">
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Computed General Weighted Average
                </span>
                <div className="font-mono text-5xl sm:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-500">
                  {gwa.toFixed(2)}%
                </div>
              </div>

              {/* Status Outcome Badge */}
              <div className="text-center">
                {isPassed ? (
                  <div className="p-4 rounded-xl bg-emerald-500/15 border-2 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 space-y-1">
                    <div className="flex items-center justify-center space-x-2 font-extrabold text-base font-mono">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>PASSED BOARD EXAM 🎯</span>
                    </div>
                    <p className="text-xs text-emerald-700 dark:text-emerald-300">
                      Congratulations Engr.! Met both GWA (&ge; 70%) and individual subject criteria (&ge; 50%).
                    </p>
                  </div>
                ) : isConditional ? (
                  <div className="p-4 rounded-xl bg-amber-500/15 border-2 border-amber-500/40 text-amber-700 dark:text-amber-400 space-y-1">
                    <div className="flex items-center justify-center space-x-2 font-extrabold text-base font-mono">
                      <AlertTriangle className="w-5 h-5" />
                      <span>CONDITIONAL STATUS ⚠️</span>
                    </div>
                    <p className="text-xs text-amber-800 dark:text-amber-300">
                      Overall GWA is &ge; 70%, but one or more subjects fell below the 50% conditional floor.
                    </p>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-rose-500/15 border-2 border-rose-500/40 text-rose-600 dark:text-rose-400 space-y-1">
                    <div className="flex items-center justify-center space-x-2 font-extrabold text-base font-mono">
                      <XCircle className="w-5 h-5" />
                      <span>FAILED / RETAKE 🛑</span>
                    </div>
                    <p className="text-xs text-rose-700 dark:text-rose-300">
                      Computed GWA is below the 70.00% PRC licensure requirement.
                    </p>
                  </div>
                )}
              </div>

              {/* Weighted Breakdown Cards */}
              <div className="space-y-2 text-xs font-mono">
                <div className={`flex justify-between p-2.5 rounded-lg border ${
                  isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-950 border-zinc-800'
                }`}>
                  <span className="text-zinc-500 dark:text-zinc-400">MSTE Weighted (35%):</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{(mstePct * 0.35).toFixed(2)} pts</span>
                </div>
                <div className={`flex justify-between p-2.5 rounded-lg border ${
                  isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-950 border-zinc-800'
                }`}>
                  <span className="text-zinc-500 dark:text-zinc-400">HPGE Weighted (30%):</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{(hpgePct * 0.3).toFixed(2)} pts</span>
                </div>
                <div className={`flex justify-between p-2.5 rounded-lg border ${
                  isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-950 border-zinc-800'
                }`}>
                  <span className="text-zinc-500 dark:text-zinc-400">PSAD Weighted (35%):</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{(psadPct * 0.35).toFixed(2)} pts</span>
                </div>
              </div>

              {/* Save To Records Action */}
              <button
                onClick={handleSaveResult}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-extrabold font-mono text-sm transition-all flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/20 cursor-pointer active:scale-95"
              >
                <Save className="w-4 h-4" />
                <span>SAVE TO EXAM RECORDS</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TARGET REVERSE SOLVER */}
      {activeTab === 'target-solver' && (
        <div className={`p-6 sm:p-8 rounded-2xl border space-y-6 shadow-xl ${
          isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800'
        }`}>
          <div>
            <h3 className={`text-lg font-bold flex items-center space-x-2 ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              <TrendingUp className="w-5 h-5 text-amber-500" />
              <span>Target Board Rating Solver ("What-If" Analysis)</span>
            </h3>
            <p className={`text-xs mt-1 ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              Want a specific Board GWA (e.g. 80% or 88% Topnotcher)? Enter your expected scores in MSTE and HPGE to determine the minimum correct items needed in PSAD.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={`p-4 rounded-xl border space-y-2 ${
              isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-950 border-zinc-800'
            }`}>
              <label className="block text-xs font-mono font-bold text-zinc-500 dark:text-zinc-400">TARGET DESIRED GWA</label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  min="70"
                  max="100"
                  value={targetGwa}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setTargetGwa(Number(e.target.value))}
                  className={`w-full p-2.5 rounded-lg border font-mono font-bold text-lg ${
                    isLight ? 'bg-white border-stone-300 text-amber-700' : 'bg-zinc-900 border-zinc-700 text-amber-400'
                  }`}
                />
                <span className="text-sm font-mono text-zinc-400">%</span>
              </div>
            </div>

            <div className={`p-4 rounded-xl border space-y-2 ${
              isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-950 border-zinc-800'
            }`}>
              <label className="block text-xs font-mono font-bold text-zinc-500 dark:text-zinc-400">EXPECTED MSTE SCORE (out of 75)</label>
              <input
                type="number"
                min="0"
                max="75"
                value={solverMste}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setSolverMste(Number(e.target.value))}
                className={`w-full p-2.5 rounded-lg border font-mono font-bold text-lg ${
                  isLight ? 'bg-white border-stone-300 text-amber-700' : 'bg-zinc-900 border-zinc-700 text-amber-400'
                }`}
              />
            </div>

            <div className={`p-4 rounded-xl border space-y-2 ${
              isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-950 border-zinc-800'
            }`}>
              <label className="block text-xs font-mono font-bold text-zinc-500 dark:text-zinc-400">EXPECTED HPGE SCORE (out of 50)</label>
              <input
                type="number"
                min="0"
                max="50"
                value={solverHpge}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setSolverHpge(Number(e.target.value))}
                className={`w-full p-2.5 rounded-lg border font-mono font-bold text-lg ${
                  isLight ? 'bg-white border-stone-300 text-amber-700' : 'bg-zinc-900 border-zinc-700 text-amber-400'
                }`}
              />
            </div>
          </div>

          <div className={`p-6 rounded-2xl border flex flex-col md:flex-row items-center justify-between gap-4 ${
            isLight ? 'bg-amber-50/60 border-amber-200' : 'bg-zinc-950 border-amber-500/30'
          }`}>
            <div>
              <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 uppercase">Minimum PSAD Score Required</span>
              <div className="text-3xl sm:text-4xl font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-1">
                {requiredPsadItems <= 75 ? (
                  `${requiredPsadItems} / 75 items (${requiredPsadPct.toFixed(1)}%)`
                ) : (
                  <span className="text-rose-500 text-2xl">Mathematically Unattainable (&gt; 75 items needed)</span>
                )}
              </div>
            </div>
            <div className="text-right text-xs font-mono text-zinc-500 dark:text-zinc-400">
              <p>MSTE Contribution: {(solverMstePct * 0.35).toFixed(1)}%</p>
              <p>HPGE Contribution: {(solverHpgePct * 0.3).toFixed(1)}%</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FIELD ENGINEERING QUICK CALCS */}
      {activeTab === 'quick-calc' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Concrete Batch Estimator */}
          <div className={`p-6 rounded-2xl border space-y-4 shadow-lg ${
            isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800'
          }`}>
            <h3 className={`font-bold text-base flex items-center space-x-2 ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              <Layers className="w-5 h-5 text-amber-500" />
              <span>Concrete Mix Estimator (DPWH / NSCP standard)</span>
            </h3>
            <p className={`text-xs ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              Estimate 40kg cement bags, sand and gravel volume for poured concrete.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-zinc-500 dark:text-zinc-400 mb-1">CONCRETE VOLUME (m³)</label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={concreteVol}
                  onChange={(e) => setConcreteVol(Math.max(0.1, Number(e.target.value) || 1))}
                  className={`w-full p-2.5 rounded-lg border font-mono font-bold ${
                    isLight ? 'bg-white border-stone-300 text-amber-700' : 'bg-zinc-950 border-zinc-700 text-amber-400'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-zinc-500 dark:text-zinc-400 mb-1">CLASS SPECIFICATION</label>
                <select
                  value={mixClass}
                  onChange={(e) => setMixClass(e.target.value as any)}
                  className={`w-full p-2.5 rounded-lg border font-mono text-xs ${
                    isLight ? 'bg-white border-stone-300 text-zinc-900' : 'bg-zinc-950 border-zinc-700 text-white'
                  }`}
                >
                  <option value="A">Class A (1:2:4) - Beams & Slabs</option>
                  <option value="B">Class B (1:2.5:5) - Footings</option>
                  <option value="C">Class C (1:3:6) - Lean Concrete</option>
                  <option value="D">Class D (1:3.5:7) - Massive Fill</option>
                </select>
              </div>
            </div>

            <div className={`p-4 rounded-xl border space-y-2 font-mono text-xs ${
              isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-950 border-zinc-800'
            }`}>
              <div className="flex justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Cement (40kg Bags):</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {Math.ceil(concreteVol * mixFactors[mixClass].cement)} bags
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Sand Volume:</span>
                <span className={`font-bold ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                  {(concreteVol * mixFactors[mixClass].sand).toFixed(2)} m³
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Gravel Volume:</span>
                <span className={`font-bold ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                  {(concreteVol * mixFactors[mixClass].gravel).toFixed(2)} m³
                </span>
              </div>
              <p className={`text-[11px] pt-2 border-t ${
                isLight ? 'text-zinc-500 border-stone-200' : 'text-zinc-500 border-zinc-800'
              }`}>
                Application: {mixFactors[mixClass].psi}
              </p>
            </div>
          </div>

          {/* Quick Rebar Area Table */}
          <div className={`p-6 rounded-2xl border space-y-4 shadow-lg ${
            isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800'
          }`}>
            <h3 className={`font-bold text-base flex items-center space-x-2 ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>Standard Metric Rebar Areas (As)</span>
            </h3>
            <p className={`text-xs ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              Standard cross-sectional areas for Philippine standard deformed bars.
            </p>

            <div className="space-y-1.5 font-mono text-xs">
              {[
                { dia: '10 mm', single: 78.5, three: 235.6, four: 314.2 },
                { dia: '12 mm', single: 113.1, three: 339.3, four: 452.4 },
                { dia: '16 mm', single: 201.1, three: 603.2, four: 804.2 },
                { dia: '20 mm', single: 314.2, three: 942.5, four: 1256.6 },
                { dia: '25 mm', single: 490.9, three: 1472.6, four: 1963.5 },
                { dia: '28 mm', single: 615.8, three: 1847.3, four: 2463.0 },
                { dia: '32 mm', single: 804.2, three: 2412.7, four: 3217.0 },
              ].map((r) => (
                <div
                  key={r.dia}
                  className={`flex items-center justify-between p-2 rounded-lg border ${
                    isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-950 border-zinc-800/80'
                  }`}
                >
                  <span className="font-bold text-amber-600 dark:text-amber-400">{r.dia}</span>
                  <span className={isLight ? 'text-zinc-800' : 'text-zinc-300'}>1 bar: {r.single} mm²</span>
                  <span className={isLight ? 'text-zinc-600' : 'text-zinc-400'}>3 bars: {r.three} mm²</span>
                  <span className={isLight ? 'text-zinc-600' : 'text-zinc-400'}>4 bars: {r.four} mm²</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
