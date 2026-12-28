import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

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

  // Crisp studio softboxes + warm orange rim strips so obsidian bevels gleam at rest
  const warmGlow = ctx.createLinearGradient(0, 120, 180, 256);
  warmGlow.addColorStop(0, '#F34213');
  warmGlow.addColorStop(0.6, '#FF8C42');
  warmGlow.addColorStop(1, '#08080a');
  ctx.fillStyle = warmGlow;
  ctx.fillRect(0, 110, 190, 146);

  ctx.fillStyle = '#E7E1D7';
  ctx.fillRect(320, 18, 140, 26);
  ctx.fillRect(60, 24, 18, 150);

  ctx.fillStyle = '#A7E8C3';
  ctx.fillRect(240, 20, 24, 90);

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Glossy obsidian 3D "P" monolith catching studio bevel highlights and #F34213 orange rims. */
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
    const width = container.clientWidth || 460;
    const height = container.clientHeight || 460;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.45;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioReflectionTexture();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromEquirectangular(envTex);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.4);

    const shape = new THREE.Shape();
    shape.moveTo(-0.84, -1.32);
    shape.lineTo(-0.24, -1.32);
    shape.lineTo(-0.24, -0.22);
    shape.lineTo(0.36, -0.22);
    shape.absarc(0.36, 0.54, 0.76, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(-0.84, 1.3);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-0.24, 0.28);
    hole.lineTo(0.3, 0.28);
    hole.absarc(0.3, 0.54, 0.26, -Math.PI / 2, Math.PI / 2, false);
    hole.lineTo(-0.24, 0.8);
    hole.closePath();
    shape.holes.push(hole);

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.78,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.04,
      bevelSegments: 5,
      curveSegments: 32,
    });
    extrudeGeo.center();

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#131317'),
      metalness: 0.92,
      roughness: 0.18,
      envMapIntensity: 2.3,
    });

    const mesh = new THREE.Mesh(extrudeGeo, material);
    mesh.rotation.set(0.24, -0.52, 0.04);
    scene.add(mesh);

    const ambient = new THREE.AmbientLight('#262321', 1.4);
    scene.add(ambient);

    const orangeBlaze = new THREE.DirectionalLight('#F34213', 9.0);
    orangeBlaze.position.set(-3.8, -1.8, 2.4);
    scene.add(orangeBlaze);

    const amberEdge = new THREE.PointLight('#FF7B3D', 6.4, 16);
    amberEdge.position.set(-2.2, 1.6, 3.2);
    scene.add(amberEdge);

    const studioTop = new THREE.DirectionalLight('#E7E1D7', 4.6);
    studioTop.position.set(2.8, 3.2, 3.6);
    scene.add(studioTop);

    const subtleBevel = new THREE.PointLight('#A7E8C3', 2.4, 12);
    subtleBevel.position.set(1.4, 2.4, 2.8);
    scene.add(subtleBevel);

    let pointerX = 0;
    let pointerY = 0;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 460;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const startTime = performance.now();
    const animate = () => {
      const elapsed = (performance.now() - startTime) * 0.001;
      const autoY = motionEnabled ? -0.5 + Math.sin(elapsed * 0.55) * 0.22 : -0.5;
      const autoX = motionEnabled ? 0.22 + Math.cos(elapsed * 0.42) * 0.08 : 0.22;
      const floatY = motionEnabled ? Math.sin(elapsed * 0.9) * 0.06 : 0;

      mesh.rotation.y += (autoY + pointerX * 0.35 - mesh.rotation.y) * 0.065;
      mesh.rotation.x += (autoX + pointerY * 0.22 - mesh.rotation.x) * 0.065;
      mesh.position.y += (floatY - mesh.position.y) * 0.065;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      extrudeGeo.dispose();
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
        <span>P</span>
      </div>
    );
  }

  return <div ref={mountRef} className="monogram-3d-canvas" aria-hidden="true" />;
};
