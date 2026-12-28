import React, { useEffect, useRef } from 'react';

interface EmberTrailProps {
  motionEnabled: boolean;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

const MAX_POINTS = 28;
const MIN_POINT_DIST_SQ = 9; // 3px threshold prevents sub-pixel bunching on high-polling mice
const TRAIL_DECAY_PER_SEC = 3.4;
const DOT_FOLLOW_RATE = 22;
const DIRTY_PAD = 14;

function strokeSmoothSlice(
  ctx: CanvasRenderingContext2D,
  points: TrailPoint[],
  startIdx: number,
  lineWidth: number,
  strokeStyle: string
) {
  const count = points.length - startIdx;
  if (count < 2) return;

  ctx.beginPath();
  const first = points[startIdx];
  const second = points[startIdx + 1];

  if (count === 2) {
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(second.x, second.y);
  } else {
    ctx.moveTo(first.x, first.y);
    for (let i = startIdx + 1; i < points.length - 1; i++) {
      const curr = points[i];
      const next = points[i + 1];
      ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }

  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeStyle;
  ctx.stroke();
}

/** Smooth #F34213 quadratic cursor wake and dt-damped pointer dot with idle RAF sleep. */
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

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const points: TrailPoint[] = [];
    let pointerX = -100;
    let pointerY = -100;
    let dotX = -100;
    let dotY = -100;
    let hasMoved = false;
    let isVisible = false;
    let cursorMode: 'default' | 'interactive' | 'grab' = 'default';
    let appliedMode: 'default' | 'interactive' | 'grab' = 'default';
    let lastTarget: EventTarget | null = null;
    let rafId = 0;
    let lastTime = performance.now();

    let hasDirtyRect = false;
    let dirtyMinX = 0;
    let dirtyMinY = 0;
    let dirtyMaxX = 0;
    let dirtyMaxY = 0;

    const configureCanvas = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      hasDirtyRect = false;
    };

    configureCanvas();

    const updateModeFromTarget = (target: EventTarget | null) => {
      if (target === lastTarget) return;
      lastTarget = target;
      if (!(target instanceof Element)) {
        cursorMode = 'default';
      } else if (target.closest('[data-cursor="grab"]')) {
        cursorMode = 'grab';
      } else if (target.closest('a, button, [role="button"]')) {
        cursorMode = 'interactive';
      } else {
        cursorMode = 'default';
      }
      if (cursorMode !== appliedMode) {
        appliedMode = cursorMode;
        dot.dataset.mode = cursorMode;
      }
    };

    const pushSample = (x: number, y: number) => {
      const len = points.length;
      if (len > 0) {
        const last = points[len - 1];
        const dx = x - last.x;
        const dy = y - last.y;
        if (dx * dx + dy * dy < MIN_POINT_DIST_SQ) return;
      }
      points.push({ x, y, life: 1 });
      if (points.length > MAX_POINTS) points.shift();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      if (hasDirtyRect) {
        ctx.clearRect(dirtyMinX, dirtyMinY, dirtyMaxX - dirtyMinX, dirtyMaxY - dirtyMinY);
        hasDirtyRect = false;
      }

      const lifeDrop = dt * TRAIL_DECAY_PER_SEC;
      let aliveStart = 0;
      for (let i = 0; i < points.length; i++) {
        points[i].life -= lifeDrop;
        if (points[i].life <= 0) aliveStart = i + 1;
      }
      if (aliveStart > 0) points.splice(0, aliveStart);

      const n = points.length;
      if (n > 1) {
        let minX = points[0].x;
        let maxX = minX;
        let minY = points[0].y;
        let maxY = minY;
        for (let i = 1; i < n; i++) {
          const px = points[i].x;
          const py = points[i].y;
          if (px < minX) minX = px;
          else if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          else if (py > maxY) maxY = py;
        }

        const outerLife = points[Math.min(n - 1, Math.floor(n * 0.4))].life;
        const midLife = points[Math.min(n - 1, Math.floor(n * 0.65))].life;
        const coreLife = points[n - 1].life;

        strokeSmoothSlice(ctx, points, 0, 10, `rgba(243, 66, 19, ${(outerLife * 0.18).toFixed(3)})`);
        if (n >= 3) {
          strokeSmoothSlice(
            ctx,
            points,
            Math.min(n - 2, Math.floor(n * 0.35)),
            5.5,
            `rgba(243, 66, 19, ${(midLife * 0.34).toFixed(3)})`
          );
          strokeSmoothSlice(
            ctx,
            points,
            Math.min(n - 2, Math.floor(n * 0.6)),
            2.6,
            `rgba(243, 66, 19, ${(coreLife * 0.65).toFixed(3)})`
          );
        }

        dirtyMinX = Math.max(0, Math.floor(minX - DIRTY_PAD));
        dirtyMinY = Math.max(0, Math.floor(minY - DIRTY_PAD));
        dirtyMaxX = Math.min(width, Math.ceil(maxX + DIRTY_PAD));
        dirtyMaxY = Math.min(height, Math.ceil(maxY + DIRTY_PAD));
        hasDirtyRect = dirtyMaxX > dirtyMinX && dirtyMaxY > dirtyMinY;
      }

      let dotSettled = true;
      if (hasMoved) {
        const dx = pointerX - dotX;
        const dy = pointerY - dotY;
        if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) {
          if (dx !== 0 || dy !== 0) {
            dotX = pointerX;
            dotY = pointerY;
            dot.style.transform = `translate3d(${dotX.toFixed(2)}px, ${dotY.toFixed(2)}px, 0)`;
          }
        } else {
          const followAlpha = 1 - Math.exp(-DOT_FOLLOW_RATE * dt);
          dotX += dx * followAlpha;
          dotY += dy * followAlpha;
          dotSettled = false;
          dot.style.transform = `translate3d(${dotX.toFixed(2)}px, ${dotY.toFixed(2)}px, 0)`;
        }
      }

      if (points.length === 0 && !hasDirtyRect && dotSettled) {
        rafId = 0;
        return;
      }

      rafId = requestAnimationFrame(render);
    };

    const scheduleRender = () => {
      if (rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(render);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!hasMoved) {
        hasMoved = true;
        dotX = e.clientX;
        dotY = e.clientY;
        dot.style.transform = `translate3d(${dotX.toFixed(2)}px, ${dotY.toFixed(2)}px, 0)`;
      }
      if (!isVisible) {
        isVisible = true;
        dot.style.opacity = '1';
      }

      pointerX = e.clientX;
      pointerY = e.clientY;
      updateModeFromTarget(e.target);

      const coalesced = e.getCoalescedEvents?.();
      const samples = coalesced && coalesced.length > 0 ? coalesced : [e];
      for (let i = 0; i < samples.length; i++) {
        pushSample(samples[i].clientX, samples[i].clientY);
      }

      scheduleRender();
    };

    const onLeave = () => {
      if (isVisible) {
        isVisible = false;
        dot.style.opacity = '0';
      }
      lastTarget = null;
    };

    window.addEventListener('resize', configureCanvas);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', configureCanvas);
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
