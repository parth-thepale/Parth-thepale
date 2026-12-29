import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ProjectItem } from '../data/portfolio';
import { MixedTitle } from './MixedTitle';

interface WorkCylinder3DProps {
  projects: ProjectItem[];
  motionEnabled: boolean;
  onSelectProject: (project: ProjectItem) => void;
}

const CARD_TEX_W = 1600;
const CARD_TEX_H = 920;
const CARD_ASPECT = CARD_TEX_W / CARD_TEX_H;
// Inner preview window preserves exact 16:10 (1.60) ratio matching every project screenshot
const INNER_PAD_X = 240;
const INNER_PAD_Y = 110;
const INNER_W = CARD_TEX_W - INNER_PAD_X * 2;
const INNER_H = CARD_TEX_H - INNER_PAD_Y * 2;

const CARD_GAP_RATIO = 0.065;
const LENS_AXIS_OFFSET_Y = -0.04;

// Shared optical concave glass mapping used identically in Pass 2 GLSL and pointer hit-testing
function distortScreenUv(u: number, v: number, aspect: number): [number, number] {
  const px = u * 2 - 1;
  const py = v * 2 - 1;
  const qx = px;
  const qy = py - LENS_AXIS_OFFSET_Y;
  const x2 = qx * qx;
  const x4 = x2 * x2;
  const y2 = qy * qy;
  const wideFactor = Math.max(0.0, Math.min(1.0, (aspect - 0.6) / 0.9));
  const flareY = 1.0 + (0.22 * x2 + 0.56 * x4) * (0.3 + 0.78 * wideFactor);
  const flareX = 1.0 + (0.025 * x2 + 0.085 * y2 * x2) * (0.35 + 0.55 * wideFactor);
  return [(qx / flareX) * 0.5 + 0.5, (qy / flareY + LENS_AXIS_OFFSET_Y) * 0.5 + 0.5];
}

const LENS_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const LENS_FRAGMENT_SHADER = `
  uniform sampler2D uSceneTex;
  uniform float uAspect;
  uniform float uAxisOffsetY;
  varying vec2 vUv;

  vec2 distortUv(vec2 uv) {
    vec2 p = uv * 2.0 - 1.0;
    vec2 q = vec2(p.x, p.y - uAxisOffsetY);
    float x2 = q.x * q.x;
    float x4 = x2 * x2;
    float y2 = q.y * q.y;
    float wideFactor = clamp((uAspect - 0.6) / 0.9, 0.0, 1.0);
    // Keep the active card interior nearly flat; flare smoothly along outer lens shoulders
    float flareY = 1.0 + (0.22 * x2 + 0.56 * x4) * mix(0.30, 1.08, wideFactor);
    float flareX = 1.0 + (0.025 * x2 + 0.085 * y2 * x2) * mix(0.35, 0.90, wideFactor);
    return vec2(q.x / flareX, q.y / flareY + uAxisOffsetY) * 0.5 + 0.5;
  }

  vec3 sampleScene(vec2 uv) {
    vec2 dUv = distortUv(uv);
    float inside =
      step(0.0, dUv.x) * step(dUv.x, 1.0) *
      step(0.0, dUv.y) * step(dUv.y, 1.0);
    vec3 bg = vec3(0.043137, 0.043137, 0.043137);
    return mix(bg, texture2D(uSceneTex, clamp(dUv, 0.0, 1.0)).rgb, inside);
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    vec2 q = vec2(p.x, p.y - uAxisOffsetY);
    float wideFactor = clamp((uAspect - 0.6) / 0.9, 0.0, 1.0);
    float edgeX = abs(q.x);

    // Keep the single centered card razor sharp on narrow mobile; refract outer shoulders on desktop
    float fxStart = mix(0.84, 0.56, wideFactor);
    float blurStart = mix(0.86, 0.58, wideFactor);
    float chromaAmt = pow(smoothstep(fxStart, 1.0, edgeX), 1.7) * 0.013 * mix(0.28, 1.0, wideFactor);
    vec2 chromaDir = normalize(vec2(q.x, q.y * 0.22) + vec2(0.0001, 0.0));
    float blurAmt = pow(smoothstep(blurStart, 1.0, edgeX), 1.55) * 0.012 * mix(0.25, 1.0, wideFactor);

    vec3 color;
    if (blurAmt > 0.0003) {
      vec3 acc = vec3(0.0);
      float totalW = 0.0;
      for (int i = -3; i <= 3; i++) {
        float t = float(i) / 3.0;
        float w = exp(-2.2 * t * t);
        vec2 base = vUv + chromaDir * (t * blurAmt);
        float r = sampleScene(base + chromaDir * chromaAmt).r;
        float g = sampleScene(base).g;
        float b = sampleScene(base - chromaDir * chromaAmt).b;
        acc += vec3(r, g, b) * w;
        totalW += w;
      }
      color = acc / totalW;
    } else if (chromaAmt > 0.0002) {
      float r = sampleScene(vUv + chromaDir * chromaAmt).r;
      float g = sampleScene(vUv).g;
      float b = sampleScene(vUv - chromaDir * chromaAmt).b;
      color = vec3(r, g, b);
    } else {
      color = sampleScene(vUv);
    }

    vec3 bg = vec3(0.043137, 0.043137, 0.043137);
    // Soft lateral and top/bottom fades prevent hard seams where curved wings approach section bounds
    float sideVignette = smoothstep(0.80, 1.05, edgeX) * mix(0.24, 0.56, wideFactor);
    float vertFade = smoothstep(0.86, 1.0, abs(p.y)) * 0.88;
    color = mix(color, bg, max(sideVignette, vertFade));

    // Fine glass dome rim: tall oval perimeter on portrait mobile, whisper-subtle edge glint on desktop
    float mobileMask = 1.0 - smoothstep(0.72, 1.02, uAspect);
    float ovalDist = length(vec2(p.x * 0.98, p.y * 0.98));
    float ovalRim = exp(-pow((ovalDist - 0.985) / 0.018, 2.0)) * 0.068 * mobileMask;
    float ovalDarken = smoothstep(0.985, 1.08, ovalDist) * 0.42 * mobileMask;
    float desktopShoulderRim =
      exp(-pow((edgeX - 0.99) / 0.022, 2.0)) * (1.0 - mobileMask) * 0.026;

    color = mix(color, bg, ovalDarken);
    color += vec3(0.91, 0.88, 0.84) * (ovalRim + desktopShoulderRim);

    gl_FragColor = vec4(color, 1.0);
  }
`;

