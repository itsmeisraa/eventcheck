import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import './Lanyard.css';

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const roundedRectShape = (w, h, r) => {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw * 0.45, hh * 0.45);
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
};

const createWovenStrapTexture = (hex) => {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = hex || '#1F2A7A';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = 0; y < 256; y += 8) {
      ctx.fillRect(0, y, 128, 2);
    }
    // Teal side stitching accents
    ctx.fillStyle = '#2DD4B5';
    for (let y = 0; y < 256; y += 18) {
      ctx.fillRect(10, y, 4, 10);
      ctx.fillRect(114, y, 4, 10);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  return tex;
};

const METAL_COLORS = {
  silver: '#d6dae2',
  gold: '#e0b865',
  graphite: '#4f5563',
};

const Lanyard = ({
  frontImage,
  backImage,
  cardColor = '#ffffff',
  orientation = 'portrait',
  finish = 'glossy',
  cornerRadius = 0.22,
  size = 0.62,
  strapLength = 0.45,
  strapColor = '#1F2A7A',
  strapWidth = 0.65,
  metal = 'silver',
  gravity = 1,
  damping = 0.55,
  elasticity = 0.5,
  breeze = 0.45,
  interactive = true,
  intro = true,
  onError,
  className = '',
  style,
}) => {
  const containerRef = useRef(null);
  const propsRef = useRef({
    frontImage,
    backImage,
    gravity,
    damping,
    elasticity,
    breeze,
    interactive,
  });
  propsRef.current = {
    frontImage,
    backImage,
    gravity,
    damping,
    elasticity,
    breeze,
    interactive,
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      onError?.();
      return undefined;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement;
    canvas.className = 'lanyard-canvas';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(-2.5, 4, 5.5);
    const rim = new THREE.DirectionalLight(0x9be7dc, 0.55);
    rim.position.set(3.2, -1.5, 3.8);
    scene.add(ambient, key, rim);

    const isLandscape = orientation === 'landscape';
    const cardW = isLandscape ? 2.1 : 1.55;
    const cardH = isLandscape ? 1.48 : 2.15;
    const depth = 0.04;
    const radius = clamp(cornerRadius, 0.05, 0.5) * Math.min(cardW, cardH) * 0.35;

    // Rounded card body + face plates
    const shape = roundedRectShape(cardW, cardH, radius);
    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 16,
    });
    bodyGeo.translate(0, 0, -depth / 2);

    const faceGeo = new THREE.ShapeGeometry(shape, 16);
    const uvAttr = faceGeo.attributes.uv;
    const posAttr = faceGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i += 1) {
      uvAttr.setXY(i, (posAttr.getX(i) + cardW / 2) / cardW, (posAttr.getY(i) + cardH / 2) / cardH);
    }
    uvAttr.needsUpdate = true;

    const isGlossy = finish === 'glossy' || finish === 'holographic';
    const bodyMat = new THREE.MeshStandardMaterial({
      color: cardColor,
      roughness: isGlossy ? 0.32 : 0.72,
      metalness: finish === 'metallic' ? 0.55 : 0.08,
    });
    const frontMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: isGlossy ? 0.25 : 0.7,
      metalness: finish === 'metallic' ? 0.25 : 0,
      clearcoat: isGlossy ? 0.85 : 0,
      clearcoatRoughness: 0.14,
    });
    const backMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: isGlossy ? 0.25 : 0.7,
      metalness: finish === 'metallic' ? 0.25 : 0,
      clearcoat: isGlossy ? 0.85 : 0,
      clearcoatRoughness: 0.14,
    });

    const metalMat = new THREE.MeshStandardMaterial({
      color: METAL_COLORS[metal] || METAL_COLORS.silver,
      metalness: 0.88,
      roughness: 0.22,
    });

    const cardGroup = new THREE.Group();
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    const frontMesh = new THREE.Mesh(faceGeo, frontMat);
    frontMesh.position.z = depth / 2 + 0.0135;
    const backMesh = new THREE.Mesh(faceGeo, backMat);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -(depth / 2 + 0.0135);

    const clipRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 12, 32), metalMat);
    clipRing.position.set(0, cardH / 2 + 0.09, 0);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.09), metalMat);
    clasp.position.set(0, cardH / 2 + 0.22, 0);
    cardGroup.add(bodyMesh, frontMesh, backMesh, clipRing, clasp);
    scene.add(cardGroup);

    // Woven strap connecting top anchor to clasp
    const strapTex = createWovenStrapTexture(strapColor);
    const strapMat = new THREE.MeshStandardMaterial({
      map: strapTex,
      roughness: 0.78,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const strapW = 0.22 * clamp(strapWidth, 0.4, 1.5);
    const strapGeo = new THREE.PlaneGeometry(strapW, 1, 1, 10);
    const strapMesh = new THREE.Mesh(strapGeo, strapMat);
    scene.add(strapMesh);

    const loaded = [];
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    const applyTex = (url, mat) => {
      if (!url) return;
      loader.load(url, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        loaded.push(tex);
        mat.map = tex;
        mat.needsUpdate = true;
      });
    };
    applyTex(frontImage, frontMat);
    applyTex(backImage || frontImage, backMat);

    // Spring-pendulum physics state
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const anchor = new THREE.Vector3(0, 2.7, 0);
    let restLen = 1.6 + strapLength * 1.4;
    let bx = intro && !reducedMotion ? 0.95 : 0;
    let by = anchor.y - restLen;
    let vx = 0;
    let vy = 0;
    let spinY = intro && !reducedMotion ? 0.85 : 0;
    let vSpinY = 0;
    let flipTarget = 0;
    let dragging = false;
    let pressStart = null;
    let last = performance.now();
    let time = 0;
    let raf = 0;
    let alive = true;
    let visible = true;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const dragHit = new THREE.Vector3();

    const resize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      const viewH = cardH / clamp(size, 0.35, 0.78);
      camera.position.set(0, -0.15, viewH / 2 / Math.tan((28 * Math.PI) / 360));
      anchor.set(0, viewH / 2 + 0.55, 0);
      restLen = viewH * (0.28 + strapLength * 0.28);
      camera.lookAt(0, -0.15, 0);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    };

    const updateStrap = () => {
      const topX = anchor.x;
      const topY = anchor.y;
      const claspX = cardGroup.position.x + Math.sin(cardGroup.rotation.z) * -(cardH / 2 + 0.26);
      const claspY = cardGroup.position.y + Math.cos(cardGroup.rotation.z) * (cardH / 2 + 0.26);

      const dx = claspX - topX;
      const dy = claspY - topY;
      const len = Math.max(0.2, Math.hypot(dx, dy));
      strapMesh.position.set((topX + claspX) / 2, (topY + claspY) / 2, -0.02);
      strapMesh.scale.set(1, len, 1);
      strapMesh.rotation.set(0, spinY * 0.12, Math.atan2(dy, dx) + Math.PI / 2);
      strapTex.repeat.set(1, Math.max(1.5, len * 1.4));
    };

    const tick = (now) => {
      raf = 0;
      if (!alive) return;
      const dt = Math.min(0.033, Math.max(0.004, (now - last) / 1000));
      last = now;
      time += dt;

      const p = propsRef.current;
      const g = 9.5 * clamp(p.gravity, 0.2, 2.5);
      const stiff = 22 + clamp(p.elasticity, 0, 1) * 18;
      const damp = 2.6 + clamp(p.damping, 0, 1) * 4.0;
      const wind = reducedMotion ? 0 : clamp(p.breeze, 0, 1) * (Math.sin(time * 0.85) * 1.2 + Math.sin(time * 1.7) * 0.45);

      if (!dragging) {
        const dx = bx - anchor.x;
        const dy = by - anchor.y;
        const dist = Math.max(0.001, Math.hypot(dx, dy));
        const stretch = dist - restLen;
        const fx = (-dx / dist) * stretch * stiff + wind;
        const fy = (-dy / dist) * stretch * stiff - g;

        vx += (fx - vx * damp) * dt;
        vy += (fy - vy * damp) * dt;
        bx += vx * dt;
        by += vy * dt;

        // Clamp card softly so it doesn't fall out of sight
        if (by < anchor.y - restLen * 1.55) {
          by = anchor.y - restLen * 1.55;
          vy *= -0.35;
        }
      }

      // Smooth flip spring around Y axis
      const spinTorque = (flipTarget - spinY) * 18 - vSpinY * 4.4;
      vSpinY += spinTorque * dt;
      spinY += vSpinY * dt;

      const angleZ = clamp(Math.atan2(bx - anchor.x, anchor.y - by), -0.65, 0.65);
      cardGroup.position.set(bx, by - (cardH / 2 + 0.24), 0);
      cardGroup.rotation.set(clamp(vy * 0.04, -0.25, 0.25), spinY, angleZ);
      updateStrap();
      renderer.render(scene, camera);

      if (visible && alive) {
        raf = requestAnimationFrame(tick);
      }
    };

    const setPointer = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
    };

    const onDown = (e) => {
      if (!propsRef.current.interactive || e.button > 0) return;
      setPointer(e);
      if (raycaster.intersectObjects([bodyMesh, frontMesh, backMesh], false).length === 0) return;
      dragging = true;
      pressStart = { x: e.clientX, y: e.clientY, t: performance.now() };
      canvas.setPointerCapture?.(e.pointerId);
      canvas.style.cursor = 'grabbing';
      e.preventDefault();
    };

    const onMove = (e) => {
      if (!propsRef.current.interactive) return;
      setPointer(e);
      if (dragging) {
        if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
          const targetBx = dragHit.x;
          const targetBy = dragHit.y + (cardH / 2 + 0.24);
          vx = (targetBx - bx) * 14;
          vy = (targetBy - by) * 14;
          bx = targetBx;
          by = targetBy;
        }
        return;
      }
      const hovering = raycaster.intersectObjects([bodyMesh, frontMesh, backMesh], false).length > 0;
      canvas.style.cursor = hovering ? 'grab' : '';
    };

    const onUp = (e) => {
      if (!dragging) return;
      dragging = false;
      canvas.releasePointerCapture?.(e.pointerId);
      canvas.style.cursor = '';
      if (pressStart) {
        const moved = Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y);
        if (moved < 8 && performance.now() - pressStart.t < 420) {
          flipTarget = Math.abs(flipTarget) < 0.1 ? Math.PI : 0;
          vSpinY += 5.5;
        }
      }
      pressStart = null;
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf && alive) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(container);

    resize();
    raf = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      [bodyGeo, faceGeo, strapGeo, clipRing.geometry, clasp.geometry].forEach((g) => g.dispose());
      [bodyMat, frontMat, backMat, metalMat, strapMat].forEach((m) => m.dispose());
      strapTex.dispose();
      loaded.forEach((t) => t.dispose());
      renderer.dispose();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    };
  }, [orientation, finish, cardColor, cornerRadius, size, strapLength, strapColor, strapWidth, metal, intro, frontImage, backImage, onError]);

  return <div ref={containerRef} className={`lanyard ${className}`.trim()} style={style} />;
};

export { Lanyard };
export default Lanyard;
