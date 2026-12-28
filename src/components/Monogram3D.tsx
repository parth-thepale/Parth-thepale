import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface Monogram3DProps {
  motionEnabled: boolean;
}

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
    const width = container.clientWidth || 380;
    const height = container.clientHeight || 380;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.2);

    // Sculpted bold geometric "P" outline matching editorial monolith proportions
    const shape = new THREE.Shape();
    shape.moveTo(-0.82, -1.28);
    shape.lineTo(-0.28, -1.28);
    shape.lineTo(-0.28, -0.22);
    shape.lineTo(0.32, -0.22);
    shape.absarc(0.32, 0.52, 0.74, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(-0.82, 1.26);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-0.28, 0.24);
    hole.lineTo(0.28, 0.24);
    hole.absarc(0.28, 0.52, 0.28, -Math.PI / 2, Math.PI / 2, false);
    hole.lineTo(-0.28, 0.8);
    hole.closePath();
    shape.holes.push(hole);

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.68,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 5,
      curveSegments: 28,
    });
    extrudeGeo.center();

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#181E2B'),
      metalness: 0.86,
      roughness: 0.22,
    });

    const mesh = new THREE.Mesh(extrudeGeo, material);
    mesh.rotation.set(0.2, -0.44, 0.04);
    scene.add(mesh);

    // Over-expressive photo-sampled 4-point studio rim & bevel lighting
    const ambient = new THREE.AmbientLight('#27354D', 1.4);
    scene.add(ambient);

    const cyanRim = new THREE.DirectionalLight('#00CEFF', 5.2);
    cyanRim.position.set(-3.2, 2.0, 3.2);
    scene.add(cyanRim);

    const crimsonRim = new THREE.DirectionalLight('#FF2A4E', 4.6);
    crimsonRim.position.set(3.4, -1.6, 2.6);
    scene.add(crimsonRim);

    const sunlitTop = new THREE.PointLight('#FF9B42', 6.5, 14);
    sunlitTop.position.set(0.6, 2.8, 3.6);
    scene.add(sunlitTop);

    const frontSheen = new THREE.PointLight('#BCEFFF', 2.4, 10);
    frontSheen.position.set(-1.1, 0.4, 4.4);
    scene.add(frontSheen);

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
      const w = container.clientWidth || 380;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', onResize);
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    const startTime = performance.now();
    const animate = () => {
      const elapsed = (performance.now() - startTime) * 0.001;
      const autoY = motionEnabled ? -0.38 + Math.sin(elapsed * 0.7) * 0.28 : -0.4;
      const autoX = motionEnabled ? 0.16 + Math.cos(elapsed * 0.5) * 0.1 : 0.16;

      mesh.rotation.y += (autoY + pointerX * 0.48 - mesh.rotation.y) * 0.08;
      mesh.rotation.x += (autoX + pointerY * 0.32 - mesh.rotation.x) * 0.08;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      extrudeGeo.dispose();
      material.dispose();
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
