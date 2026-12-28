import { useEffect, useRef } from 'react';

interface EmberTrailProps {
  motionEnabled: boolean;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

export const EmberTrail: React.FC<EmberTrailProps> = ({ motionEnabled }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!motionEnabled) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const points: TrailPoint[] = [];
    let rafId = 0;

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      points.push({ x: e.clientX, y: e.clientY, life: 1 });
      if (points.length > 26) points.shift();
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onMove, { passive: true });

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = points.length - 1; i >= 0; i--) {
        points[i].life -= 0.045;
        if (points[i].life <= 0) {
          points.splice(i, 1);
        }
      }

      if (points.length > 1) {
        for (let i = 1; i < points.length; i++) {
          const prev = points[i - 1];
          const curr = points[i];
          const t = i / points.length;
          const alpha = Math.max(0, curr.life * 0.72);

          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.lineCap = 'round';
          ctx.lineWidth = 2 + t * 5.5;
          ctx.shadowBlur = 16;
          if (t > 0.45) {
            ctx.strokeStyle = `rgba(0, 206, 255, ${alpha})`;
            ctx.shadowColor = 'rgba(0, 206, 255, 0.85)';
          } else {
            ctx.strokeStyle = `rgba(255, 42, 78, ${alpha * 0.9})`;
            ctx.shadowColor = 'rgba(255, 42, 78, 0.8)';
          }
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
    };
  }, [motionEnabled]);

  if (!motionEnabled) return null;

  return <canvas ref={canvasRef} className="ember-trail-canvas" aria-hidden="true" />;
};