function createCardTexture(
  project: ProjectItem,
  maxAnisotropy: number,
  onReady?: () => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_TEX_W;
  canvas.height = CARD_TEX_H;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  // Keep sRGB bytes untouched through the offscreen render target and raw lens pass
  texture.colorSpace = THREE.NoColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));

  const paintBase = (img?: HTMLImageElement) => {
    const isDarkFrame = project.frameColor.toUpperCase() === '#0B0B0C';
    ctx.fillStyle = isDarkFrame ? '#202024' : project.frameColor;
    ctx.fillRect(0, 0, CARD_TEX_W, CARD_TEX_H);

    if (img) {
      // Lift dark plates with a subtle moody studio sheen + blurred bleed so outer curves read clearly against #0B0B0B
      if (isDarkFrame) {
        const slateGrad = ctx.createLinearGradient(0, 0, CARD_TEX_W, CARD_TEX_H);
        slateGrad.addColorStop(0, '#292A2F');
        slateGrad.addColorStop(0.5, '#1D1E22');
        slateGrad.addColorStop(1, '#262426');
        ctx.fillStyle = slateGrad;
        ctx.fillRect(0, 0, CARD_TEX_W, CARD_TEX_H);

        ctx.save();
        ctx.globalAlpha = 0.55;
        try {
          ctx.filter = 'blur(24px) brightness(0.95) saturate(1.1)';
        } catch {
          ctx.globalAlpha = 0.25;
        }
        const coverScale = Math.max(
          (CARD_TEX_W * 1.12) / Math.max(1, img.naturalWidth),
          (CARD_TEX_H * 1.12) / Math.max(1, img.naturalHeight)
        );
        const bw = img.naturalWidth * coverScale;
        const bh = img.naturalHeight * coverScale;
        ctx.drawImage(img, (CARD_TEX_W - bw) / 2, (CARD_TEX_H - bh) / 2, bw, bh);
        ctx.restore();
      }

      // Sharp-cornered editorial preview inset matching tomdekoning.work
      ctx.save();
      ctx.shadowColor = isDarkFrame ? 'rgba(0, 0, 0, 0.55)' : 'rgba(0, 0, 0, 0.16)';
      ctx.shadowBlur = isDarkFrame ? 32 : 20;
      ctx.shadowOffsetY = isDarkFrame ? 14 : 8;
      ctx.fillStyle = '#0B0B0B';
      ctx.fillRect(INNER_PAD_X, INNER_PAD_Y, INNER_W, INNER_H);
      ctx.restore();

      const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const boxAspect = INNER_W / INNER_H;
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (imgAspect > boxAspect) {
        sw = img.naturalHeight * boxAspect;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / boxAspect;
      }
      ctx.drawImage(img, sx, sy, sw, sh, INNER_PAD_X, INNER_PAD_Y, INNER_W, INNER_H);
    } else {
      ctx.fillStyle = isDarkFrame ? 'rgba(231, 225, 215, 0.85)' : 'rgba(11, 11, 11, 0.7)';
      ctx.font = '500 54px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(project.title, CARD_TEX_W / 2, CARD_TEX_H / 2);
    }

    texture.needsUpdate = true;
    onReady?.();
  };

  paintBase();
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => paintBase(img);
  img.src = project.image;

  return texture;
}

