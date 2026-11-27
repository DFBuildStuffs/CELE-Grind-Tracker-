import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crown, Sparkles } from 'lucide-react';

export interface ManaOverloadEventDetail {
  sessionId?: string;
}

interface ManaOverloadEffectProps {
  isLight: boolean;
  reducedMotion: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  prevX: number;
  prevY: number;
  size: number;
  rotation: number;
  vr: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'shard' | 'streak' | 'ember';
  color: string;
  glow: string;
  drag: number;
  buoyancy: number;
  swayPhase: number;
}

const OVERLOAD_DURATION_MS = 2400;
const REDUCED_DURATION_MS = 1400;

export const ManaOverloadEffect: React.FC<ManaOverloadEffectProps> = ({
  isLight,
  reducedMotion,
}) => {
  const [burstKey, setBurstKey] = useState<number>(0);
  const [isActive, setIsActive] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const lastTriggerRef = useRef<{ sessionId: string; at: number }>({
    sessionId: '',
    at: 0,
  });

  const isReducedMotion = (() => {
    if (reducedMotion) return true;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  })();

  useEffect(() => {
    const handleOverload = (evt: Event) => {
      const custom = evt as CustomEvent<ManaOverloadEventDetail | undefined>;
      const sessionId = custom?.detail?.sessionId || '';
      const now = Date.now();

      // Deduplicate simultaneous triggers from AppContext + MonarchManaBar for the same session
      if (
        (sessionId &&
          lastTriggerRef.current.sessionId === sessionId &&
          now - lastTriggerRef.current.at < 2600) ||
        now - lastTriggerRef.current.at < 400
      ) {
        return;
      }
      lastTriggerRef.current = { sessionId, at: now };

      setBurstKey((prev) => prev + 1);
      setIsActive(true);

      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = window.setTimeout(
        () => {
          setIsActive(false);
          hideTimerRef.current = null;
        },
        isReducedMotion ? REDUCED_DURATION_MS : OVERLOAD_DURATION_MS
      );
    };

    window.addEventListener('cele_mana_overload', handleOverload);
    return () => {
      window.removeEventListener('cele_mana_overload', handleOverload);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [isReducedMotion]);

  useEffect(() => {
    if (!isActive || burstKey === 0 || isReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Check if Mana Bar element is visible on screen so particles erupt from it too
    const manaBarEl = document.querySelector('[data-monarch-mana-bar="true"]');
    const barRect = manaBarEl ? manaBarEl.getBoundingClientRect() : null;
    const hasVisibleBar = Boolean(
      barRect &&
        barRect.width > 40 &&
        barRect.bottom > 0 &&
        barRect.top < height
    );

    const centerX = width / 2;
    const centerY = hasVisibleBar && barRect
      ? Math.max(height * 0.25, Math.min(height * 0.65, barRect.top - 48))
      : height * 0.44;

    const darkColors = [
      { color: '#e0f2fe', glow: '#38bdf8' }, // Crystalline cyan
      { color: '#38bdf8', glow: '#0284c7' }, // Arcane sky
      { color: '#c4b5fd', glow: '#8b5cf6' }, // Monarch violet
      { color: '#818cf8', glow: '#6366f1' }, // Indigo aura
      { color: '#6ee7b7', glow: '#10b981' }, // Level-up emerald
      { color: '#fde68a', glow: '#f59e0b' }, // Sovereign gold spark
    ];

    const lightColors = [
      { color: '#0284c7', glow: '#38bdf8' },
      { color: '#6d28d9', glow: '#8b5cf6' },
      { color: '#4f46e5', glow: '#6366f1' },
      { color: '#059669', glow: '#10b981' },
      { color: '#d97706', glow: '#f59e0b' },
      { color: '#7c3aed', glow: '#a78bfa' },
    ];

    const palette = isLight ? lightColors : darkColors;
    const pick = () => palette[Math.floor(Math.random() * palette.length)];

    const particles: Particle[] = [];

    // 1. Center Radial Crystalline Shards (34)
    for (let i = 0; i < 34; i++) {
      const angle = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.22;
      const speed = 4.8 + Math.random() * 10.5;
      const tone = pick();
      particles.push({
        x: centerX,
        y: centerY,
        prevX: centerX,
        prevY: centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        size: 5 + Math.random() * 8,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        alpha: 1,
        life: 0,
        maxLife: 1.25 + Math.random() * 0.85,
        kind: 'shard',
        color: tone.color,
        glow: tone.glow,
        drag: 0.952,
        buoyancy: -0.025,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }

    // 2. High-Velocity Mana Energy Streaks (42)
    for (let i = 0; i < 42; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 9 + Math.random() * 15;
      const tone = pick();
      const ox = centerX + (Math.random() - 0.5) * 28;
      const oy = centerY + (Math.random() - 0.5) * 18;
      particles.push({
        x: ox,
        y: oy,
        prevX: ox,
        prevY: oy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.8 + Math.random() * 2.4,
        rotation: angle,
        vr: 0,
        alpha: 1,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.55,
        kind: 'streak',
        color: tone.color,
        glow: tone.glow,
        drag: 0.94,
        buoyancy: 0,
        swayPhase: 0,
      });
    }

    // 3. Mana Bar Eruption & Rising Arcane Embers (44)
    for (let i = 0; i < 44; i++) {
      const spawnFromBar = hasVisibleBar && barRect && i < 28;
      const ox = spawnFromBar && barRect
        ? barRect.left + Math.random() * barRect.width
        : centerX + (Math.random() - 0.5) * Math.min(340, width * 0.55);
      const oy = spawnFromBar && barRect
        ? barRect.top + barRect.height * 0.5
        : centerY + (Math.random() - 0.5) * 90;

      const tone = pick();
      const spreadX = spawnFromBar ? (Math.random() - 0.5) * 5.2 : (Math.random() - 0.5) * 6.5;
      const burstUp = spawnFromBar ? -(2.8 + Math.random() * 6.5) : -(1.5 + Math.random() * 5.2);

      particles.push({
        x: ox,
        y: oy,
        prevX: ox,
        prevY: oy,
        vx: spreadX,
        vy: burstUp,
        size: 2.2 + Math.random() * 3.8,
        rotation: 0,
        vr: 0,
        alpha: 0.95,
        life: 0,
        maxLife: 1.35 + Math.random() * 0.95,
        kind: 'ember',
        color: tone.color,
        glow: tone.glow,
        drag: 0.968,
        buoyancy: -0.055,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';

      let aliveCount = 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        aliveCount++;

        const progress = p.life / p.maxLife;
        const fadeOut = progress < 0.12 ? progress / 0.12 : Math.pow(1 - (progress - 0.12) / 0.88, 1.45);
        p.alpha = Math.max(0, Math.min(1, fadeOut));

        p.prevX = p.x;
        p.prevY = p.y;

        const dragFactor = Math.pow(p.drag, dt * 60);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.buoyancy * (dt * 60);

        if (p.kind === 'ember') {
          p.vx += Math.sin(now * 0.006 + p.swayPhase) * 0.045 * (dt * 60);
        }

        p.x += p.vx * (dt * 60);
        p.y += p.vy * (dt * 60);
        p.rotation += p.vr * (dt * 60);

        ctx.save();
        ctx.globalAlpha = p.alpha;

        if (p.kind === 'streak') {
          const tailX = p.x - p.vx * 2.4;
          const tailY = p.y - p.vy * 2.4;
          const grad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
          grad.addColorStop(0, 'rgba(255,255,255,0)');
          grad.addColorStop(0.65, p.glow);
          grad.addColorStop(1, p.color);
          ctx.strokeStyle = grad;
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else if (p.kind === 'shard') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          const s = p.size * (1 - progress * 0.25);
          ctx.shadowColor = p.glow;
          ctx.shadowBlur = isLight ? 6 : 12;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.42, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s * 0.42, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.shadowColor = p.glow;
          ctx.shadowBlur = isLight ? 8 : 14;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - progress * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      ctx.globalCompositeOperation = 'source-over';

      if (aliveCount > 0) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isActive, burstKey, isLight, isReducedMotion]);

  if (!isActive || typeof document === 'undefined') return null;

  return createPortal(
    <div
      key={burstKey}
      style={{ zIndex: 100020 }}
      className="fixed inset-0 pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Screen-edge Mana Resonance Vignette Surge */}
      <div
        className="absolute inset-0 monarch-mana-overload-flash"
        style={{
          background: isLight
            ? 'radial-gradient(circle at 50% 42%, rgba(124, 58, 237, 0.16) 0%, rgba(14, 165, 233, 0.1) 42%, transparent 74%)'
            : 'radial-gradient(circle at 50% 42%, rgba(56, 189, 248, 0.24) 0%, rgba(139, 92, 246, 0.18) 38%, rgba(16, 185, 129, 0.08) 65%, transparent 82%)',
        }}
      />

      {/* Expanding Concentric Shockwave Rings */}
      {!isReducedMotion && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-44 h-44 sm:w-56 sm:h-56 rounded-full border-2 monarch-mana-overload-ring"
            style={{
              borderColor: isLight ? 'rgba(109, 40, 217, 0.65)' : 'rgba(56, 189, 248, 0.85)',
              boxShadow: isLight
                ? '0 0 28px rgba(109, 40, 217, 0.25)'
                : '0 0 40px rgba(56, 189, 248, 0.55), inset 0 0 24px rgba(139, 92, 246, 0.35)',
            }}
          />
          <div
            className="absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full border monarch-mana-overload-ring-delayed"
            style={{
              borderColor: isLight ? 'rgba(5, 150, 105, 0.6)' : 'rgba(52, 211, 153, 0.8)',
              boxShadow: isLight
                ? '0 0 20px rgba(5, 150, 105, 0.2)'
                : '0 0 32px rgba(52, 211, 153, 0.45)',
            }}
          />
        </div>
      )}

      {/* Particle Explosion Canvas */}
      {!isReducedMotion && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      )}

      {/* Non-blocking System Mana Overload Notification Banner */}
      <div className="absolute top-6 sm:top-8 inset-x-0 flex justify-center px-4">
        <div
          className={`px-5 py-2.5 rounded-2xl border shadow-2xl backdrop-blur-md flex items-center gap-2.5 monarch-mana-overload-banner ${
            isLight
              ? 'bg-[#fdfbf7]/95 border-violet-400 text-[#28231d]'
              : 'bg-[#090915]/90 border-sky-400/60 text-white'
          }`}
          style={{
            boxShadow: isLight
              ? '0 14px 36px -8px rgba(109, 40, 217, 0.3)'
              : '0 0 36px -4px rgba(56, 189, 248, 0.5)',
          }}
        >
          <Crown className={`w-4 h-4 shrink-0 ${isLight ? 'text-violet-700' : 'text-sky-400'}`} />
          <span className="font-mono text-xs sm:text-sm font-black tracking-[0.14em] uppercase whitespace-nowrap">
            Mana Overload
          </span>
          <span className="opacity-40" aria-hidden="true">&middot;</span>
          <span className={`font-mono text-xs font-bold whitespace-nowrap ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>
            100% Charged
          </span>
          <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
        </div>
      </div>
    </div>,
    document.body
  );
};
