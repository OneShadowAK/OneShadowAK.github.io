import * as THREE from 'three';

/**
 * Interactive 4D-projected Hypersphere / Tesseract + Iridescent Morphing Torus-Knot
 * WebGL background engine with scroll-linked W-axis stereographic projection,
 * smooth spring-damped pointer parallax, and Eco/High performance modes.
 */
export function initScene4D({ onModeChange } = {}) {
  const canvas = document.getElementById('bg-4d-canvas');
  if (!canvas) return null;

  let ecoMode =
    localStorage.getItem('yomitsu_portfolio_motion') === 'eco' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !ecoMode,
      alpha: true,
      powerPreference: ecoMode ? 'low-power' : 'high-performance',
    });
  } catch {
    canvas.style.display = 'none';
    return null;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    52,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, 0, 8.2);

  function applyDpr() {
    const cap = ecoMode ? 1.0 : Math.min(window.devicePixelRatio || 1, 2.0);
    renderer.setPixelRatio(cap);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }
  applyDpr();

  // Master group that orbits subtly with scroll & pointer
  const rig = new THREE.Group();
  scene.add(rig);

  // ---------- 1. Custom GLSL Iridescent Morphing Torus-Knot Core ----------
  const coreUniforms = {
    uTime: { value: 0 },
    uMorph: { value: 0 },
    uColorA: { value: new THREE.Color('#7c5cff') },
    uColorB: { value: new THREE.Color('#00e5ff') },
    uColorC: { value: new THREE.Color('#f5b942') },
    uAlpha: { value: 0.42 },
  };

  const coreMat = new THREE.ShaderMaterial({
    uniforms: coreUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    wireframe: true,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uMorph;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vWave;

      void main() {
        float wave = sin(position.x * 2.4 + uTime * 1.1) *
                     cos(position.y * 2.2 - uTime * 0.9) *
                     sin(position.z * 2.0 + uTime * 0.7);
        vWave = wave;
        vec3 morphed = position + normal * (wave * (0.09 + uMorph * 0.16));
        float knotScale = 1.0 + sin(uTime * 0.45) * 0.04;
        vec4 mvPosition = modelViewMatrix * vec4(morphed * knotScale, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uColorC;
      uniform float uAlpha;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vWave;

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(vNormal, viewDir)), 2.2);
        vec3 grad = mix(uColorA, uColorB, 0.5 + 0.5 * vWave);
        grad = mix(grad, uColorC, fresnel * 0.65);
        gl_FragColor = vec4(grad, uAlpha * (0.35 + fresnel * 0.85));
      }
    `,
  });

  const coreGeo = new THREE.TorusKnotGeometry(1.42, 0.44, 150, 22, 3, 5);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  rig.add(coreMesh);

  // Inner soft luminous sphere halo
  const haloGeo = new THREE.SphereGeometry(1.1, 32, 32);
  const haloMat = new THREE.ShaderMaterial({
    uniforms: {
      uColorA: coreUniforms.uColorA,
      uColorB: coreUniforms.uColorB,
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float rim = pow(0.75 - dot(vNormal, normalize(vView)), 2.4);
        vec3 col = mix(uColorA, uColorB, rim);
        gl_FragColor = vec4(col, clamp(rim * 0.42, 0.0, 0.36));
      }
    `,
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  rig.add(haloMesh);

  // ---------- 2. Genuine 4D Tesseract (8-cell) Stereographic Projection ----------
  const verts4D = [];
  for (let x = -1; x <= 1; x += 2) {
    for (let y = -1; y <= 1; y += 2) {
      for (let z = -1; z <= 1; z += 2) {
        for (let w = -1; w <= 1; w += 2) {
          verts4D.push([x, y, z, w]);
        }
      }
    }
  }
  const tesseractEdges = [];
  for (let i = 0; i < verts4D.length; i++) {
    for (let j = i + 1; j < verts4D.length; j++) {
      let diff = 0;
      for (let k = 0; k < 4; k++) {
        if (verts4D[i][k] !== verts4D[j][k]) diff++;
      }
      if (diff === 1) tesseractEdges.push([i, j]);
    }
  }

  const tessPositions = new Float32Array(tesseractEdges.length * 2 * 3);
  const tessGeo = new THREE.BufferGeometry();
  tessGeo.setAttribute('position', new THREE.BufferAttribute(tessPositions, 3));
  const tessMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#00e5ff'),
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
  });
  const tessLines = new THREE.LineSegments(tessGeo, tessMat);
  rig.add(tessLines);

  // ---------- 3. 4D Hypersphere Clifford-Torus Orbit Rings ----------
  const cliffordCount = 240;
  const clifford4D = [];
  for (let i = 0; i < cliffordCount; i++) {
    const t = (i / cliffordCount) * Math.PI * 2;
    const u = t * 5.0;
    clifford4D.push([
      Math.cos(t) * 0.92,
      Math.sin(t) * 0.92,
      Math.cos(u) * 0.92,
      Math.sin(u) * 0.92,
    ]);
  }
  const cliffPositions = new Float32Array(cliffordCount * 3);
  const cliffGeo = new THREE.BufferGeometry();
  cliffGeo.setAttribute('position', new THREE.BufferAttribute(cliffPositions, 3));
  const cliffMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#f5b942'),
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
  });
  const cliffLoop = new THREE.LineLoop(cliffGeo, cliffMat);
  rig.add(cliffLoop);

  // ---------- 4. 2,500 Depth-Sorted Cosmic Particles ----------
  const PARTICLE_COUNT = 2500;
  const pPos = new Float32Array(PARTICLE_COUNT * 3);
  const pColors = new Float32Array(PARTICLE_COUNT * 3);
  const paletteChoices = [
    new THREE.Color('#7c5cff'),
    new THREE.Color('#00e5ff'),
    new THREE.Color('#e2e8f0'),
    new THREE.Color('#f5b942'),
  ];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const r = 3.6 + Math.pow(Math.random(), 0.72) * 16.5;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    pPos[i * 3 + 2] = r * Math.cos(phi) - 2.0;
    const col = paletteChoices[i % paletteChoices.length];
    pColors[i * 3] = col.r;
    pColors[i * 3 + 1] = col.g;
    pColors[i * 3 + 2] = col.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.048,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  function rotate4D(v, aXW, aYW, aZW, aXY) {
    let [x, y, z, w] = v;
    // XY
    let c = Math.cos(aXY), s = Math.sin(aXY);
    [x, y] = [x * c - y * s, x * s + y * c];
    // XW
    c = Math.cos(aXW); s = Math.sin(aXW);
    [x, w] = [x * c - w * s, x * s + w * c];
    // YW
    c = Math.cos(aYW); s = Math.sin(aYW);
    [y, w] = [y * c - w * s, y * s + w * c];
    // ZW
    c = Math.cos(aZW); s = Math.sin(aZW);
    [z, w] = [z * c - w * s, z * s + w * c];
    // Stereographic 4D -> 3D projection
    const dist = 3.2;
    const scale = dist / (dist - w * 0.85);
    return [x * scale, y * scale, z * scale];
  }

  // Smooth scroll + pointer state
  const pointerTarget = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0 };
  let scrollProgressTarget = 0;
  let scrollProgress = 0;

  // Color stops across scroll journey:
  // Hero (Indigo/Violet) -> Org (Cyan/Emerald) -> Projects (Blue/Cyan) -> Contact (Gold)
  const stops = [
    { a: new THREE.Color('#7c5cff'), b: new THREE.Color('#00e5ff'), c: new THREE.Color('#b4a2ff'), line: new THREE.Color('#00e5ff') },
    { a: new THREE.Color('#00e5ff'), b: new THREE.Color('#10b981'), c: new THREE.Color('#6ee7b7'), line: new THREE.Color('#10b981') },
    { a: new THREE.Color('#38bdf8'), b: new THREE.Color('#7c5cff'), c: new THREE.Color('#7cebff'), line: new THREE.Color('#38bdf8') },
    { a: new THREE.Color('#f5b942'), b: new THREE.Color('#00e5ff'), c: new THREE.Color('#ffe3a1'), line: new THREE.Color('#f5b942') },
  ];
  const tmpColor = new THREE.Color();

  function updateScrollProgress() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgressTarget = Math.min(1, Math.max(0, window.scrollY / max));
  }
  updateScrollProgress();

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener(
    'pointermove',
    (e) => {
      pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = -(e.clientY / window.innerHeight) * 2 + 1;
    },
    { passive: true }
  );
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    applyDpr();
  });

  function setEcoMode(next) {
    ecoMode = Boolean(next);
    localStorage.setItem('yomitsu_portfolio_motion', ecoMode ? 'eco' : 'high');
    applyDpr();
    coreUniforms.uAlpha.value = ecoMode ? 0.24 : 0.42;
    pMat.opacity = ecoMode ? 0.48 : 0.78;
    if (onModeChange) onModeChange(ecoMode);
  }
  setEcoMode(ecoMode);

  let rafId = 0;
  let lastRender = 0;
  const clock = new THREE.Clock();

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (ecoMode && now - lastRender < 33) return; // Cap Eco mode ~30fps
    lastRender = now;

    const elapsed = clock.getElapsedTime();
    scrollProgress += (scrollProgressTarget - scrollProgress) * 0.06;
    pointer.x += (pointerTarget.x - pointer.x) * 0.05;
    pointer.y += (pointerTarget.y - pointer.y) * 0.05;

    // Color interpolation across 4 stops
    const scaled = scrollProgress * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(scaled));
    const frac = scaled - idx;
    const s0 = stops[idx];
    const s1 = stops[idx + 1];

    coreUniforms.uTime.value = elapsed * (ecoMode ? 0.45 : 1.0);
    coreUniforms.uMorph.value = scrollProgress;
    coreUniforms.uColorA.value.lerpColors(s0.a, s1.a, frac);
    coreUniforms.uColorB.value.lerpColors(s0.b, s1.b, frac);
    coreUniforms.uColorC.value.lerpColors(s0.c, s1.c, frac);
    tmpColor.lerpColors(s0.line, s1.line, frac);
    tessMat.color.copy(tmpColor);

    // 4D Tesseract rotation angles driven by time + scroll W-axis angle
    const wAngle = elapsed * (ecoMode ? 0.14 : 0.34) + scrollProgress * Math.PI * 2.2;
    const aYW = elapsed * (ecoMode ? 0.1 : 0.24) + pointer.y * 0.45;
    const aZW = elapsed * 0.18 + scrollProgress * 1.4;
    const aXY = elapsed * 0.09 + pointer.x * 0.35;

    const projected = verts4D.map((v) => rotate4D(v, wAngle, aYW, aZW, aXY));
    const attr = tessGeo.attributes.position.array;
    const scaleTess = 1.95 + Math.sin(scrollProgress * Math.PI) * 0.35;
    for (let i = 0; i < tesseractEdges.length; i++) {
      const [a, b] = tesseractEdges[i];
      const pa = projected[a];
      const pb = projected[b];
      const base = i * 6;
      attr[base] = pa[0] * scaleTess;
      attr[base + 1] = pa[1] * scaleTess;
      attr[base + 2] = pa[2] * scaleTess;
      attr[base + 3] = pb[0] * scaleTess;
      attr[base + 4] = pb[1] * scaleTess;
      attr[base + 5] = pb[2] * scaleTess;
    }
    tessGeo.attributes.position.needsUpdate = true;

    // 4D Clifford Torus orbit ring projection
    if (!ecoMode) {
      const cAttr = cliffGeo.attributes.position.array;
      for (let i = 0; i < cliffordCount; i++) {
        const p = rotate4D(clifford4D[i], -wAngle * 0.65, aYW * 0.5, aZW * 0.8, elapsed * 0.06);
        cAttr[i * 3] = p[0] * 2.75;
        cAttr[i * 3 + 1] = p[1] * 2.75;
        cAttr[i * 3 + 2] = p[2] * 2.75;
      }
      cliffGeo.attributes.position.needsUpdate = true;
      cliffLoop.visible = true;
    } else {
      cliffLoop.visible = false;
    }

    // Core & rig motion with scroll dolly + horizontal drift
    coreMesh.rotation.x = elapsed * 0.14 + scrollProgress * Math.PI * 1.4;
    coreMesh.rotation.y = elapsed * 0.2 + pointer.x * 0.35;
    rig.position.x = THREE.MathUtils.lerp(1.45, -1.35, Math.sin(scrollProgress * Math.PI)) + pointer.x * 0.35;
    rig.position.y = Math.cos(scrollProgress * Math.PI * 2) * 0.35 + pointer.y * 0.28;
    camera.position.z = 8.4 - Math.sin(scrollProgress * Math.PI) * 1.45;
    camera.lookAt(pointer.x * 0.15, pointer.y * 0.1, 0);

    particles.rotation.y = elapsed * (ecoMode ? 0.01 : 0.025) + scrollProgress * 0.45;
    particles.rotation.x = pointer.y * 0.08 + scrollProgress * 0.22;

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  return {
    getEcoMode: () => ecoMode,
    toggleEcoMode: () => setEcoMode(!ecoMode),
    setScrollProgress: (val) => {
      scrollProgressTarget = Math.min(1, Math.max(0, val));
    },
    destroy: () => {
      cancelAnimationFrame(rafId);
      renderer.dispose();
    },
  };
}
