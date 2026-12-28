import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ProjectItem } from '../data/portfolio';
import { MixedTitle } from './MixedTitle';

interface WorkCylinder3DProps {
  projects: ProjectItem[];
  motionEnabled: boolean;
  onSelectProject: (project: ProjectItem) => void;
}

const CARD_VERTEX_SHADER = `
  varying vec2 vUv;
  uniform float uBend;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float angle = pos.x * 0.24;
    pos.z += (1.0 - cos(angle)) * uBend;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const CARD_FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform float uOffset;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    float dist = abs(uOffset);
    float shift = min(0.032, dist * 0.013);

    // Chromatic glass refraction on neighboring curved panels
    vec2 uvR = clamp(vUv + vec2(shift, 0.0), 0.002, 0.998);
    vec2 uvG = clamp(vUv, 0.002, 0.998);
    vec2 uvB = clamp(vUv - vec2(shift, 0.0), 0.002, 0.998);

    float r = texture2D(uMap, uvR).r;
    float g = texture2D(uMap, uvG).g;
    float b = texture2D(uMap, uvB).b;
    vec3 color = vec3(r, g, b);

    // Subtle liquid glass bevel highlight, diagonal sweep & restrained bottom-right orange corner fade
    float edgeX = smoothstep(0.0, 0.02, vUv.x) * smoothstep(1.0, 0.98, vUv.x);
    float edgeY = smoothstep(0.0, 0.028, vUv.y) * smoothstep(1.0, 0.972, vUv.y);
    float edgeMask = edgeX * edgeY;
    float rimMask = 1.0 - edgeMask;

    vec2 topLeftDist = vec2(vUv.x, 1.0 - vUv.y);
    float topLeftSheen = exp(-dot(topLeftDist, topLeftDist) * 6.5);
    vec2 botRightDist = vec2(1.0 - vUv.x, vUv.y);
    float orangeCorner = exp(-dot(botRightDist, botRightDist) * 5.2);

    float glassRim = rimMask * (0.14 + topLeftSheen * 0.14);
    float sweep = smoothstep(0.22, 0.86, sin(vUv.x * 2.9 + vUv.y * 1.5 + uTime * 0.35) * 0.5 + 0.5) * 0.045;
    vec3 emberTint = vec3(0.953, 0.259, 0.075);

    float focus = clamp(1.0 - dist * 0.22, 0.44, 1.0);
    color = color * focus
      + vec3(glassRim + sweep * focus)
      + emberTint * (orangeCorner * 0.075 * focus + rimMask * orangeCorner * 0.34);

    vec2 corner = abs(vUv - 0.5) * 2.0;
    float d = length(max(corner - vec2(0.96, 0.94), 0.0));
    float cornerAlpha = 1.0 - smoothstep(0.028, 0.05, d);
    // Smoothly dissolve panels wrapping behind the 4-item cyclic arc
    float arcFade = 1.0 - smoothstep(1.55, 1.95, dist);

    gl_FragColor = vec4(color, cornerAlpha * arcFade);
  }
`;

