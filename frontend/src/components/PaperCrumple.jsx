import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import './PaperCrumple.css';

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const makeRng = (seed) => {
  let state = (seed | 0) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 10000) / 10000;
  };
};

const PaperCrumple = ({
  src,
  alt = 'Interactive pass sheet',
  backSrc = '',
  width = 320,
  height = 400,
  sceneHeight = 420,
  imageFit = 'contain',
  releaseBehavior = 'restore',
  crumpleAmount = 0.85,
  crumpleDuration = 0.55,
  releaseDuration = 0.4,
  foldCount = 6,
  foldSharpness = 0.6,
  wrinkleDepth = 0.65,
  creaseStrength = 0.18,
  paperColor = '#f4f0e8',
  roughness = 0.9,
  paperTexture = 0.12,
  lightIntensity = 1.6,
  lightAngle = -35,
  shadow = true,
  shadowOpacity = 0.14,
  draggable = true,
  dragRotation = 10,
  dragRadius = 140,
  returnToOrigin = true,
  rotation = 0,
  seed = 7,
  detail = 48,
  disabled = false,
  resetKey = 0,
  onStateChange,
  onError,
  className = '',
  style,
}) => {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const hitRef = useRef(null);
  const resetFnRef = useRef(null);
  const [status, setStatus] = useState('loading');

  const optsRef = useRef({
    releaseBehavior,
    crumpleAmount,
    crumpleDuration,
    releaseDuration,
    creaseStrength,
    draggable,
    dragRotation,
    dragRadius,
    returnToOrigin,
    disabled,
    onStateChange,
    onError,
  });
  optsRef.current = {
    releaseBehavior,
    crumpleAmount,
    crumpleDuration,
    releaseDuration,
    creaseStrength,
    draggable,
    dragRotation,
    dragRadius,
    returnToOrigin,
    disabled,
    onStateChange,
    onError,
  };

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const hit = hitRef.current;
    if (!root || !canvas || !hit) return undefined;

    setStatus('loading');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch (err) {
      setStatus('error');
      optsRef.current.onError?.(err instanceof Error ? err : new Error('WebGL unavailable'));
      return undefined;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 2000);
    const aspect = Math.max(0.4, height / Math.max(1, width));
    const segs = Math.round(clamp(detail / 2.5, 14, 28));
    const geo = new THREE.PlaneGeometry(1, aspect, segs, Math.round(segs * aspect));
    const posAttr = geo.attributes.position;
    const base = Float32Array.from(posAttr.array);
    const rng = makeRng(seed);

    // Precompute deterministic crease waves for organic crumpling
    const waves = Array.from({ length: Math.round(clamp(foldCount, 3, 12)) }, () => {
      const a = rng() * Math.PI * 2;
      return {
        dx: Math.cos(a),
        dy: Math.sin(a),
        freq: 3.5 + rng() * 5.5,
        phase: rng() * Math.PI * 2,
        amp: 0.55 + rng() * 0.45,
      };
    });

    const frontMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: clamp(roughness, 0.2, 1),
      metalness: 0.02,
      side: THREE.FrontSide,
    });
    const backMat = new THREE.MeshStandardMaterial({
      color: backSrc ? 0xffffff : paperColor,
      roughness: clamp(roughness, 0.2, 1),
      metalness: 0.0,
      side: THREE.BackSide,
    });

    const sheet = new THREE.Group();
    const frontMesh = new THREE.Mesh(geo, frontMat);
    const backMesh = new THREE.Mesh(geo, backMat);
    sheet.add(frontMesh, backMesh);
    scene.add(sheet);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x8e95b5, 1.25);
    const key = new THREE.DirectionalLight(0xfffaf0, clamp(lightIntensity, 0.2, 4));
    const rad = THREE.MathUtils.degToRad(lightAngle);
    key.position.set(Math.sin(rad) * 5, Math.cos(rad) * 5, 6);
    scene.add(hemi, key);

    let alive = true;
    let raf = 0;
    let ready = false;
    let held = false;
    let fold = 0;
    let foldTarget = 0;
    let crease = 0;
    let peak = 0;
    let px = 0;
    let py = 0;
    let pxTarget = 0;
    let pyTarget = 0;
    let rotX = 0;
    let rotY = 0;
    let rotXTarget = 0;
    let rotYTarget = 0;
    let startX = 0;
    let startY = 0;
    let lastTime = 0;
    let viewW = 1;
    let viewH = 1;
    let cardScale = 240;
    const baseZ = THREE.MathUtils.degToRad(rotation);
    const loadedTextures = [];
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const applyGeometry = (amount) => {
      const k = clamp(amount, 0, 1);
      const sharp = clamp(foldSharpness, 0, 1);
      const depth = clamp(wrinkleDepth, 0, 1.6);
      const curlAmt = clamp(paperTexture, 0, 1) * 0.08;
      const arr = posAttr.array;

      for (let i = 0; i < posAttr.count; i += 1) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const dist = Math.hypot(bx, by / Math.max(0.5, aspect));

        let ridge = 0;
        for (let w = 0; w < waves.length; w += 1) {
          const wave = waves[w];
          const s = Math.sin((bx * wave.dx + by * wave.dy) * wave.freq + wave.phase);
          const faceted = sharp > 0 ? Math.sign(s) * Math.pow(Math.abs(s), 1 - sharp * 0.55) : s;
          ridge += faceted * wave.amp;
        }
        ridge /= waves.length;

        const shrink = 1 - k * (0.48 + 0.14 * Math.abs(ridge));
        const cornerCurl = Math.pow(Math.abs(bx) * 2, 3) * (1 - k) * curlAmt;
        const z = (ridge * 0.34 * depth * k) + Math.sin(dist * 7.0) * 0.08 * k + cornerCurl;

        arr[i * 3] = bx * shrink + ridge * 0.045 * k;
        arr[i * 3 + 1] = by * shrink - ridge * 0.03 * k;
        arr[i * 3 + 2] = z;
      }

      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
    };

    const layoutHit = () => {
      const w = cardScale * (1 - fold * 0.35);
      const h = cardScale * aspect * (1 - fold * 0.35);
      const left = viewW / 2 - w / 2 + px;
      const top = viewH / 2 - h / 2 - py;
      hit.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
      hit.style.width = `${Math.max(48, w).toFixed(1)}px`;
      hit.style.height = `${Math.max(48, h).toFixed(1)}px`;
    };

    const draw = () => {
      applyGeometry(Math.max(fold, crease));
      sheet.scale.setScalar(cardScale);
      sheet.position.set(px, py, 0);
      sheet.rotation.set(rotX, rotY, baseZ);
      renderer.render(scene, camera);
      layoutHit();
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      viewW = Math.max(1, rect.width);
      viewH = Math.max(1, rect.height);
      cardScale = Math.min(width, viewW - 56, (viewH - 56) / aspect);
      camera.aspect = viewW / viewH;
      camera.position.z = viewH / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(viewW, viewH, false);
      root.style.setProperty('--pc-image-width', `${cardScale}px`);
      root.style.setProperty('--pc-image-height', `${cardScale * aspect}px`);
      draw();
    };

    const tick = (now) => {
      raf = 0;
      if (!alive || !ready) return;
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;

      const rate = held
        ? 1 / Math.max(0.08, optsRef.current.crumpleDuration * 0.35)
        : 1 / Math.max(0.08, optsRef.current.releaseDuration * 0.35);
      const ease = reduceMotion ? 1 : 1 - Math.exp(-rate * dt);

      fold += (foldTarget - fold) * ease;
      px += (pxTarget - px) * ease;
      py += (pyTarget - py) * ease;
      rotX += (rotXTarget - rotX) * ease;
      rotY += (rotYTarget - rotY) * ease;
      peak = Math.max(peak, fold);

      if (Math.abs(fold - foldTarget) < 0.001) fold = foldTarget;
      if (Math.abs(px - pxTarget) < 0.05) px = pxTarget;
      if (Math.abs(py - pyTarget) < 0.05) py = pyTarget;
      if (Math.abs(rotX - rotXTarget) < 0.001) rotX = rotXTarget;
      if (Math.abs(rotY - rotYTarget) < 0.001) rotY = rotYTarget;

      draw();

      const moving =
        fold !== foldTarget ||
        px !== pxTarget ||
        py !== pyTarget ||
        rotX !== rotXTarget ||
        rotY !== rotYTarget;
      if (moving) raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!raf && alive && ready) {
        lastTime = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    const beginHold = (clientX, clientY) => {
      if (!ready || optsRef.current.disabled) return;
      held = true;
      peak = fold;
      startX = clientX;
      startY = clientY;
      foldTarget = clamp(optsRef.current.crumpleAmount, 0, 1);
      hit.dataset.held = 'true';
      hit.setAttribute('aria-pressed', 'true');
      optsRef.current.onStateChange?.('holding');
      wake();
    };

    const endHold = () => {
      if (!held) return;
      held = false;
      hit.dataset.held = 'false';
      hit.setAttribute('aria-pressed', 'false');
      const mode = optsRef.current.releaseBehavior;
      if (mode === 'stay') {
        foldTarget = fold;
        optsRef.current.onStateChange?.(fold > 0.02 ? 'crumpled' : 'flat');
      } else if (mode === 'creased') {
        foldTarget = 0;
        crease = Math.max(crease, peak * clamp(optsRef.current.creaseStrength, 0, 1));
        optsRef.current.onStateChange?.('creased');
      } else {
        foldTarget = 0;
        crease = 0;
        optsRef.current.onStateChange?.('flat');
      }
      if (optsRef.current.returnToOrigin && mode !== 'stay') {
        pxTarget = 0;
        pyTarget = 0;
      }
      rotXTarget = 0;
      rotYTarget = 0;
      wake();
    };

    const reset = () => {
      held = false;
      fold = foldTarget = crease = peak = 0;
      px = py = pxTarget = pyTarget = 0;
      rotX = rotY = rotXTarget = rotYTarget = 0;
      hit.dataset.held = 'false';
      hit.setAttribute('aria-pressed', 'false');
      optsRef.current.onStateChange?.('flat');
      draw();
    };
    resetFnRef.current = reset;

    const onPointerDown = (e) => {
      if (e.button !== 0 || optsRef.current.disabled) return;
      e.preventDefault();
      hit.setPointerCapture?.(e.pointerId);
      beginHold(e.clientX, e.clientY);
    };

    const onPointerMove = (e) => {
      if (!held || !optsRef.current.draggable) return;
      const limit = Math.max(20, optsRef.current.dragRadius);
      pxTarget = clamp(e.clientX - startX, -limit, limit);
      pyTarget = clamp(-(e.clientY - startY), -limit, limit);
      const maxTilt = THREE.MathUtils.degToRad(optsRef.current.dragRotation);
      rotYTarget = clamp((e.clientX - startX) / limit, -1, 1) * maxTilt;
      rotXTarget = clamp((e.clientY - startY) / limit, -1, 1) * maxTilt;
      wake();
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        reset();
      } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        beginHold(0, 0);
      }
    };

    const onKeyUp = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        endHold();
      }
    };

    hit.addEventListener('pointerdown', onPointerDown);
    hit.addEventListener('pointermove', onPointerMove);
    hit.addEventListener('pointerup', endHold);
    hit.addEventListener('pointercancel', endHold);
    hit.addEventListener('lostpointercapture', endHold);
    hit.addEventListener('keydown', onKeyDown);
    hit.addEventListener('keyup', onKeyUp);

    const ro = new ResizeObserver(resize);
    ro.observe(root);
    resize();

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    const loadTex = (url) =>
      new Promise((resolve, reject) => {
        loader.load(
          url,
          (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            loadedTextures.push(tex);
            resolve(tex);
          },
          undefined,
          () => reject(new Error(`Unable to load texture: ${url}`)),
        );
      });

    if (src) {
      Promise.all([loadTex(src), backSrc ? loadTex(backSrc) : Promise.resolve(null)])
        .then(([ft, bt]) => {
          if (!alive) return;
          frontMat.map = ft;
          backMat.map = bt || null;
          frontMat.needsUpdate = true;
          backMat.needsUpdate = true;
          ready = true;
          setStatus('ready');
          hit.disabled = optsRef.current.disabled;
          draw();
        })
        .catch((err) => {
          if (!alive) return;
          setStatus('error');
          optsRef.current.onError?.(err);
        });
    } else {
      setStatus('error');
    }

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      resetFnRef.current = null;
      ro.disconnect();
      hit.removeEventListener('pointerdown', onPointerDown);
      hit.removeEventListener('pointermove', onPointerMove);
      hit.removeEventListener('pointerup', endHold);
      hit.removeEventListener('pointercancel', endHold);
      hit.removeEventListener('lostpointercapture', endHold);
      hit.removeEventListener('keydown', onKeyDown);
      hit.removeEventListener('keyup', onKeyUp);
      geo.dispose();
      frontMat.dispose();
      backMat.dispose();
      loadedTextures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [src, backSrc, width, height, foldCount, foldSharpness, wrinkleDepth, paperColor, roughness, paperTexture, lightIntensity, lightAngle, rotation, seed, detail]);

  useEffect(() => {
    resetFnRef.current?.();
  }, [resetKey]);

  const alpha = clamp(shadowOpacity, 0, 1);
  const filter = shadow
    ? `drop-shadow(0 6px 14px rgb(20 26 69 / ${alpha})) drop-shadow(0 2px 4px rgb(20 26 69 / ${alpha * 0.7}))`
    : 'none';

  return (
    <div
      ref={rootRef}
      className={`paper-crumple ${className}`.trim()}
      style={{ height: sceneHeight, ...style }}
      data-status={status}
    >
      <canvas
        ref={canvasRef}
        className="paper-crumple-canvas"
        aria-hidden="true"
        style={{ visibility: status === 'ready' ? 'visible' : 'hidden', filter }}
      />
      {status !== 'ready' && (
        <img
          className="paper-crumple-fallback"
          src={src || undefined}
          alt={alt}
          draggable={false}
          style={{ objectFit: imageFit, transform: `translate(-50%, -50%) rotate(${rotation}deg)`, filter }}
        />
      )}
      <button
        ref={hitRef}
        type="button"
        className="paper-crumple-hit"
        disabled={disabled || status !== 'ready'}
        aria-label={`${alt}. Hold to crumple, drag to tilt, Escape to flatten.`}
        aria-pressed="false"
        style={{ visibility: status === 'ready' ? 'visible' : 'hidden' }}
      />
    </div>
  );
};

export { PaperCrumple };
export default PaperCrumple;
