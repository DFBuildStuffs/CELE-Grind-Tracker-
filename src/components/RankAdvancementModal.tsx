import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles,
  X,
  ShieldCheck,
  ArrowRight,
  Award,
  Check,
  Gift,
  ChevronsRight,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { SwipeableModalCard } from './SwipeableModalCard';
import { HunterRankAvatar, RANK_VISUAL_CONFIG } from './HunterRankAvatar';
import { resolveEquippedAvatar } from '../data/hunterAvatars';
import { soundPackManager } from '../services/soundPackManager';
import { isLightTheme } from '../themes/themeConfig';

interface CeremonyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  kind: 'burst' | 'ember';
}

export const RankAdvancementModal: React.FC = () => {
  const {
    activeRankUpEvent,
    dismissRankUpEvent,
    activeThemeId,
    soundSettings,
    ascensionState,
    equipAscensionTitle,
  } = useApp();

  const [phase, setPhase] = useState<'ceremony' | 'modal'>('ceremony');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useModalDismiss(Boolean(activeRankUpEvent), dismissRankUpEvent);

  const isLight = isLightTheme(activeThemeId);
  const reducedMotion = soundSettings.reducedMotion;

  useEffect(() => {
    if (!activeRankUpEvent) return;

    if (reducedMotion) {
      setPhase('modal');
      return;
    }

    setPhase('ceremony');
    const timer = window.setTimeout(() => {
      setPhase('modal');
    }, 1700);

    return () => window.clearTimeout(timer);
  }, [activeRankUpEvent, reducedMotion]);

  // 60fps Canvas Shockwave & Rising Mana Embers
  useEffect(() => {
    if (!activeRankUpEvent || reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cfg = RANK_VISUAL_CONFIG[activeRankUpEvent.newRank.id];
    const palette = [cfg.primary, cfg.secondary, '#ffffff', '#fbbf24'];

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    };
    resize();

    const particles: CeremonyParticle[] = [];

    // Initial shockwave radial burst from center
    for (let i = 0; i < 88; i++) {
      const angle = (Math.PI * 2 * i) / 88 + (Math.random() - 0.5) * 0.25;
      const speed = 3.2 + Math.random() * 9.5;
      particles.push({
        x: width / 2,
        y: height / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.2 + Math.random() * 4.5,
        color: palette[i % palette.length],
        alpha: 1,
        decay: 0.011 + Math.random() * 0.01,
        kind: 'burst',
      });
    }

    // Continuous ascending mana embers
    for (let i = 0; i < 42; i++) {
      particles.push({
        x: Math.random() * width,
        y: height * (0.35 + Math.random() * 0.75),
        vx: (Math.random() - 0.5) * 0.7,
        vy: -(1.1 + Math.random() * 2.2),
        size: 1.5 + Math.random() * 3.2,
        color: palette[i % palette.length],
        alpha: 0.25 + Math.random() * 0.7,
        decay: 0.004,
        kind: 'ember',
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.kind === 'burst') {
          p.vx *= 0.965;
          p.vy *= 0.965;
          p.alpha -= p.decay;
        } else {
          p.vx += (Math.random() - 0.5) * 0.05;
          p.alpha -= p.decay;
          if (p.alpha <= 0.05 || p.y < -20) {
            p.x = Math.random() * width;
            p.y = height + 10;
            p.alpha = 0.35 + Math.random() * 0.55;
            p.vy = -(1.1 + Math.random() * 2.2);
          }
        }

        if (p.alpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [activeRankUpEvent, reducedMotion]);

  if (!activeRankUpEvent) return null;

  const {
    previousRank,
    newRank,
    totalRp,
    newlyUnlockedAchievements = [],
    triggerTopicTitle,
    isReplay = false,
  } = activeRankUpEvent;

  const rankCfg = RANK_VISUAL_CONFIG[newRank.id];
  const primaryUnlockedTitle = newlyUnlockedAchievements[0];
  const showcaseAvatarId =
    ascensionState.equippedAvatarId?.startsWith(`${newRank.id}-`)
      ? ascensionState.equippedAvatarId
      : resolveEquippedAvatar(undefined, { effectiveRank: newRank, totalRp }).id;

  const modalContent = (
    <div
      style={{ zIndex: 100005 }}
      className="fixed inset-0 flex items-center justify-center p-4 overflow-y-auto"
    >
      {/* Screen-Covering Dimensional Gate Backdrop */}
      <div
        className="fixed inset-0 cursor-pointer animate-overlay-fade"
        style={{
          background:
            phase === 'ceremony'
              ? `radial-gradient(circle at center, ${rankCfg.glow} 0%, rgba(9, 9, 11, 0.96) 62%, #050507 100%)`
              : 'rgba(6, 6, 9, 0.86)',
          backdropFilter: 'blur(12px)',
        }}
        onClick={() => {
          if (phase === 'modal') dismissRankUpEvent();
        }}
      />

      {/* Fullscreen Ceremony Particle Canvas */}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          className="fixed inset-0 pointer-events-none z-10"
          aria-hidden="true"
        />
      )}

      {/* ====================================================================
          PHASE 1: SCREEN-COVERING ASCENSION CEREMONY EFFECT
         ==================================================================== */}
      {phase === 'ceremony' && (
        <div className="relative z-20 flex flex-col items-center justify-center text-center select-none px-4">
          {/* Vertical Ascension Energy Pillar */}
          <div
            className="fixed top-0 bottom-0 left-1/2 -translate-x-1/2 w-56 sm:w-80 pointer-events-none animate-ascension-beam"
            style={{
              background: `linear-gradient(180deg, transparent 0%, ${rankCfg.glow} 45%, ${rankCfg.glow} 55%, transparent 100%)`,
              filter: 'blur(26px)',
            }}
          />

          {/* Expanding Concentric Shockwave Rings */}
          <div className="relative flex items-center justify-center">
            <div
              className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border-2 pointer-events-none animate-ascension-ring"
              style={{ borderColor: rankCfg.primary }}
            />
            <div
              className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border pointer-events-none animate-ascension-ring"
              style={{ borderColor: rankCfg.secondary, animationDelay: '0.24s' }}
            />

            {/* Awakening Rank Crest */}
            <div className="animate-ascension-awaken">
              <HunterRankAvatar
                rankId={newRank.id}
                avatarId={showcaseAvatarId}
                size="ceremony"
                isLight={false}
                animated={true}
              />
            </div>
          </div>

          <div className="mt-7 space-y-2 animate-fadeInUp">
            <div
              className="text-xs font-mono font-black uppercase tracking-[0.28em]"
              style={{ color: rankCfg.secondary }}
            >
              {isReplay ? 'Ceremony Replay' : 'Rank Ascension'}
            </div>
            <h2
              className="text-3xl sm:text-5xl font-black font-mono tracking-tight"
              style={{ color: '#fafafa', textShadow: `0 0 28px ${rankCfg.glow}` }}
            >
              {newRank.name}
            </h2>
            <div className="flex items-center justify-center gap-2.5 pt-1 text-xs font-mono font-bold">
              <span style={{ color: '#a1a1aa' }}>{previousRank.shortLabel}</span>
              <ArrowRight className="w-4 h-4" style={{ color: rankCfg.secondary }} />
              <span style={{ color: rankCfg.secondary }}>{newRank.shortLabel}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPhase('modal')}
            className="mt-10 px-4 py-2 rounded-full border font-mono text-xs font-bold flex items-center space-x-1.5 cursor-pointer transition-opacity hover:opacity-100 opacity-80"
            style={{
              backgroundColor: 'rgba(24, 24, 27, 0.85)',
              borderColor: 'rgba(255, 255, 255, 0.2)',
              color: '#e4e4e7',
            }}
          >
            <span>View Rewards</span>
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ====================================================================
          PHASE 2: CELEBRATORY MODAL (TITLE & REWARDS)
         ==================================================================== */}
      {phase === 'modal' && (
        <SwipeableModalCard
          onClose={dismissRankUpEvent}
          isLight={isLight}
          className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-6 sm:p-7 space-y-5 z-20 overflow-hidden animate-scaleIn modal-landscape-card ${
            isLight
              ? 'bg-[#fdfbf7] text-[#28231d]'
              : 'bg-zinc-950 text-zinc-100'
          }`}
          style={{
            borderColor: isLight ? rankCfg.borderLight : rankCfg.borderDark,
            boxShadow: `0 24px 60px -12px ${rankCfg.glow}`,
          }}
        >
          {/* Ambient Top Crest Glow */}
          <div
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-48 rounded-full blur-3xl pointer-events-none opacity-45"
            style={{ backgroundColor: rankCfg.primary }}
          />

          <div className="relative flex items-center justify-between gap-3">
            <span
              className="text-[11px] font-mono font-black uppercase tracking-widest"
              style={{ color: isLight ? rankCfg.primary : rankCfg.secondary }}
            >
              {isReplay ? 'Ceremony Replay Archive' : 'Rank Ascension Complete'}
            </span>
            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => soundPackManager.playRankAscensionFanfare(newRank.id)}
                className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                  isLight ? 'hover:bg-[#eee8dc] text-[#6e6558]' : 'hover:bg-zinc-800 text-zinc-400'
                }`}
                title="Replay Rank Fanfare Audio"
                aria-label="Replay Rank Fanfare Audio"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={dismissRankUpEvent}
                className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                  isLight ? 'hover:bg-[#eee8dc] text-[#6e6558]' : 'hover:bg-zinc-800 text-zinc-400'
                }`}
                aria-label="Close Rank Advancement Notice"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Center Animated Rank Profile Crest */}
          <div className="relative text-center space-y-3 pt-1">
            <div className="flex justify-center">
              <HunterRankAvatar
                rankId={newRank.id}
                avatarId={showcaseAvatarId}
                size="lg"
                isLight={isLight}
                animated={!reducedMotion}
              />
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl font-black font-mono tracking-tight">
                {newRank.name}
              </h2>

              <div className="flex items-center justify-center gap-2 text-xs font-mono font-bold">
                <span className={isLight ? 'text-[#6e6558]' : 'text-zinc-400'}>
                  {previousRank.shortLabel}
                </span>
                <ArrowRight
                  className="w-3.5 h-3.5"
                  style={{ color: rankCfg.primary }}
                />
                <span style={{ color: isLight ? rankCfg.primary : rankCfg.secondary }}>
                  {newRank.shortLabel}
                </span>
                <span className="opacity-40">&middot;</span>
                <span className="font-black text-amber-500">
                  {totalRp.toLocaleString()} RP
                </span>
              </div>

              {triggerTopicTitle && (
                <p className={`text-[11px] font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  Triggered by: {triggerTopicTitle}
                </p>
              )}
            </div>
          </div>

          {/* Unlocked Title Highlight */}
          <div
            className={`relative p-3.5 rounded-2xl border space-y-2 ${
              isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center space-x-2 min-w-0">
                <Award className="w-4 h-4 text-amber-500 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase opacity-70">
                    New Hunter Title
                  </div>
                  <div className="font-mono font-black text-sm truncate">
                    {primaryUnlockedTitle
                      ? primaryUnlockedTitle.unlockableHunterTitle
                      : newRank.rankTitle}
                  </div>
                </div>
              </div>

              {primaryUnlockedTitle && (
                <button
                  type="button"
                  onClick={() => equipAscensionTitle(primaryUnlockedTitle.id)}
                  disabled={ascensionState.equippedTitleId === primaryUnlockedTitle.id}
                  className={`px-2.5 py-1.5 rounded-xl font-mono font-bold text-[11px] shrink-0 whitespace-nowrap transition-all ${
                    ascensionState.equippedTitleId === primaryUnlockedTitle.id
                      ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/40 cursor-default'
                      : 'bg-amber-500 hover:bg-amber-400 text-black cursor-pointer'
                  }`}
                >
                  {ascensionState.equippedTitleId === primaryUnlockedTitle.id
                    ? 'Equipped ✓'
                    : 'Equip Title'}
                </button>
              )}
            </div>
          </div>

          {/* Rewards Summary */}
          <div
            className={`relative p-4 rounded-2xl border space-y-2 ${
              isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-mono font-bold uppercase tracking-wider text-amber-500">
              <span className="flex items-center space-x-1.5">
                <Gift className="w-3.5 h-3.5" />
                <span>Ascension Rewards</span>
              </span>
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
            </div>

            <ul className="space-y-1.5 text-xs font-mono">
              {newRank.rewards.map((reward) => (
                <li key={reward} className="flex items-center space-x-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>{reward}</span>
                </li>
              ))}
              {!isReplay && (
                <li className="flex items-center space-x-2 text-sky-400 font-semibold">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>3 New {newRank.shortLabel} Solo Leveling Avatars Unlocked in Armory</span>
                </li>
              )}
              {newlyUnlockedAchievements.map((ach) => (
                <li key={ach.id} className="flex items-center space-x-2 text-amber-500 font-semibold">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Achievement Unlocked: {ach.title}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={dismissRankUpEvent}
            className="relative w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-mono font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/25 cursor-pointer transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Continue Review</span>
          </button>
        </SwipeableModalCard>
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