export const WorkCylinder3D: React.FC<WorkCylinder3DProps> = ({
  projects,
  motionEnabled,
  onSelectProject,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [webglSupported, setWebglSupported] = useState(true);
  const targetIndexRef = useRef(0);
  const activeIndexRef = useRef(0);
  const wakeRef = useRef<() => void>(() => {});
  const total = projects.length;

  const goTo = (nextIdx: number) => {
    targetIndexRef.current = nextIdx;
    const normalized = ((Math.round(nextIdx) % total) + total) % total;
    activeIndexRef.current = normalized;
    setActiveIndex(normalized);
    wakeRef.current();
  };

  const step = (delta: number) => {
    goTo(Math.round(targetIndexRef.current) + delta);
  };

  useEffect(() => {
    if (!motionEnabled) {
      return;
    }

    const container = stageRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglSupported(false);
      return;
    }

    setWebglSupported(true);
    const initialW = container.clientWidth || 1280;
    const initialH = container.clientHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(initialW, initialH, false);
    renderer.setClearColor(
      new THREE.Color().setRGB(11 / 255, 11 / 255, 11 / 255, THREE.LinearSRGBColorSpace),
      1
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Pass 1: flat horizontal card strip rendered cleanly to an offscreen target
    const scene = new THREE.Scene();
    const orthoCamera = new THREE.OrthographicCamera(
      -initialW / 2,
      initialW / 2,
      initialH / 2,
      -initialH / 2,
      -10,
      10
    );
    orthoCamera.position.z = 1;

    const sceneRT = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(initialW * dpr)),
      Math.max(1, Math.floor(initialH * dpr)),
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        depthBuffer: false,
        stencilBuffer: false,
      }
    );

    // Pass 2: full-screen concave optical glass lens with chromatic shoulder refraction
    const postScene = new THREE.Scene();
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const lensMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uSceneTex: { value: sceneRT.texture },
        uAspect: { value: initialW / Math.max(1, initialH) },
        uAxisOffsetY: { value: LENS_AXIS_OFFSET_Y },
      },
      vertexShader: LENS_VERTEX_SHADER,
      fragmentShader: LENS_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    });
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMesh = new THREE.Mesh(quadGeo, lensMaterial);
    postScene.add(quadMesh);

    const cardGeo = new THREE.PlaneGeometry(1, 1);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    let inViewport = true;
    let rafId = 0;
    let lastTime = performance.now();
    let virtualIdx = targetIndexRef.current;
    let viewportH = initialH;
    let cardW = 700;
    let cardH = cardW / CARD_ASPECT;
    let cardStep = cardW * (1 + CARD_GAP_RATIO);
    let sceneReady = false;

    const textures = projects.map((p) =>
      createCardTexture(p, maxAniso, () => {
        if (sceneReady) wakeLoop();
      })
    );

    const materials = textures.map(
      (tex) =>
        new THREE.MeshBasicMaterial({
          map: tex,
          toneMapped: false,
        })
    );

    const meshes = materials.map((mat, idx) => {
      const mesh = new THREE.Mesh(cardGeo, mat);
      mesh.userData = { index: idx };
      scene.add(mesh);
      return mesh;
    });
    sceneReady = true;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    let isDragging = false;
    let dragStartX = 0;
    let dragStartTarget = 0;
    let lastPointerX = 0;
    let lastPointerTime = 0;
    let velocityCardsPerSec = 0;
    let movedDist = 0;
    let wheelCooldown = 0;

    function layoutAndRender(now: number): boolean {
      const dt = Math.min(0.06, Math.max(0.004, (now - lastTime) * 0.001));
      lastTime = now;
      const damp = isDragging ? 18 : 9.2;
      const alpha = 1 - Math.exp(-damp * dt);
      virtualIdx += (targetIndexRef.current - virtualIdx) * alpha;
      const settled = !isDragging && Math.abs(targetIndexRef.current - virtualIdx) < 0.0008;
      if (settled) {
        virtualIdx = targetIndexRef.current;
      }

      const centerY = LENS_AXIS_OFFSET_Y * (viewportH * 0.5);
      for (let idx = 0; idx < total; idx++) {
        let rel = idx - virtualIdx;
        rel = ((((rel + total / 2) % total) + total) % total) - total / 2;
        const mesh = meshes[idx];
        mesh.scale.set(cardW, cardH, 1);
        mesh.position.set(rel * cardStep, centerY, 0);
        mesh.visible = Math.abs(rel) < 2.45;
      }

      renderer.setRenderTarget(sceneRT);
      renderer.clear();
      renderer.render(scene, orthoCamera);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);

      return settled;
    }

    const animate = (now: number) => {
      const settled = layoutAndRender(now);
      if (inViewport && !settled) {
        rafId = requestAnimationFrame(animate);
      } else {
        rafId = 0;
      }
    };

    const wakeLoop = () => {
      if (rafId || !inViewport) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    };

    const stopLoop = () => {
      if (!rafId) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
    };

    wakeRef.current = wakeLoop;

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 720;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      viewportH = h;

      // Keep flanking neighbors clearly visible next to the active plate across desktop, square, and mobile panes
      const widthCap = w < 640 ? w * 0.8 : w * 0.68;
      const heightCap = h * (w < 640 ? 0.46 : 0.5) * CARD_ASPECT;
      cardW = Math.max(220, Math.min(widthCap, heightCap));
      cardH = cardW / CARD_ASPECT;
      cardStep = cardW * (1 + (w < 640 ? 0.16 : CARD_GAP_RATIO));

      orthoCamera.left = -w / 2;
      orthoCamera.right = w / 2;
      orthoCamera.top = h / 2;
      orthoCamera.bottom = -h / 2;
      orthoCamera.updateProjectionMatrix();

      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h, false);
      sceneRT.setSize(Math.max(1, Math.floor(w * nextDpr)), Math.max(1, Math.floor(h * nextDpr)));
      lensMaterial.uniforms.uAspect.value = w / Math.max(1, h);

      layoutAndRender(performance.now());
    };

    const syncActiveFromTarget = (idx: number) => {
      const normalized = ((Math.round(idx) % total) + total) % total;
      if (normalized !== activeIndexRef.current) {
        activeIndexRef.current = normalized;
        setActiveIndex(normalized);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartTarget = targetIndexRef.current;
      lastPointerX = e.clientX;
      lastPointerTime = performance.now();
      velocityCardsPerSec = 0;
      movedDist = 0;
      container.setAttribute('data-cursor', 'grabbing');
      container.classList.add('is-grabbing');
      container.setPointerCapture(e.pointerId);
      wakeLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const now = performance.now();
      const dx = e.clientX - dragStartX;
      const dt = Math.max(0.004, (now - lastPointerTime) * 0.001);
      const stepDx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      lastPointerTime = now;

      movedDist = Math.max(movedDist, Math.abs(dx));
      const instantVel = -(stepDx / Math.max(120, cardStep)) / dt;
      velocityCardsPerSec = velocityCardsPerSec * 0.55 + instantVel * 0.45;

      targetIndexRef.current = dragStartTarget - dx / Math.max(120, cardStep);
      syncActiveFromTarget(targetIndexRef.current);
      wakeLoop();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      container.setAttribute('data-cursor', 'grab');
      container.classList.remove('is-grabbing');
      try {
        container.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }

      if (movedDist < 12) {
        const rect = container.getBoundingClientRect();
        const u = (e.clientX - rect.left) / Math.max(1, rect.width);
        const v = 1 - (e.clientY - rect.top) / Math.max(1, rect.height);
        const [srcU, srcV] = distortScreenUv(u, v, rect.width / Math.max(1, rect.height));
        pointerNdc.x = srcU * 2 - 1;
        pointerNdc.y = srcV * 2 - 1;
        raycaster.setFromCamera(pointerNdc, orthoCamera);
        const hits = raycaster.intersectObjects(meshes);
        if (hits.length > 0) {
          const hitIndex = hits[0].object.userData.index as number;
          if (hitIndex === activeIndexRef.current) {
            onSelectProject(projects[hitIndex]);
          } else {
            let delta = hitIndex - activeIndexRef.current;
            if (delta > total / 2) delta -= total;
            if (delta < -total / 2) delta += total;
            goTo(Math.round(targetIndexRef.current) + delta);
          }
        }
        return;
      }

      // Momentum glide snapped to nearest card
      const momentum = Math.max(-1.6, Math.min(1.6, velocityCardsPerSec * 0.16));
      let snapped = Math.round(targetIndexRef.current + momentum);
      const base = Math.round(dragStartTarget);
      const dragCards = targetIndexRef.current - dragStartTarget;
      if (snapped === base && Math.abs(dragCards) > 0.18) {
        snapped = base + Math.sign(dragCards);
      }
      goTo(snapped);
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 12) {
        e.preventDefault();
        const now = performance.now();
        if (now - wheelCooldown > 280) {
          wheelCooldown = now;
          step(e.deltaX > 0 ? 1 : -1);
        }
      }
    };

    const resizeObs = new ResizeObserver(() => handleResize());
    resizeObs.observe(container);
    const viewObs = new IntersectionObserver(
      ([entry]) => {
        inViewport = entry.isIntersecting;
        if (inViewport) wakeLoop();
        else stopLoop();
      },
      { rootMargin: '240px 0px' }
    );
    viewObs.observe(container);

    window.addEventListener('resize', handleResize);
    handleResize();
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerUp);
    container.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      stopLoop();
      wakeRef.current = () => {};
      viewObs.disconnect();
      resizeObs.disconnect();
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('wheel', onWheel);
      cardGeo.dispose();
      quadGeo.dispose();
      sceneRT.dispose();
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      lensMaterial.dispose();
      renderer.dispose();
    };
  }, [projects, total, motionEnabled, onSelectProject]);

  const currentProject = projects[activeIndex] ?? projects[0];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectProject(currentProject);
    }
  };

  return (
    <div className="glass-carousel">
      <div className="glass-carousel__caption" key={currentProject.id}>
        <h3 className="glass-carousel__title">
          <MixedTitle text={currentProject.title} accentLetters={['O']} />
        </h3>
        <p className="glass-carousel__category">{currentProject.category}</p>
      </div>

      {webglSupported && motionEnabled ? (
        <div
          ref={stageRef}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Interactive curved glass project showcase. Drag sideways, click side cards or use left and right arrow keys to browse, and press Enter or click the centered project to view details."
          data-cursor="grab"
          className="glass-carousel__canvas"
          onKeyDown={handleKeyDown}
        />
      ) : (
        <div className="work-static-stage">
          <div
            role="button"
            tabIndex={0}
            className="work-static-card"
            style={{ backgroundColor: currentProject.frameColor }}
            onClick={() => onSelectProject(currentProject)}
            onKeyDown={handleKeyDown}
            aria-label={`Inspect ${currentProject.title}. Use left and right arrow keys to switch projects.`}
          >
            <img
              src={currentProject.image}
              alt={`${currentProject.title} preview`}
              width={1200}
              height={760}
            />
          </div>
        </div>
      )}

      <div className="glass-carousel__counter" aria-live="polite">
        <span key={currentProject.index} className="glass-carousel__counter-val">
          {currentProject.index}/{String(total).padStart(2, '0')}
        </span>
      </div>

      {/* Semantic crawlable project catalog for search engines and screen readers */}
      <ul className="sr-only" aria-label="Selected live projects">
        {projects.map((project) => (
          <li key={project.id}>
            <h4>{project.title}</h4>
            <p>
              {project.category} ({project.year}) — {project.summary}
            </p>
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer">
                {project.title} live application
              </a>
            )}
            <a href={project.repoUrl} target="_blank" rel="noreferrer">
              {project.title} GitHub repository
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};
