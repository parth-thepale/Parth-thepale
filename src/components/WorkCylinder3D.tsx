import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ProjectItem } from '../data/portfolio';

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
    // Concave cylinder wrap along horizontal x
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
    float shift = min(0.022, dist * 0.0085);

    // Optical cyan-red lens chromatic fringe on side panels
    vec2 uvR = clamp(vUv + vec2(shift, 0.0), 0.002, 0.998);
    vec2 uvG = clamp(vUv, 0.002, 0.998);
    vec2 uvB = clamp(vUv - vec2(shift, 0.0), 0.002, 0.998);

    float r = texture2D(uMap, uvR).r;
    float g = texture2D(uMap, uvG).g;
    float b = texture2D(uMap, uvB).b;
    vec3 color = vec3(r, g, b);

    // Subtle brightness curve so center panel dominates
    float focus = clamp(1.0 - dist * 0.22, 0.42, 1.0);
    color *= focus;

    gl_FragColor = vec4(color, 1.0);
  }
`;

function createCardTexture(project: ProjectItem): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 820;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const paintBase = (img?: HTMLImageElement) => {
    ctx.fillStyle = project.frameColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Soft studio radial sheen inside the frame
    const grad = ctx.createRadialGradient(
      canvas.width * 0.25,
      canvas.height * 0.2,
      40,
      canvas.width * 0.5,
      canvas.height * 0.5,
      canvas.width * 0.78
    );
    grad.addColorStop(0, 'rgba(255,255,255,0.14)');
    grad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (img) {
      const padX = 110;
      const padY = 86;
      const targetW = canvas.width - padX * 2;
      const targetH = canvas.height - padY * 2;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 42;
      ctx.shadowOffsetY = 20;

      // Rounded frame clip
      const r = 18;
      ctx.beginPath();
      ctx.moveTo(padX + r, padY);
      ctx.lineTo(padX + targetW - r, padY);
      ctx.quadraticCurveTo(padX + targetW, padY, padX + targetW, padY + r);
      ctx.lineTo(padX + targetW, padY + targetH - r);
      ctx.quadraticCurveTo(padX + targetW, padY + targetH, padX + targetW - r, padY + targetH);
      ctx.lineTo(padX + r, padY + targetH);
      ctx.quadraticCurveTo(padX, padY + targetH, padX, padY + targetH - r);
      ctx.lineTo(padX, padY + r);
      ctx.quadraticCurveTo(padX, padY, padX + r, padY);
      ctx.closePath();
      ctx.fillStyle = '#0B0D12';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(padX + r, padY);
      ctx.lineTo(padX + targetW - r, padY);
      ctx.quadraticCurveTo(padX + targetW, padY, padX + targetW, padY + r);
      ctx.lineTo(padX + targetW, padY + targetH - r);
      ctx.quadraticCurveTo(padX + targetW, padY + targetH, padX + targetW - r, padY + targetH);
      ctx.lineTo(padX + r, padY + targetH);
      ctx.quadraticCurveTo(padX, padY + targetH, padX, padY + targetH - r);
      ctx.lineTo(padX, padY + r);
      ctx.quadraticCurveTo(padX, padY, padX + r, padY);
      ctx.closePath();
      ctx.clip();

      // Cover scaling for clean full-frame fit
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
      ctx.fillStyle = 'rgba(244,241,234,0.85)';
      ctx.font = '700 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(project.title, canvas.width / 2, canvas.height / 2);
    }

    texture.needsUpdate = true;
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
    goTo(targetIndexRef.current + delta);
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
    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 460;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.6);

    const geometry = new THREE.PlaneGeometry(4.85, 3.05, 36, 12);
    const textures = projects.map((p) => createCardTexture(p));

    const meshes = projects.map((_, idx) => {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: textures[idx] },
          uBend: { value: 1.8 },
          uOffset: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: CARD_VERTEX_SHADER,
        fragmentShader: CARD_FRAGMENT_SHADER,
      });
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.userData = { index: idx };
      scene.add(mesh);
      return mesh;
    });

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    let virtualIdx = targetIndexRef.current;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartTarget = 0;
    let movedDist = 0;
    let rafId = 0;

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 460;
      const aspect = w / h;
      const fov = w < 640 ? 46 : 38;
      camera.aspect = aspect;
      camera.fov = fov;
      const halfRad = (fov * Math.PI) / 360;
      const minZForWidth = 5.4 / (2 * Math.tan(halfRad) * Math.max(0.65, aspect));
      camera.position.z = Math.max(w < 640 ? 8.2 : 7.0, minZForWidth);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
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
      const sensitivity = container.clientWidth < 640 ? 220 : 320;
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

      if (movedDist < 8) {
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
            // Compute shortest cyclic delta to clicked side card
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

    const resizeObs = new ResizeObserver(() => handleResize());
    resizeObs.observe(container);
    window.addEventListener('resize', handleResize);
    handleResize();
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);

    let lastTime = performance.now();
    const animate = () => {
      const now = performance.now();
      const dt = Math.min(0.16, Math.max(0.004, (now - lastTime) * 0.001));
      lastTime = now;
      const lerpAlpha = 1 - Math.exp(-12 * dt);
      virtualIdx += (targetIndexRef.current - virtualIdx) * lerpAlpha;
      if (Math.abs(targetIndexRef.current - virtualIdx) < 0.002) {
        virtualIdx = targetIndexRef.current;
      }
      const radius = 8.4;

      meshes.forEach((mesh, idx) => {
        let rel = idx - virtualIdx;
        // Wrap around cyclic cylinder cleanly
        rel = ((((rel + total / 2) % total) + total) % total) - total / 2;

        const theta = rel * 0.68;
        mesh.position.x = Math.sin(theta) * radius;
        mesh.position.z = (Math.cos(theta) - 1) * radius;
        mesh.rotation.y = -theta;

        const mat = mesh.material as THREE.ShaderMaterial;
        mat.uniforms.uOffset.value = rel;
        mat.uniforms.uTime.value = now * 0.001;
        mesh.visible = Math.abs(rel) < 2.6;
      });

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      geometry.dispose();
      textures.forEach((t) => t.dispose());
      meshes.forEach((m) => (m.material as THREE.ShaderMaterial).dispose());
      renderer.dispose();
    };
  }, [projects, total, motionEnabled, onSelectProject]);

  const currentProject = projects[activeIndex] ?? projects[0];

  return (
    <div className="work-stage-wrapper">
      <div className="work-active-meta">
        <h3 className="work-active-title">{currentProject.title}</h3>
        <p className="work-active-category">{currentProject.category}</p>
      </div>

      {webglSupported && motionEnabled ? (
        <div
          ref={stageRef}
          className="work-webgl-stage"
          aria-label="Interactive 3D curved project showcase. Drag sideways or use the controls below."
        />
      ) : (
        <div className="work-static-stage">
          <button
            type="button"
            className="work-static-card"
            style={{ backgroundColor: currentProject.frameColor }}
            onClick={() => onSelectProject(currentProject)}
          >
            <img
              src={currentProject.image}
              alt={`${currentProject.title} preview`}
              width={1200}
              height={760}
            />
          </button>
        </div>
      )}

      <div className="work-controls-bar">
        <button
          type="button"
          className="work-nav-btn"
          onClick={() => step(-1)}
          aria-label="Previous project"
        >
          PREV
        </button>

        <div className="work-counter-group">
          <span className="work-counter">
            {currentProject.index} / {String(total).padStart(2, '0')}
          </span>
          <div className="work-dots" role="tablist" aria-label="Select project slide">
            {projects.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`Show ${p.title}`}
                className={`work-dot-btn ${idx === activeIndex ? 'is-active' : ''}`}
                onClick={() => {
                  let delta = idx - activeIndexRef.current;
                  if (delta > total / 2) delta -= total;
                  if (delta < -total / 2) delta += total;
                  goTo(Math.round(targetIndexRef.current) + delta);
                }}
              >
                {p.index}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="work-nav-btn"
          onClick={() => step(1)}
          aria-label="Next project"
        >
          NEXT
        </button>
      </div>

      <div className="work-inspect-row">
        <button
          type="button"
          className="cta-flip-button"
          onClick={() => onSelectProject(currentProject)}
        >
          <span className="cta-face cta-face-front">
            INSPECT {currentProject.title} <span className="cta-dot" aria-hidden="true" />
          </span>
          <span className="cta-face cta-face-back" aria-hidden="true">
            OPEN CASE STUDY
          </span>
        </button>
      </div>
    </div>
  );
};
