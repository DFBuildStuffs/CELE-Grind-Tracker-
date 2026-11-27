import React, { useEffect, useRef } from 'react';

import { PersonalityThemeId } from '../types';

interface LiveAmbientBackgroundProps {
  isLight?: boolean;
  isNight?: boolean;
  paused?: boolean;
  themeId?: PersonalityThemeId;
}

// Vibrant dark palette: ember orange, amber gold, sky blue, emerald, and violet
const PALETTE = [
  { name: 'ember-orange', hex: '#f97316', rgb: '249, 115, 22' },
  { name: 'amber-gold', hex: '#f59e0b', rgb: '245, 158, 11' },
  { name: 'sky-blue', hex: '#0ea5e9', rgb: '14, 165, 233' },
  { name: 'emerald', hex: '#10b981', rgb: '16, 185, 129' },
  { name: 'violet', hex: '#8b5cf6', rgb: '139, 92, 246' },
];

// Warm engineering drafting-ink palette for Light Mode
const LIGHT_PALETTE = [
  { name: 'drafting-amber', hex: '#b45309', rgb: '180, 83, 9' },
  { name: 'terracotta-ink', hex: '#c2410c', rgb: '194, 65, 12' },
  { name: 'blueprint-cerulean', hex: '#0369a1', rgb: '3, 105, 161' },
  { name: 'sage-emerald', hex: '#047857', rgb: '4, 120, 87' },
  { name: 'sepia-bronze', hex: '#92400e', rgb: '146, 64, 14' },
];

const SOLO_PALETTES: Partial<Record<PersonalityThemeId, typeof PALETTE>> = {
  'system-blue': [
    { name: 'system-cyan', hex: '#38bdf8', rgb: '56, 189, 248' },
    { name: 'arcane-teal', hex: '#06b6d4', rgb: '6, 182, 212' },
    { name: 'mana-indigo', hex: '#6366f1', rgb: '99, 102, 241' },
    { name: 'ice-blue', hex: '#7dd3fc', rgb: '125, 211, 252' },
  ],
  'shadow-monarch': [
    { name: 'monarch-violet', hex: '#8b5cf6', rgb: '139, 92, 246' },
    { name: 'amethyst', hex: '#a855f7', rgb: '168, 85, 247' },
    { name: 'sovereign-indigo', hex: '#6366f1', rgb: '99, 102, 241' },
    { name: 'crown-lilac', hex: '#c084fc', rgb: '192, 132, 252' },
  ],
  'red-gate': [
    { name: 'gate-crimson', hex: '#f43f5e', rgb: '244, 63, 94' },
    { name: 'blood-scarlet', hex: '#ef4444', rgb: '239, 68, 68' },
    { name: 'ember-orange', hex: '#f97316', rgb: '249, 115, 22' },
    { name: 'flare-rose', hex: '#fb7185', rgb: '251, 113, 133' },
  ],
  'retro-arcade': [
    { name: 'arcade-gold', hex: '#facc15', rgb: '250, 204, 21' },
    { name: 'arcade-cyan', hex: '#22d3ee', rgb: '34, 211, 238' },
    { name: 'pixel-lime', hex: '#4ade80', rgb: '74, 222, 128' },
    { name: 'coin-magenta', hex: '#f472b6', rgb: '244, 114, 182' },
  ],
  'retro-gameboy': [
    { name: 'dmg-lime', hex: '#a3e635', rgb: '163, 230, 53' },
    { name: 'dmg-emerald', hex: '#4ade80', rgb: '74, 222, 128' },
    { name: 'dmg-sage', hex: '#84cc16', rgb: '132, 204, 22' },
    { name: 'dmg-mint', hex: '#2dd4bf', rgb: '45, 212, 191' },
  ],
  'retro-synthwave': [
    { name: 'synth-coral', hex: '#fb7185', rgb: '251, 113, 133' },
    { name: 'synth-cyan', hex: '#38bdf8', rgb: '56, 189, 248' },
    { name: 'synth-orchid', hex: '#c084fc', rgb: '192, 132, 252' },
    { name: 'synth-amber', hex: '#fbbf24', rgb: '251, 191, 36' },
  ],
};

