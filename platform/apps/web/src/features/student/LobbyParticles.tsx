import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { isCalm } from '@algorithmics/course-sdk';

export interface ParticleHandle {
  burst: (originX?: number, originY?: number) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  shape: 'star' | 'circle' | 'diamond';
  alpha: number;
  decay: number;
  gravity: number;
  rotation: number;
  rotSpeed: number;
}

const PALETTE = ['#FFD700', '#F59E0B', '#8B5CF6', '#06B6D4', '#EC4899', '#FFF7ED', '#10B981'];

export const LobbyParticles = forwardRef<ParticleHandle, { className?: string }>(function LobbyParticles({ className = '' }, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animFrameRef = useRef<number | null>(null);

  const drawStar = (ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number) => {
    let rot = (Math.PI / 2) * 3;
    let x = cx;
    let y = cy;
    const step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fill();
  };

  const tick = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const active: Particle[] = [];

    for (const p of particlesRef.current) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.97;
      p.rotation += p.rotSpeed;
      p.alpha -= p.decay;

      if (p.alpha > 0) {
        active.push(p);
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.7, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.7, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          drawStar(ctx, 0, 0, 4, p.size, p.size * 0.4);
        }
        ctx.restore();
      }
    }

    particlesRef.current = active;
    if (active.length > 0) {
      animFrameRef.current = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      animFrameRef.current = null;
    }
  };

  const burst = (originX?: number, originY?: number) => {
    if (isCalm()) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * (window.devicePixelRatio || 1);
    canvas.height = rect.height * (window.devicePixelRatio || 1);
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);

    const startX = originX !== undefined ? originX - rect.left : rect.width - 80;
    const startY = originY !== undefined ? originY - rect.top : rect.height - 80;

    const count = 38;
    const newParticles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * Math.PI * 1.8) - Math.PI * 0.9;
      const speed = Math.random() * 7 + 3;
      const shapes: Array<'star' | 'circle' | 'diamond'> = ['star', 'circle', 'diamond'];
      newParticles.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        size: Math.random() * 8 + 4,
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)] || '#FFD700',
        shape: shapes[Math.floor(Math.random() * shapes.length)] || 'star',
        alpha: 1,
        decay: Math.random() * 0.02 + 0.015,
        gravity: 0.18,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.25,
      });
    }

    particlesRef.current = [...particlesRef.current, ...newParticles];
    if (!animFrameRef.current) {
      animFrameRef.current = requestAnimationFrame(tick);
    }
  };

  useImperativeHandle(ref, () => ({ burst }));

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`lobby-particle-canvas ${className}`}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 50,
      }}
    />
  );
});