function createCardTexture(project: ProjectItem, onReady?: () => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1440;
  canvas.height = 900;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const paintBase = (img?: HTMLImageElement) => {
    ctx.fillStyle = project.frameColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Bright studio radial glow behind the inset mockup so panels pop against #0B0B0B
    const grad = ctx.createRadialGradient(
      canvas.width * 0.32,
      canvas.height * 0.22,
      40,
      canvas.width * 0.5,
      canvas.height * 0.55,
      canvas.width * 0.82
    );
    grad.addColorStop(0, 'rgba(231, 225, 215, 0.34)');
    grad.addColorStop(0.5, 'rgba(243, 66, 19, 0.14)');
    grad.addColorStop(1, 'rgba(11, 11, 11, 0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (img) {
      const padX = 136;
      const padY = 112;
      const targetW = canvas.width - padX * 2;
      const targetH = canvas.height - padY * 2;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
      ctx.shadowBlur = 50;
      ctx.shadowOffsetY = 24;

      const r = 14;
      ctx.beginPath();
      ctx.roundRect(padX, padY, targetW, targetH, r);
      ctx.fillStyle = '#0B0B0B';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(padX, padY, targetW, targetH, r);
      ctx.clip();

      const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const boxAspect = targetW / targetH;
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (imgAspect > boxAspect) {
        sw = img.naturalHeight * boxAspect;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / boxAspect;
        sy = 0;
      }
      ctx.drawImage(img, sx, sy, sw, sh, padX, padY, targetW, targetH);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(231, 225, 215, 0.9)';
      ctx.font = '500 52px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(project.title, canvas.width / 2, canvas.height / 2);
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
  const total = projects.length;

  const goTo = (nextIdx: number) => {
    targetIndexRef.current = nextIdx;
    const normalized = ((Math.round(nextIdx) % total) + total) % total;
    activeIndexRef.current = normalized;
    setActiveIndex(normalized);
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
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglSupported(false);
      return;
    }

    setWebglSupported(true);
    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 720;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.8);

    let inViewport = true;
    let rafId = 0;
    let lastTime = performance.now();
    let virtualIdx = targetIndexRef.current;
    let sceneReady = false;

    const geometry = new THREE.PlaneGeometry(6.1, 3.8, 44, 18);
    const textures = projects.map((p) =>
      createCardTexture(p, () => {
        if (sceneReady && !rafId) renderFrame(performance.now());
      })
    );

    const meshes = projects.map((_, idx) => {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: textures[idx] },
          uBend: { value: 2.35 },
          uOffset: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: CARD_VERTEX_SHADER,
        fragmentShader: CARD_FRAGMENT_SHADER,
        transparent: true,
      });
      const mesh = new THREE.Mesh(geometry, mat);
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
    let movedDist = 0;
    let wheelCooldown = 0;

    function renderFrame(now: number) {
      const dt = Math.min(0.16, Math.max(0.004, (now - lastTime) * 0.001));
      lastTime = now;
      const lerpAlpha = 1 - Math.exp(-9.0 * dt);
      virtualIdx += (targetIndexRef.current - virtualIdx) * lerpAlpha;
      if (Math.abs(targetIndexRef.current - virtualIdx) < 0.0015) {
        virtualIdx = targetIndexRef.current;
      }
      const radius = 8.4;

      meshes.forEach((mesh, idx) => {
        let rel = idx - virtualIdx;
        rel = ((((rel + total / 2) % total) + total) % total) - total / 2;

        const theta = rel * 0.78;
        mesh.position.x = Math.sin(theta) * radius;
        mesh.position.z = (Math.cos(theta) - 1) * radius;
        mesh.position.y = Math.sin(now * 0.0011 + idx * 0.7) * 0.02;
        mesh.rotation.y = -theta;

        const mat = mesh.material as THREE.ShaderMaterial;
        mat.uniforms.uOffset.value = rel;
        mat.uniforms.uTime.value = now * 0.001;
        mesh.visible = Math.abs(rel) < 1.96;
      });

      renderer.render(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 720;
      const aspect = w / Math.max(1, h);
      const fov = w < 640 ? 48 : 40;
      camera.aspect = aspect;
      camera.fov = fov;
      const halfRad = (fov * Math.PI) / 360;
      const tanHalf = Math.tan(halfRad);
      // Fit both width and height cleanly across ultrawide, laptop, tablet, and mobile viewports
      const minZForWidth = 6.2 / (2 * tanHalf * Math.max(0.62, aspect));
      const minZForHeight = 4.55 / (2 * tanHalf);
      camera.position.z = Math.max(w < 640 ? 6.8 : 5.55, minZForWidth, minZForHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (!rafId) renderFrame(performance.now());
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartTarget = targetIndexRef.current;
      movedDist = 0;
      container.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      movedDist = Math.max(movedDist, Math.abs(dx));
      const sensitivity = container.clientWidth < 640 ? 200 : 300;
      targetIndexRef.current = dragStartTarget - dx / sensitivity;
      const normalized = ((Math.round(targetIndexRef.current) % total) + total) % total;
      if (normalized !== activeIndexRef.current) {
        activeIndexRef.current = normalized;
        setActiveIndex(normalized);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        container.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }

      if (movedDist < 12) {
        const rect = container.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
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
      } else {
        targetIndexRef.current = Math.round(targetIndexRef.current);
      }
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

    const animate = (now: number) => {
      renderFrame(now);
      if (inViewport) {
        rafId = requestAnimationFrame(animate);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (rafId || !inViewport) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    };

    const stopLoop = () => {
      if (!rafId) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const resizeObs = new ResizeObserver(() => handleResize());
    resizeObs.observe(container);
    const viewObs = new IntersectionObserver(
      ([entry]) => {
        inViewport = entry.isIntersecting;
        if (inViewport) startLoop();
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

    renderFrame(performance.now());
    startLoop();

    return () => {
      stopLoop();
      viewObs.disconnect();
      resizeObs.disconnect();
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('wheel', onWheel);
      geometry.dispose();
      textures.forEach((t) => t.dispose());
      meshes.forEach((m) => (m.material as THREE.ShaderMaterial).dispose());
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
          aria-label="Interactive 3D curved project showcase. Drag sideways, use left or right arrow keys to browse, and press Enter or click the centered project to view details."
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