type ShapeType = 'hexagon' | 'delta-truss' | 'wavefront' | 'ring' | 'prism' | 'blob';

interface FloatingShape {
  id: number;
  type: ShapeType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  pulsePhase: number;
  pulseSpeed: number;
  color: (typeof PALETTE)[number];
  opacity: number;
  wireframeOnly?: boolean;
}

interface WaterRipple {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  opacity: number;
  colorRgb: string;
  waveCount: number;
  frequency: number;
  createdTime: number;
}

export const LiveAmbientBackground: React.FC<LiveAmbientBackgroundProps> = ({
  isLight = false,
  isNight = false,
  paused = false,
  themeId = 'dark',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePalette = SOLO_PALETTES[themeId] || (isLight ? LIGHT_PALETTE : PALETTE);
  const activePaletteRef = useRef(activePalette);
  activePaletteRef.current = activePalette;

  const shapesRef = useRef<FloatingShape[]>([]);
  const ripplesRef = useRef<WaterRipple[]>([]);
  const animFrameRef = useRef<number | null>(null);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({ x: -1000, y: -1000, active: false });
  const dimsRef = useRef<{ width: number; height: number; dpr: number }>({ width: 1200, height: 800, dpr: 1 });
  const isTabVisibleRef = useRef<boolean>(typeof document !== 'undefined' ? document.visibilityState === 'visible' : true);
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;

  // Initialize architectural and civil engineering geometric shapes (capped for low memory/CPU overhead)
  const initShapes = (width: number, height: number) => {
    const types: ShapeType[] = ['hexagon', 'delta-truss', 'wavefront', 'ring', 'prism', 'blob'];
    const count = Math.min(14, Math.max(8, Math.floor((width * height) / 115000)));
    const newShapes: FloatingShape[] = [];
    const paletteList = activePaletteRef.current;

    for (let i = 0; i < count; i++) {
      const type = types[i % types.length];
      const color = paletteList[i % paletteList.length];
      const size =
        type === 'blob'
          ? 120 + Math.random() * 110
          : type === 'delta-truss'
          ? 65 + Math.random() * 55
          : type === 'prism'
          ? 48 + Math.random() * 42
          : 42 + Math.random() * 48;

      newShapes.push({
        id: i,
        type,
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        size,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.008,
        pulsePhase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.015 + Math.random() * 0.018,
        color,
        opacity: isLight ? 0.2 + Math.random() * 0.14 : isNight ? 0.12 + Math.random() * 0.14 : 0.16 + Math.random() * 0.16,
        wireframeOnly: Math.random() > 0.45,
      });
    }

    shapesRef.current = newShapes;
  };

  // Helper to trigger water ripple waves on touch or click
  const triggerRipple = (clientX: number, clientY: number, colorChoice?: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const baseColor = colorChoice || activePaletteRef.current[0]?.rgb || (isLight ? '14, 165, 233' : '56, 189, 248');

    ripplesRef.current.push({
      id: Date.now() + Math.random(),
      x,
      y,
      radius: 2,
      maxRadius: Math.min(Math.min(rect.width, rect.height) * 0.13, 90),
      speed: 1.15,
      opacity: 0.9,
      colorRgb: baseColor,
      waveCount: 3,
      frequency: 6.5,
      createdTime: performance.now(),
    });

    if (ripplesRef.current.length > 8) {
      ripplesRef.current.shift();
    }
  };

  // Re-tint existing shapes when themeId or isLight changes
  useEffect(() => {
    const paletteList = activePaletteRef.current;
    shapesRef.current.forEach((shape, i) => {
      shape.color = paletteList[i % paletteList.length];
    });
  }, [themeId, isLight]);

  // Resize handler & event listeners
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateSize = () => {
      // Cap DPR at 1.25 to reduce fullscreen canvas backing-store RAM on Retina/tablet devices
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const width = window.innerWidth;
      const height = window.innerHeight;
      dimsRef.current = { width, height, dpr };

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(dpr, dpr);
      }

      if (shapesRef.current.length === 0) {
        initShapes(width, height);
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize, { passive: true });

    // Touch / Click water ripple effect
    const handlePointerDown = (e: PointerEvent) => {
      if (pausedRef.current || !isTabVisibleRef.current) return;
      const paletteList = activePaletteRef.current;
      const randomPalette = paletteList[Math.floor(Math.random() * paletteList.length)];
      triggerRipple(e.clientX, e.clientY, randomPalette.rgb);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (pausedRef.current) return;
      mouseRef.current = { x: e.clientX, y: e.clientY, active: true };
    };

    const handleMouseLeave = () => {
      mouseRef.current.active = false;
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    // Subtle ambient water droplet on still water every 25 seconds
    const dropletInterval = setInterval(() => {
      if (isTabVisibleRef.current && !pausedRef.current) {
        const randomX = Math.random() * dimsRef.current.width;
        const randomY = Math.random() * dimsRef.current.height;
        triggerRipple(randomX, randomY);
      }
    }, 25000);

    return () => {
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      clearInterval(dropletInterval);
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, [isLight, isNight]);

  // Main ~30 FPS Render Loop (Single Canvas, Tab-Aware, Stops rAF when paused/hidden)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (paused || motionQuery.matches) {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      ctx.clearRect(0, 0, dimsRef.current.width, dimsRef.current.height);
      return;
    }

    let lastFrameTime = 0;
    const TARGET_FRAME_MS = 32; // ~30fps saves GPU/RAM without visual stutter on ambient geometry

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

      // Clear unified canvas in one pass
      ctx.clearRect(0, 0, width, height);

      // --- 1. RENDER FLOATING ARCHITECTURAL & GEOMETRIC SHAPES ---
      const shapes = shapesRef.current;
      const mouse = mouseRef.current;

      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];

        s.x += s.vx;
        s.y += s.vy;
        s.rotation += s.vRot;
        s.pulsePhase += s.pulseSpeed;

        if (mouse.active) {
          const dx = s.x - mouse.x;
          const dy = s.y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 160 && dist > 1) {
            const force = ((160 - dist) / 160) * 0.1;
            s.x += (dx / dist) * force;
            s.y += (dy / dist) * force;
          }
        }

        const margin = s.size * 1.5;
        if (s.x < -margin) s.x = width + margin;
        if (s.x > width + margin) s.x = -margin;
        if (s.y < -margin) s.y = height + margin;
        if (s.y > height + margin) s.y = -margin;

        const pulse = 1 + Math.sin(s.pulsePhase) * 0.08;
        const currentSize = s.size * pulse;

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rotation);

        const strokeAlpha = s.opacity * (isLight ? 0.9 : 0.8);
        const fillAlpha = s.opacity * (isLight ? 0.22 : 0.18);

        ctx.strokeStyle = `rgba(${s.color.rgb}, ${strokeAlpha})`;
        ctx.lineWidth = 1.25;

        switch (s.type) {
          case 'hexagon': {
            ctx.beginPath();
            const r = currentSize / 2;
            for (let a = 0; a < 6; a++) {
              const angle = (a * Math.PI) / 3;
              const px = r * Math.cos(angle);
              const py = r * Math.sin(angle);
              if (a === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            if (!s.wireframeOnly) {
              ctx.fillStyle = `rgba(${s.color.rgb}, ${fillAlpha})`;
              ctx.fill();
            }
            ctx.stroke();
            break;
          }
          case 'delta-truss': {
            const h = currentSize;
            const b = currentSize * 0.86;
            ctx.beginPath();
            ctx.moveTo(0, -h / 2);
            ctx.lineTo(b / 2, h / 2);
            ctx.lineTo(-b / 2, h / 2);
            ctx.closePath();
            if (!s.wireframeOnly) {
              ctx.fillStyle = `rgba(${s.color.rgb}, ${fillAlpha * 0.8})`;
              ctx.fill();
            }
            ctx.stroke();

            // Inner cross struts
            ctx.beginPath();
            ctx.moveTo(0, -h / 2);
            ctx.lineTo(0, h / 2);
            ctx.moveTo(-b / 4, 0);
            ctx.lineTo(b / 4, 0);
            ctx.strokeStyle = `rgba(${s.color.rgb}, ${strokeAlpha * 0.6})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
            break;
          }
          case 'ring': {
            const r = currentSize / 2;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(${s.color.rgb}, ${strokeAlpha * 0.5})`;
            ctx.lineWidth = 0.75;
            ctx.stroke();
            break;
          }
          case 'prism': {
            const w = currentSize * 0.75;
            const h = currentSize * 0.75;
            ctx.strokeRect(-w / 2, -h / 2, w, h);
            if (!s.wireframeOnly) {
              ctx.fillStyle = `rgba(${s.color.rgb}, ${fillAlpha * 0.65})`;
              ctx.fillRect(-w / 2, -h / 2, w, h);
            }
            break;
          }
          case 'wavefront': {
            const w = currentSize;
            ctx.beginPath();
            for (let x = -w / 2; x <= w / 2; x += 4) {
              const y = Math.sin((x / w) * Math.PI * 4 + s.pulsePhase) * (currentSize * 0.15);
              if (x === -w / 2) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
            break;
          }
          case 'blob': {
            // Lightweight layered soft rings instead of per-frame createRadialGradient GC churn
            const r = currentSize / 2;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${s.color.rgb}, ${fillAlpha * 0.22})`;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${s.color.rgb}, ${fillAlpha * 0.28})`;
            ctx.fill();
            break;
          }
        }

        ctx.restore();
      }

      // --- 2. RENDER STILL WATER RIPPLE WAVES (Same canvas pass, skips if no ripples) ---
      const ripples = ripplesRef.current;
      if (ripples.length > 0) {
        const activeRipples: WaterRipple[] = [];

        for (let i = 0; i < ripples.length; i++) {
          const r = ripples[i];
          r.radius += r.speed;
          r.opacity *= 0.975;

          if (r.radius < r.maxRadius && r.opacity > 0.015) {
            activeRipples.push(r);

            for (let w = 0; w < r.waveCount; w++) {
              const waveRadius = r.radius - w * r.frequency;
              if (waveRadius > 0) {
                const waveAlpha = r.opacity * Math.max(0, 1 - w / r.waveCount);

                ctx.save();
                ctx.beginPath();
                ctx.arc(r.x, r.y, waveRadius, 0, Math.PI * 2);

                ctx.strokeStyle = `rgba(${r.colorRgb}, ${waveAlpha * (isLight ? 0.45 : 0.55)})`;
                ctx.lineWidth = Math.max(0.6, 1.4 - (waveRadius / r.maxRadius) * 0.8);
                ctx.stroke();

                if (w === 0) {
                  ctx.beginPath();
                  ctx.arc(r.x, r.y, Math.max(0.5, waveRadius - 0.75), 0, Math.PI * 2);
                  ctx.strokeStyle = isLight
                    ? `rgba(255, 255, 255, ${waveAlpha * 0.7})`
                    : `rgba(224, 242, 254, ${waveAlpha * 0.85})`;
                  ctx.lineWidth = 0.75;
                  ctx.stroke();
                }
                ctx.restore();
              }
            }
          }
        }
        ripplesRef.current = activeRipples;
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
      document.removeEventListener('visibilitychange', startIfVisible);
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [isLight, isNight, paused]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 block w-full h-full ambient-bg-particle ambient-canvas-decor"
      aria-hidden="true"
    />
  );
};
