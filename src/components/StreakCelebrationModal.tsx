import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { StreakMilestoneBadge } from '../data/streakBadges';
import { CircleStreakBadge } from './CircleStreakBadge';
import {
  Flame,
  Sparkles,
  Award,
  Check,
  Copy,
  ArrowRight,
  X,
  Share2,
  HardHat,
  Trophy,
} from 'lucide-react';

import { SwipeableModalCard } from './SwipeableModalCard';

interface StreakCelebrationModalProps {
  badge: StreakMilestoneBadge | null;
  onClose: () => void;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  opacity: number;
  shape: 'rect' | 'circle' | 'star';
}

const CONFETTI_COLORS = [
  '#f59e0b', // Amber
  '#ea580c', // Orange
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#ec4899', // Rose
  '#8b5cf6', // Violet
  '#fbbf24', // Yellow Gold
  '#ffffff', // White Spark
];

import { useModalDismiss } from '../hooks/useModalDismiss';

export const StreakCelebrationModal: React.FC<StreakCelebrationModalProps> = ({
  badge,
  onClose,
}) => {
  const { userProfile, activeThemeId, playSoundEvent, showToast } = useApp();
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const isLight = isLightTheme(activeThemeId);

  useModalDismiss(Boolean(badge), onClose);

  // Play fanfare and initiate confetti when badge opens
  useEffect(() => {
    if (!badge) return;

    // Play milestone triumph audio
    playSoundEvent('streak_milestone');

    // Confetti physics setup
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);

    const particles: ConfettiParticle[] = [];
    const count = 90;

    // Create central explosion particles
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 8;
      particles.push({
        x: width / 2 + (Math.random() - 0.5) * 80,
        y: height / 2 - 40 + (Math.random() - 0.5) * 60,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5, // Initial upward burst
        size: 5 + Math.random() * 7,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.18,
        opacity: 1,
        shape: Math.random() > 0.4 ? 'rect' : Math.random() > 0.5 ? 'circle' : 'star',
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      let aliveCount = 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16; // Gravity
        p.vx *= 0.985; // Air resistance
        p.rotation += p.vRot;

        if (p.y > height / 2) {
          p.opacity -= 0.007;
        }

        if (p.opacity > 0.05 && p.y < height + 50) {
          aliveCount++;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.globalAlpha = Math.max(0, p.opacity);
          ctx.fillStyle = p.color;

          if (p.shape === 'rect') {
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.55);
          } else if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Star particle
            ctx.beginPath();
            ctx.arc(0, 0, p.size / 2.5, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      }

      if (aliveCount > 0) {
        animFrameRef.current = requestAnimationFrame(render);
      } else {
        animFrameRef.current = null;
      }
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, [badge, playSoundEvent]);

  if (!badge) return null;

  const handleShare = () => {
    const textToCopy = `🏆 CELE Grind Tracker Milestone Unlocked!\n🔥 ${badge.title} (${badge.days}-Day Streak)\n👷 Engr. ${userProfile.name || 'Future Engineer'}\n${badge.quote}\nPadayon, future Civil Engineer! 👷‍♂️✨`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    showToast('✓ Achievement copied to clipboard! Share it with your fellow examinees!');
    setTimeout(() => setCopied(false), 2500);
  };

  const modalContent = (
    <div
      style={{ zIndex: 100005 }}
      className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-overlay-fade select-none overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* 60 FPS Canvas Fireworks Confetti */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-10"
        aria-hidden="true"
      />

      <SwipeableModalCard
        onClose={onClose}
        isLight={isLight}
        className={`relative z-20 w-full max-w-md rounded-3xl border shadow-2xl p-6 sm:p-8 space-y-6 text-center animate-in zoom-in-95 duration-300 overflow-hidden ${
          isLight
            ? 'bg-[#fdfbf7] border-amber-300/80 text-[#28231d] shadow-amber-500/20'
            : 'bg-gradient-to-b from-zinc-950 via-[#141210] to-zinc-950 border-amber-500/40 text-white shadow-amber-500/10'
        }`}
      >
        {/* Ambient Halo Behind Medallion */}
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-80 h-80 bg-gradient-to-b from-amber-500/25 via-orange-500/15 to-transparent rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className={`absolute top-4 right-4 p-2 rounded-xl transition-colors cursor-pointer ${
            isLight ? 'text-zinc-400 hover:text-black hover:bg-zinc-200' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
          }`}
          title="Close celebration"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Kicker: Tier & Milestone Header */}
        <div className="space-y-1.5 pt-1">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-yellow-500/20 border border-amber-500/40 text-amber-500 font-mono text-[11px] font-black uppercase tracking-widest shadow-sm">
            <Sparkles className="w-3.5 h-3.5 animate-spin" />
            <span>{badge.tier} &bull; {badge.engineeringField} Milestone</span>
          </div>

          <h2 className={`text-2xl sm:text-3xl font-black tracking-tight ${isLight ? 'text-zinc-900' : 'text-white'}`}>
            Streak Celebration!
          </h2>
        </div>

        {/* Centerpiece: Glowing Animated Circular Medallion */}
        <div className="relative flex items-center justify-center my-4">
          {/* Pulsing Solar Rings */}
          <div className="absolute w-40 h-40 sm:w-44 sm:h-44 rounded-full border-2 border-dashed border-amber-500/40 animate-spin-slow pointer-events-none" />
          <div
            className="absolute w-48 h-48 rounded-full blur-2xl pointer-events-none opacity-40 animate-pulse"
            style={{ backgroundColor: badge.accentColor }}
          />

          {/* Authentic Civil Engineering Circle Medallion */}
          <CircleStreakBadge
            badge={badge}
            unlocked={true}
            size="xl"
            showLabel={false}
            isLight={isLight}
          />
        </div>

        {/* Badge Title & Examinee Honors */}
        <div className="space-y-2 pt-2">
          <h3 className="text-xl sm:text-2xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-300">
            {badge.title}
          </h3>

          <p className={`text-xs font-mono font-semibold max-w-sm mx-auto leading-relaxed ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>
            {badge.desc}
          </p>
        </div>

        {/* Engineering Lore / Quote Card */}
        <div className={`p-4 rounded-2xl border text-xs text-left space-y-1.5 ${
          isLight ? 'bg-amber-50/70 border-amber-200' : 'bg-zinc-900/80 border-zinc-800'
        }`}>
          <div className="flex items-center space-x-1.5 text-amber-500 font-mono font-bold text-[10px] uppercase tracking-wider">
            <Award className="w-3.5 h-3.5" />
            <span>Engineering Discipline Record</span>
          </div>
          <p className={`font-serif italic text-xs leading-relaxed ${isLight ? 'text-amber-900' : 'text-amber-100'}`}>
            {badge.quote}
          </p>
          <p className={`text-[11px] font-mono leading-tight pt-1 border-t border-amber-500/20 ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
            {badge.lore}
          </p>
        </div>

        {/* Action Controls */}
        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-extrabold font-mono text-sm transition-all flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/25 cursor-pointer active:scale-95"
          >
            <Flame className="w-4 h-4 fill-black" />
            <span>KEEP THE FLAME BURNING!</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleShare}
            className={`w-full py-2.5 rounded-2xl border text-xs font-mono font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer ${
              copied
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                : isLight
                ? 'bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-300'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border-zinc-800'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>COPIED TO CLIPBOARD!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-amber-500" />
                <span>SHARE CELEBRATION</span>
              </>
            )}
          </button>
        </div>
      </SwipeableModalCard>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
