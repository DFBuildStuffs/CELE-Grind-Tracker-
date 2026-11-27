import React, { useEffect, useMemo, useRef } from 'react';
import { HunterRankId } from '../types';
import { RANK_VISUAL_CONFIG } from './HunterRankAvatar';

export type AscensionAuraMode =
  | 'ascension-rank'
  | 'gate-vault'
  | 'red-gate'
  | 'monarch-domain'
  | 'monarch-low-time'
  | 'study-focus'
  | 'study-break'
  | 'study-paused'
  | 'solo-system'
  | 'solo-monarch'
  | 'solo-red-gate'
  | 'retro-arcade'
  | 'retro-gameboy'
  | 'retro-synthwave';

interface AscensionAuraBackgroundProps {
  mode: AscensionAuraMode;
  rankId: HunterRankId;
  isLight?: boolean;
  isNight?: boolean;
  paused?: boolean;
}

interface AuraPalette {
  primaryRgb: string;
  secondaryRgb: string;
  tertiaryRgb: string;
  emberColors: string[];
  intensity: number;
}

interface AuraParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  maxAlpha: number;
  swayPhase: number;
  swaySpeed: number;
  color: string;
  isWisp: boolean;
  wispLength: number;
}

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '245, 158, 11';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export const AscensionAuraBackground: React.FC<AscensionAuraBackgroundProps> = ({
  mode,
  rankId,
  isLight = false,
  isNight = false,
  paused = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const particlesRef = useRef<AuraParticle[]>([]);
  const dimsRef = useRef<{ width: number; height: number }>({ width: 1200, height: 800 });
  const isTabVisibleRef = useRef<boolean>(
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  );
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;

  const palette: AuraPalette = useMemo(() => {
    if (mode === 'solo-system') {
      return {
        primaryRgb: '56, 189, 248', // Arcane System Cyan
        secondaryRgb: '6, 182, 212', // Holographic Teal
        tertiaryRgb: '99, 102, 241', // Deep Indigo
        emberColors: ['56, 189, 248', '125, 211, 252', '6, 182, 212', '129, 140, 248'],
        intensity: 0.92,
      };
    }
    if (mode === 'solo-monarch') {
      return {
        primaryRgb: '139, 92, 246', // Shadow Monarch Violet
        secondaryRgb: '168, 85, 247', // Royal Amethyst
        tertiaryRgb: '99, 102, 241', // Abyssal Indigo
        emberColors: ['167, 139, 250', '139, 92, 246', '192, 132, 252', '129, 140, 248'],
        intensity: 0.96,
      };
    }
    if (mode === 'solo-red-gate') {
      return {
        primaryRgb: '244, 63, 94', // Red Gate Crimson
        secondaryRgb: '249, 115, 22', // Ember Flare
        tertiaryRgb: '239, 68, 68', // Scarlet Core
        emberColors: ['244, 63, 94', '251, 113, 133', '249, 115, 22'],
        intensity: 0.92,
      };
    }
    if (mode === 'retro-arcade') {
      return {
        primaryRgb: '250, 204, 21',
        secondaryRgb: '34, 211, 238',
        tertiaryRgb: '74, 222, 128',
        emberColors: ['250, 204, 21', '34, 211, 238', '74, 222, 128'],
        intensity: 0.85,
      };
    }
    if (mode === 'retro-gameboy') {
      return {
        primaryRgb: '163, 230, 53',
        secondaryRgb: '74, 222, 128',
        tertiaryRgb: '45, 212, 191',
        emberColors: ['163, 230, 53', '74, 222, 128', '132, 204, 22'],
        intensity: 0.82,
      };
    }
    if (mode === 'retro-synthwave') {
      return {
        primaryRgb: '251, 113, 133',
        secondaryRgb: '56, 189, 248',
        tertiaryRgb: '192, 132, 252',
        emberColors: ['251, 113, 133', '56, 189, 248', '192, 132, 252'],
        intensity: 0.9,
      };
    }
    if (mode === 'monarch-low-time') {
      return {
        primaryRgb: '244, 63, 94', // Crimson warning
        secondaryRgb: '245, 158, 11', // Urgent amber
        tertiaryRgb: '139, 92, 246', // Monarch violet undertone
        emberColors: ['244, 63, 94', '251, 146, 60', '251, 191, 36', '167, 139, 250'],
        intensity: 1.15,
      };
    }
    if (mode === 'monarch-domain') {
      return {
        primaryRgb: '139, 92, 246', // Royal violet
        secondaryRgb: '99, 102, 241', // Sovereign indigo
        tertiaryRgb: '192, 132, 252', // Crown amethyst
        emberColors: ['167, 139, 250', '129, 140, 248', '216, 180, 254', '251, 191, 36'],
        intensity: 1.05,
      };
    }
    if (mode === 'red-gate') {
      return {
        primaryRgb: '244, 63, 94', // Crimson rose
        secondaryRgb: '249, 115, 22', // Ember orange
        tertiaryRgb: '251, 113, 133',
        emberColors: ['244, 63, 94', '251, 146, 60', '253, 164, 175'],
        intensity: 1.0,
      };
    }
    if (mode === 'study-break') {
      return {
        primaryRgb: '16, 185, 129', // Astral emerald mana
        secondaryRgb: '56, 189, 248', // Tranquil cyan
        tertiaryRgb: '125, 211, 252',
        emberColors: ['52, 211, 153', '56, 189, 248', '167, 243, 208'],
        intensity: 0.85,
      };
    }
    if (mode === 'study-paused') {
      return {
        primaryRgb: '245, 158, 11', // Suspended amber
        secondaryRgb: '217, 119, 6',
        tertiaryRgb: '148, 163, 184',
        emberColors: ['251, 191, 36', '245, 158, 11', '148, 163, 184'],
        intensity: 0.55,
      };
    }
    if (mode === 'study-focus') {
      return {
        primaryRgb: '56, 189, 248', // Solo Leveling System mana cyan
        secondaryRgb: '99, 102, 241', // Sovereign indigo
        tertiaryRgb: '139, 92, 246', // Shadow Monarch violet
        emberColors: ['56, 189, 248', '129, 140, 248', '167, 139, 250', '96, 165, 250'],
        intensity: 1.05,
      };
    }
    if (mode === 'gate-vault') {
      return {
        primaryRgb: '245, 158, 11', // Gate amber
        secondaryRgb: '139, 92, 246', // Dimensional rift violet
        tertiaryRgb: '14, 165, 233', // Portal cyan
        emberColors: ['251, 191, 36', '167, 139, 250', '56, 189, 248'],
        intensity: 0.92,
      };
    }

    // Ascension Rank-driven aura
    const cfg = RANK_VISUAL_CONFIG[rankId];
    const rankPower: Record<HunterRankId, number> = {
      E: 0.65,
      D: 0.78,
      C: 0.86,
      B: 0.95,
      A: 1.04,
      S: 1.12,
      NATIONAL: 1.2,
    };
    const primaryRgb = hexToRgbTuple(cfg.primary);
    const secondaryRgb = hexToRgbTuple(cfg.secondary);
    const tertiaryRgb =
      rankId === 'NATIONAL'
        ? '251, 191, 36'
        : rankId === 'S'
        ? '249, 115, 22'
        : secondaryRgb;

    return {
      primaryRgb,
      secondaryRgb,
      tertiaryRgb,
      emberColors: [primaryRgb, secondaryRgb, tertiaryRgb],
      intensity: rankPower[rankId] || 0.9,
    };
  }, [mode, rankId]);

  // Rising aura embers & soft edge wisps rendered on single DPR-capped canvas (~30fps)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const spawnParticles = (width: number, height: number) => {
      const count = Math.min(44, Math.max(24, Math.floor((width * height) / 36000)));
      const next: AuraParticle[] = [];
      for (let i = 0; i < count; i++) {
        const isWisp = i % 4 === 0;
        const maxAlpha = (isWisp ? 0.18 : 0.48) * palette.intensity * (isLight ? 0.75 : 1);
        next.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.25,
          vy: -(isWisp ? 0.7 + Math.random() * 0.7 : 0.45 + Math.random() * 0.95),
          radius: isWisp ? 1.4 : 1.4 + Math.random() * 2.5,
          alpha: Math.random() * maxAlpha,
          maxAlpha,
          swayPhase: Math.random() * Math.PI * 2,
          swaySpeed: 0.015 + Math.random() * 0.02,
          color: palette.emberColors[i % palette.emberColors.length],
          isWisp,
          wispLength: isWisp ? 26 + Math.random() * 34 : 0,
        });
      }
      particlesRef.current = next;
    };

    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const width = window.innerWidth;
      const height = window.innerHeight;
      dimsRef.current = { width, height };
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
      spawnParticles(width, height);
    };

    updateSize();
    window.addEventListener('resize', updateSize, { passive: true });

    if (paused || motionQuery.matches) {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      ctx.clearRect(0, 0, dimsRef.current.width, dimsRef.current.height);
      return () => {
        window.removeEventListener('resize', updateSize);
      };
    }

    let lastFrameTime = 0;
    const TARGET_FRAME_MS = 33;

    const render = (now: number) => {
      if (!isTabVisibleRef.current || motionQuery.matches || pausedRef.current) {
        animFrameRef.current = null;
        return;
      }
      if (now - lastFrameTime < TARGET_FRAME_MS) {
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }
      lastFrameTime = now;

      const { width, height } = dimsRef.current;
      ctx.clearRect(0, 0, width, height);

      const list = particlesRef.current;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.swayPhase += p.swaySpeed;
        p.x += p.vx + Math.sin(p.swayPhase) * 0.28;
        p.y += p.vy;

        // Vertical fade envelope near top and bottom
        const yProgress = 1 - p.y / Math.max(1, height);
        const envelope =
          yProgress < 0.12
            ? yProgress / 0.12
            : yProgress > 0.85
            ? Math.max(0, (1 - yProgress) / 0.15)
            : 1;
        p.alpha = p.maxAlpha * Math.max(0, Math.min(1, envelope));

        if (p.y < -40 || p.x < -40 || p.x > width + 40) {
          p.x = Math.random() * width;
          p.y = height + 20;
        }

        if (p.alpha <= 0.01) continue;

        if (p.isWisp) {
          const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.wispLength);
          grad.addColorStop(0, `rgba(${p.color}, 0)`);
          grad.addColorStop(0.5, `rgba(${p.color}, ${p.alpha})`);
          grad.addColorStop(1, `rgba(${p.color}, 0)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + Math.sin(p.swayPhase) * 4, p.y + p.wispLength);
          ctx.stroke();
        } else {
          // Outer soft halo + bright core without expensive shadowBlur
          ctx.fillStyle = `rgba(${p.color}, ${p.alpha * 0.28})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.6, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    const startIfVisible = () => {
      isTabVisibleRef.current = document.visibilityState === 'visible';
      if (isTabVisibleRef.current && !pausedRef.current && !motionQuery.matches && animFrameRef.current === null) {
        animFrameRef.current = requestAnimationFrame(render);
      } else if ((!isTabVisibleRef.current || pausedRef.current || motionQuery.matches) && animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };

    startIfVisible();
    document.addEventListener('visibilitychange', startIfVisible);

    return () => {
      window.removeEventListener('resize', updateSize);
      document.removeEventListener('visibilitychange', startIfVisible);
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, [palette, isLight, isNight, paused]);

  const isLowTimeMode = mode === 'monarch-low-time';
  const primaryOpacity = isLight ? 0.2 : isNight ? 0.22 : 0.27;
  const secondaryOpacity = isLight ? 0.16 : isNight ? 0.18 : 0.22;
  const coronaOpacity = isLight ? 0.08 : isNight ? 0.12 : 0.16;

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-[1] ambient-bg-particle ambient-canvas-decor"
      aria-hidden="true"
    >
      {/* Subtle Fullscreen Low-Time Warning Pulse Wash (< 2 mins in Monarch's Domain) */}
      {isLowTimeMode && (
        <div
          className={`absolute inset-0 transition-opacity duration-700 ${
            !paused ? 'animate-aura-low-time' : 'opacity-45'
          }`}
          style={{
            background: isLight
              ? 'radial-gradient(circle at 50% 45%, rgba(244, 63, 94, 0.06) 0%, rgba(245, 158, 11, 0.12) 55%, rgba(225, 29, 72, 0.18) 100%)'
              : 'radial-gradient(circle at 50% 45%, rgba(244, 63, 94, 0.04) 0%, rgba(245, 158, 11, 0.1) 52%, rgba(225, 29, 72, 0.24) 100%)',
          }}
        />
      )}

      {/* Top Sovereign Aura Crown */}
      <div
        className={`absolute -top-32 left-1/2 -translate-x-1/2 w-[92vw] max-w-[980px] h-[440px] rounded-full blur-[96px] transition-all duration-1000 ${
          !paused ? 'animate-aura-breathe' : ''
        }`}
        style={{
          background: `radial-gradient(ellipse at center, rgba(${palette.primaryRgb}, ${primaryOpacity}) 0%, rgba(${palette.secondaryRgb}, ${primaryOpacity * 0.52}) 48%, transparent 74%)`,
        }}
      />

      {/* Left Dimensional Counter-Plume */}
      <div
        className={`absolute top-1/3 -left-28 w-[52vw] max-w-[620px] h-[520px] rounded-full blur-[110px] transition-all duration-1000 ${
          !paused ? 'animate-aura-drift-left' : ''
        }`}
        style={{
          background: `radial-gradient(circle at center, rgba(${palette.secondaryRgb}, ${secondaryOpacity}) 0%, transparent 70%)`,
        }}
      />

      {/* Right / Lower Ascending Aura Plume */}
      <div
        className={`absolute -bottom-36 -right-24 w-[60vw] max-w-[720px] h-[540px] rounded-full blur-[115px] transition-all duration-1000 ${
          !paused ? 'animate-aura-drift-right' : ''
        }`}
        style={{
          background: `radial-gradient(circle at center, rgba(${palette.tertiaryRgb}, ${secondaryOpacity}) 0%, rgba(${palette.primaryRgb}, ${secondaryOpacity * 0.45}) 45%, transparent 72%)`,
        }}
      />

      {/* Slow Rotating Mana Corona Ring */}
      <div
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[110vmin] h-[110vmin] max-w-[920px] max-h-[920px] rounded-full blur-[70px] transition-all duration-1000 ${
          !paused ? 'animate-aura-corona' : ''
        }`}
        style={{
          opacity: coronaOpacity,
          background: `conic-gradient(from 0deg, transparent 0deg, rgba(${palette.primaryRgb}, 0.75) 60deg, transparent 140deg, rgba(${palette.secondaryRgb}, 0.65) 220deg, transparent 300deg, rgba(${palette.tertiaryRgb}, 0.55) 340deg, transparent 360deg)`,
        }}
      />

      {/* Live Canvas Mana Embers & Rising Aura Wisps */}
      <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" />
    </div>
  );
};
