import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import {
  SIGNATURE_HEIGHT,
  SIGNATURE_PATH_D,
  SIGNATURE_VIEWBOX,
  SIGNATURE_WIDTH,
} from '../data/signatureMark';

interface Monogram3DProps {
  motionEnabled: boolean;
}

function createStudioReflectionTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#08080a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Studio softboxes + warm orange rim strips so calligraphic curves & bevels gleam at rest
  const warmGlow = ctx.createLinearGradient(0, 120, 180, 256);
  warmGlow.addColorStop(0, '#F34213');
  warmGlow.addColorStop(0.6, '#FF8C42');
  warmGlow.addColorStop(1, '#08080a');
  ctx.fillStyle = warmGlow;
  ctx.fillRect(0, 110, 190, 146);

  ctx.fillStyle = '#E7E1D7';
  ctx.fillRect(310, 16, 150, 28);
  ctx.fillRect(56, 20, 22, 160);

  ctx.fillStyle = '#A7E8C3';
  ctx.fillRect(240, 20, 26, 95);

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Glossy obsidian 3D sculpted signature catching studio bevel highlights and #F34213 orange rims. */
export const Monogram3D: React.FC<Monogram3DProps> = ({ motionEnabled }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFallback(true);
      return;
    }

    setFallback(false);
    const width = container.clientWidth || 680;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.5;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioReflectionTexture();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromEquirectangular(envTex);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    const getCameraZ = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      return aspect < 1.25 ? 6.2 : aspect < 1.55 ? 5.6 : 5.1;
    };
    camera.position.set(0, 0, getCameraZ(width, height));

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#141418'),
      metalness: 0.92,
      roughness: 0.18,
      envMapIntensity: 2.5,
    });

    const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${SIGNATURE_VIEWBOX}"><path fill-rule="evenodd" d="${SIGNATURE_PATH_D}" fill="#000000"/></svg>`;
    const svgData = new SVGLoader().parse(svgMarkup);

    const signatureGroup = new THREE.Group();
    const geometries: THREE.BufferGeometry[] = [];
    const offsetX = -SIGNATURE_WIDTH * 0.5;
    const offsetY = -SIGNATURE_HEIGHT * 0.5;
    const extrudeDepth = 76;

    svgData.paths.forEach((path) => {
      const shapes = SVGLoader.createShapes(path);
      shapes.forEach((shape) => {
        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: extrudeDepth,
          bevelEnabled: true,
          bevelThickness: 7,
          bevelSize: 1.3,
          bevelSegments: 3,
          curveSegments: 24,
        });
        geo.translate(offsetX, offsetY, -extrudeDepth * 0.5);
        geometries.push(geo);
        signatureGroup.add(new THREE.Mesh(geo, material));
      });
    });

    const targetScale = 3.4 / SIGNATURE_WIDTH;
    // Flip Y so SVG coordinates map right-side up in Three.js space
    signatureGroup.scale.set(targetScale, -targetScale, targetScale);

    const pivot = new THREE.Group();
    pivot.add(signatureGroup);
    pivot.rotation.set(0.14, -0.26, 0.02);
    scene.add(pivot);

    const ambient = new THREE.AmbientLight('#262321', 1.45);
    scene.add(ambient);

    const orangeBlaze = new THREE.DirectionalLight('#F34213', 9.2);
    orangeBlaze.position.set(-3.8, -1.8, 2.4);
    scene.add(orangeBlaze);

    const amberEdge = new THREE.PointLight('#FF7B3D', 6.6, 16);
    amberEdge.position.set(-2.2, 1.6, 3.2);
    scene.add(amberEdge);

    const studioTop = new THREE.DirectionalLight('#E7E1D7', 4.8);
    studioTop.position.set(2.8, 3.2, 3.6);
    scene.add(studioTop);

    const subtleBevel = new THREE.PointLight('#A7E8C3', 2.4, 12);
    subtleBevel.position.set(1.4, 2.4, 2.8);
    scene.add(subtleBevel);

    let pointerX = 0;
    let pointerY = 0;
    let rafId = 0;
    let inViewport = true;
    const startTime = performance.now();
    let lastTime = startTime;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.1, Math.max(0.004, (now - lastTime) * 0.001));
      lastTime = now;
      const elapsed = (now - startTime) * 0.001;
      const lerpAlpha = 1 - Math.exp(-4.0 * dt);

      const autoY = motionEnabled ? -0.26 + Math.sin(elapsed * 0.55) * 0.14 : -0.26;
      const autoX = motionEnabled ? 0.14 + Math.cos(elapsed * 0.42) * 0.06 : 0.14;
      const floatY = motionEnabled ? Math.sin(elapsed * 0.9) * 0.05 : 0;

      pivot.rotation.y += (autoY + pointerX * 0.22 - pivot.rotation.y) * lerpAlpha;
      pivot.rotation.x += (autoX + pointerY * 0.16 - pivot.rotation.x) * lerpAlpha;
      pivot.position.y += (floatY - pivot.position.y) * lerpAlpha;

      renderer.render(scene, camera);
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

    const onPointerMove = (e: PointerEvent) => {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      pointerX = Math.max(-1, Math.min(1, (e.clientX / vw - 0.5) * 2));
      pointerY = Math.max(-1, Math.min(1, (e.clientY / vh - 0.5) * 2));
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 680;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.position.z = getCameraZ(w, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (!rafId) renderFrame(performance.now());
    };

    const viewObs = new IntersectionObserver(
      ([entry]) => {
        inViewport = entry.isIntersecting;
        if (inViewport) startLoop();
        else stopLoop();
      },
      { rootMargin: '240px 0px' }
    );
    viewObs.observe(container);

    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    renderFrame(performance.now());
    startLoop();

    return () => {
      stopLoop();
      viewObs.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      geometries.forEach((g) => g.dispose());
      material.dispose();
      envTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [motionEnabled]);

  if (fallback) {
    return (
      <div className="monogram-fallback" aria-hidden="true">
        <svg viewBox={SIGNATURE_VIEWBOX} className="monogram-fallback-svg">
          <path fillRule="evenodd" d={SIGNATURE_PATH_D} fill="currentColor" />
        </svg>
      </div>
    );
  }

  return <div ref={mountRef} className="monogram-3d-canvas" aria-hidden="true" />;
};
