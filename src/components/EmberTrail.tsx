import React, { useEffect, useRef } from 'react';

interface EmberTrailProps {
  motionEnabled: boolean;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

/** Smooth blurred #F34213 cursor wake and spring-damped pointer dot matching tomdekoning.work. */
export const EmberTrail: React.FC<EmberTrailProps> = ({ motionEnabled }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!motionEnabled) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const canvas = canvasRef.current;
    const dot = dotRef.current;
    if (!canvas || !dot) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const points: TrailPoint[] = [];
    let pointerX = -100;
    let pointerY = -100;
    let dotX = -100;
    let dotY = -100;
    let hasMoved = false;
    let cursorMode: 'default' | 'interactive' | 'grab' = 'default';
    let rafId = 0;

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const updateModeFromTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        cursorMode = 'default';
        return;
      }
      if (target.closest('[data-cursor="grab"]')) {
        cursorMode = 'grab';
      } else if (target.closest('a, button, [role="button"]')) {
        cursorMode = 'interactive';
      } else {
        cursorMode = 'default';
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!hasMoved) {
        hasMoved = true;
        dotX = e.clientX;
        dotY = e.clientY;
        dot.style.opacity = '1';
      }
      pointerX = e.clientX;
      pointerY = e.clientY;
      updateModeFromTarget(e.target);
      points.push({ x: e.clientX, y: e.clientY, life: 1 });
      if (points.length > 24) points.shift();
    };

    const onLeave = () => {
      dot.style.opacity = '0';
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = points.length - 1; i >= 0; i--) {
        points[i].life -= 0.055;
        if (points[i].life <= 0) {
          points.splice(i, 1);
        }
      }

      if (points.length > 1) {
        for (let i = 1; i < points.length; i++) {
          const prev = points[i - 1];
          const curr = points[i];
          const t = i / points.length;
          const alpha = Math.max(0, curr.life * 0.65);

          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.lineCap = 'round';
          ctx.lineWidth = 1.5 + t * 5.2;
          ctx.strokeStyle = `rgba(243, 66, 19, ${alpha})`;
          ctx.shadowBlur = 12;
          ctx.shadowColor = 'rgba(243, 66, 19, 0.75)';
          ctx.stroke();
        }
      }

      if (hasMoved) {
        dotX += (pointerX - dotX) * 0.28;
        dotY += (pointerY - dotY) * 0.28;
        dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%)`;
        dot.dataset.mode = cursorMode;
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [motionEnabled]);

  if (!motionEnabled) return null;

  return (
    <div className="cursor-wrap" aria-hidden="true">
      <canvas ref={canvasRef} className="cursor-canvas" />
      <div ref={dotRef} className="cursor-dot" data-mode="default" />
    </div>
  );
};
