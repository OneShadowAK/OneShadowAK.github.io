import * as THREE from 'three';

/**
 * 5-Zone Morphing 3D/4D WebGL Background Engine:
 *  Zone 0 (#hero)     — 4D Tesseract + Iridescent Torus-Knot Core (Indigo / Cyan)
 *  Zone 1 (#yomitsu)  — Crystalline Dual-Ring Orbital Constellation (Cyan / Emerald)
 *  Zone 2 (#projects) — Expanded Nested 4D Hypercube Matrix (Astral Violet / Blue)
 *  Zone 3 (#skills)   — Flowing Sinusoidal Particle Wave / Double DNA Helix (Cyan / Indigo)
 *  Zone 4 (#contact)  — Centered Warm Celestial Gold & Indigo Convergence Halo
 *
 * Features delta-clamped rAF, automatic pause when `document.hidden`,
 * and smooth `High / Eco` scaling via `drawRange` & DPR.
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
    120
  );
  camera.position.set(0, 0, 8.2);

  function applyDpr() {
    const cap = ecoMode ? 1.0 : Math.min(window.devicePixelRatio || 1, 2.0);
    renderer.setPixelRatio(cap);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }
  applyDpr();

  const rig = new THREE.Group();
  scene.add(rig);

  // ---------- Zone Palette Stops (5 distinct section themes) ----------
  const zonePalettes = [
    { a: new THREE.Color('#7c5cff'), b: new THREE.Color('#00e5ff'), c: new THREE.Color('#c4b5fd'), line: new THREE.Color('#00e5ff') }, // Hero
    { a: new THREE.Color('#00f5d4'), b: new THREE.Color('#38bdf8'), c: new THREE.Color('#6ee7b7'), line: new THREE.Color('#00f5d4') }, // YoMitsuApp
    { a: new THREE.Color('#6d5efc'), b: new THREE.Color('#38bdf8'), c: new THREE.Color('#a78bfa'), line: new THREE.Color('#60a5fa') }, // Projects
    { a: new THREE.Color('#22d3ee'), b: new THREE.Color('#818cf8'), c: new THREE.Color('#34d399'), line: new THREE.Color('#22d3ee') }, // Skills Helix
    { a: new THREE.Color('#f5b942'), b: new THREE.Color('#6d5efc'), c: new THREE.Color('#ffe5a8'), line: new THREE.Color('#f5b942') }, // Contact Halo
  ];

  // ---------- 1. Custom GLSL Iridescent Morphing Torus-Knot Core ----------
  const coreUniforms = {
    uTime: { value: 0 },
    uMorph: { value: 0 },
    uColorA: { value: new THREE.Color('#7c5cff') },
    uColorB: { value: new THREE.Color('#00e5ff') },
    uColorC: { value: new THREE.Color('#c4b5fd') },
    uAlpha: { value: 0.44 },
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
        float wave = sin(position.x * 2.3 + uTime * 1.15) *
                     cos(position.y * 2.1 - uTime * 0.92) *
                     sin(position.z * 2.0 + uTime * 0.72);
        vWave = wave;
        vec3 morphed = position + normal * (wave * (0.08 + uMorph * 0.16));
        float pulse = 1.0 + sin(uTime * 0.5) * 0.04;
        vec4 mvPosition = modelViewMatrix * vec4(morphed * pulse, 1.0);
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
        grad = mix(grad, uColorC, fresnel * 0.72);
        gl_FragColor = vec4(grad, uAlpha * (0.34 + fresnel * 0.88));
      }
    `,
  });

  const coreGeo = new THREE.TorusKnotGeometry(1.38, 0.42, 144, 22, 3, 5);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  rig.add(coreMesh);

  // ---------- 2. Dual-Ring Crystalline Orbital Constellation (#yomitsu) ----------
  const orbitalGroup = new THREE.Group();
  const ringMat1 = new THREE.MeshBasicMaterial({
    color: '#00f5d4',
    transparent: true,
    opacity: 0.0,
    wireframe: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringMat2 = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.0,
    wireframe: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.045, 10, 96), ringMat1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.035, 10, 108), ringMat2);
  ring1.rotation.x = Math.PI * 0.36;
  ring2.rotation.y = Math.PI * 0.28;
  ring2.rotation.x = -Math.PI * 0.22;

  const nodeGeo = new THREE.SphereGeometry(0.085, 12, 12);
  const nodeMat = new THREE.MeshBasicMaterial({
    color: '#6ee7b7',
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(nodeGeo, nodeMat);
    node.position.set(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0);
    ring1.add(node);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const node = new THREE.Mesh(nodeGeo, nodeMat);
    node.position.set(Math.cos(a) * 3.25, Math.sin(a) * 3.25, 0);
    ring2.add(node);
  }
  orbitalGroup.add(ring1, ring2);
  rig.add(orbitalGroup);

  // ---------- 3. Golden Convergence Halo (#contact) ----------
  const haloRingGeo = new THREE.RingGeometry(1.9, 2.55, 96);
  const haloRingMat = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0.0 },
      uTime: coreUniforms.uTime,
      uColorGold: { value: new THREE.Color('#f5b942') },
      uColorIndigo: { value: new THREE.Color('#6d5efc') },
    },
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uTime;
      uniform vec3 uColorGold;
      uniform vec3 uColorIndigo;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c) * 2.0;
        float ring = smoothstep(0.62, 0.85, r) * (1.0 - smoothstep(0.86, 1.0, r));
        float sweep = 0.5 + 0.5 * sin(atan(c.y, c.x) * 3.0 + uTime * 1.4);
        vec3 col = mix(uColorIndigo, uColorGold, sweep);
        gl_FragColor = vec4(col, ring * uOpacity * 0.72);
      }
    `,
  });
  const haloRing = new THREE.Mesh(haloRingGeo, haloRingMat);
  rig.add(haloRing);

  // ---------- 4. Genuine 4D Tesseract (8-cell) Stereographic Projection ----------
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
      for (let k = 0; k < 4; k++) if (verts4D[i][k] !== verts4D[j][k]) diff++;
      if (diff === 1) tesseractEdges.push([i, j]);
    }
  }

  const tessPositions = new Float32Array(tesseractEdges.length * 2 * 3);
  const tessGeo = new THREE.BufferGeometry();
  tessGeo.setAttribute('position', new THREE.BufferAttribute(tessPositions, 3));
  const tessMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#00e5ff'),
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
  });
  const tessLines = new THREE.LineSegments(tessGeo, tessMat);
  rig.add(tessLines);

  // Secondary nested hypercube matrix shown strongly in #projects
  const innerTessPos = new Float32Array(tesseractEdges.length * 2 * 3);
  const innerTessGeo = new THREE.BufferGeometry();
  innerTessGeo.setAttribute('position', new THREE.BufferAttribute(innerTessPos, 3));
  const innerTessMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#a78bfa'),
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
  });
  const innerTessLines = new THREE.LineSegments(innerTessGeo, innerTessMat);
  rig.add(innerTessLines);

  // ---------- 5. 2,500 Morphing Cosmic Particles (Starfield ↔ Double Helix Wave) ----------
  const PARTICLE_COUNT = 2500;
  const ECO_PARTICLE_COUNT = 850;
  const starPos = new Float32Array(PARTICLE_COUNT * 3);
  const helixPos = new Float32Array(PARTICLE_COUNT * 3);
  const curPos = new Float32Array(PARTICLE_COUNT * 3);
  const pColors = new Float32Array(PARTICLE_COUNT * 3);
  const paletteChoices = [
    new THREE.Color('#7c5cff'),
    new THREE.Color('#00e5ff'),
    new THREE.Color('#e2e8f0'),
    new THREE.Color('#f5b942'),
  ];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    // Starfield coordinates
    const r = 3.5 + Math.pow(Math.random(), 0.72) * 16.5;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    starPos[i * 3 + 2] = r * Math.cos(phi) - 1.8;

    // Flowing double-DNA helix wave coordinates (for #skills)
    const strand = i % 2 === 0 ? 1 : -1;
    const u = (i / PARTICLE_COUNT) * Math.PI * 6.0 - Math.PI * 3.0;
    const jitter = ((i * 73) % 100) / 100 - 0.5;
    helixPos[i * 3] = (u / (Math.PI * 3.0)) * 9.5;
    helixPos[i * 3 + 1] = Math.sin(u) * 2.15 * strand + jitter * 0.55;
    helixPos[i * 3 + 2] = Math.cos(u) * 2.15 * strand - 1.4;

    curPos[i * 3] = starPos[i * 3];
    curPos[i * 3 + 1] = starPos[i * 3 + 1];
    curPos[i * 3 + 2] = starPos[i * 3 + 2];

    const col = paletteChoices[i % paletteChoices.length];
    pColors[i * 3] = col.r;
    pColors[i * 3 + 1] = col.g;
    pColors[i * 3 + 2] = col.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(curPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.048,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  function rotate4D(v, aXW, aYW, aZW, aXY) {
    let [x, y, z, w] = v;
    let c = Math.cos(aXY), s = Math.sin(aXY);
    [x, y] = [x * c - y * s, x * s + y * c];
    c = Math.cos(aXW); s = Math.sin(aXW);
    [x, w] = [x * c - w * s, x * s + w * c];
    c = Math.cos(aYW); s = Math.sin(aYW);
    [y, w] = [y * c - w * s, y * s + w * c];
    c = Math.cos(aZW); s = Math.sin(aZW);
    [z, w] = [z * c - w * s, z * s + w * c];
    const dist = 3.2;
    const scale = dist / (dist - w * 0.85);
    return [x * scale, y * scale, z * scale];
  }

  // Smooth scroll, zone weight & pointer state
  const pointerTarget = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0 };
  let scrollProgressTarget = 0;
  let scrollProgress = 0;
  let zoneWeights = [1, 0, 0, 0, 0];
  let activeZoneTarget = 0;
  let scrollVelocity = 0;

  const tmpColor = new THREE.Color();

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

  // Pause rendering automatically when browser tab is hidden to save battery/GPU
  let isTabHidden = document.hidden;
  document.addEventListener('visibilitychange', () => {
    isTabHidden = document.hidden;
    if (!isTabHidden) lastTimestamp = performance.now();
  });

  function setEcoMode(next) {
    ecoMode = Boolean(next);
    localStorage.setItem('yomitsu_portfolio_motion', ecoMode ? 'eco' : 'high');
    applyDpr();
    pGeo.setDrawRange(0, ecoMode ? ECO_PARTICLE_COUNT : PARTICLE_COUNT);
    coreUniforms.uAlpha.value = ecoMode ? 0.24 : 0.44;
    pMat.opacity = ecoMode ? 0.48 : 0.8;
    if (onModeChange) onModeChange(ecoMode);
  }
  setEcoMode(ecoMode);

  let rafId = 0;
  let lastTimestamp = performance.now();
  let elapsed = 0;
  let lastEcoFrame = 0;

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (isTabHidden) return;
    if (ecoMode && now - lastEcoFrame < 33) return;
    lastEcoFrame = now;

    // Delta-clamped time step prevents jumps after tab switches or slow frames
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) * 0.001));
    lastTimestamp = now;
    elapsed += dt * (ecoMode ? 0.55 : 1.0);

    scrollProgress += (scrollProgressTarget - scrollProgress) * Math.min(1, dt * 6.5);
    pointer.x += (pointerTarget.x - pointer.x) * Math.min(1, dt * 5.0);
    pointer.y += (pointerTarget.y - pointer.y) * Math.min(1, dt * 5.0);
    scrollVelocity *= Math.pow(0.08, dt);

    // Smoothly interpolate zone weights (0=Hero, 1=YoMitsu, 2=Projects, 3=Skills, 4=Contact)
    for (let z = 0; z < 5; z++) {
      const target = z === activeZoneTarget ? 1 : 0;
      zoneWeights[z] += (target - zoneWeights[z]) * Math.min(1, dt * 3.8);
    }

    // Palette blend across 5 stops
    const scaled = scrollProgress * (zonePalettes.length - 1);
    const idx = Math.min(zonePalettes.length - 2, Math.floor(scaled));
    const frac = scaled - idx;
    const s0 = zonePalettes[idx];
    const s1 = zonePalettes[idx + 1];

    coreUniforms.uTime.value = elapsed;
    coreUniforms.uMorph.value = scrollProgress + zoneWeights[2] * 0.25;
    coreUniforms.uColorA.value.lerpColors(s0.a, s1.a, frac);
    coreUniforms.uColorB.value.lerpColors(s0.b, s1.b, frac);
    coreUniforms.uColorC.value.lerpColors(s0.c, s1.c, frac);
    tmpColor.lerpColors(s0.line, s1.line, frac);
    tessMat.color.copy(tmpColor);

    // Distinct shape opacities per section
    const wHero = zoneWeights[0];
    const wOrg = zoneWeights[1];
    const wProj = zoneWeights[2];
    const wSkills = zoneWeights[3];
    const wContact = zoneWeights[4];

    // Core torus-knot strongest in Hero & subtly converged in Contact
    coreUniforms.uAlpha.value =
      (ecoMode ? 0.22 : 0.44) * (0.45 + wHero * 0.65 + wContact * 0.25 - wSkills * 0.25);

    // Dual-ring orbital constellation fades in strongly during #yomitsu
    const orbAlpha = wOrg * 0.62 + wProj * 0.14;
    ringMat1.opacity = orbAlpha;
    ringMat2.opacity = orbAlpha * 0.85;
    nodeMat.opacity = Math.min(0.95, orbAlpha * 1.45);
    ring1.rotation.z = elapsed * 0.32;
    ring2.rotation.z = -elapsed * 0.24;

    // Nested 4D hypercube matrix surges in #projects
    tessMat.opacity = 0.22 + wHero * 0.3 + wProj * 0.36;
    innerTessMat.opacity = wProj * 0.42 + wHero * 0.1;

    // Golden convergence halo centered behind #contact
    haloRingMat.uniforms.uOpacity.value = smoothstep(0.05, 0.85, wContact);
    haloRing.rotation.z = elapsed * 0.12;
    haloRing.scale.setScalar(0.95 + wContact * 0.35 + Math.sin(elapsed * 0.8) * 0.04);

    // 4D Tesseract rotation angles driven by time + scroll W-axis angle
    const wAngle = elapsed * 0.32 + scrollProgress * Math.PI * 2.5;
    const aYW = elapsed * 0.22 + pointer.y * 0.48;
    const aZW = elapsed * 0.18 + scrollProgress * 1.6 + wProj * 0.8;
    const aXY = elapsed * 0.1 + pointer.x * 0.36;

    const projected = verts4D.map((v) => rotate4D(v, wAngle, aYW, aZW, aXY));
    const scaleTess = 1.9 + wProj * 0.72 + wOrg * 0.2 - wContact * 0.25;
    const attr = tessGeo.attributes.position.array;
    const innerAttr = innerTessGeo.attributes.position.array;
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

      const sIn = scaleTess * 0.56;
      innerAttr[base] = pa[0] * sIn;
      innerAttr[base + 1] = pa[2] * sIn;
      innerAttr[base + 2] = -pa[1] * sIn;
      innerAttr[base + 3] = pb[0] * sIn;
      innerAttr[base + 4] = pb[2] * sIn;
      innerAttr[base + 5] = -pb[1] * sIn;
    }
    tessGeo.attributes.position.needsUpdate = true;
    innerTessGeo.attributes.position.needsUpdate = true;

    // Morph particles smoothly between Starfield and Sinusoidal DNA Helix (#skills)
    const activeCount = ecoMode ? ECO_PARTICLE_COUNT : PARTICLE_COUNT;
    const pArr = pGeo.attributes.position.array;
    const helixBlend = smoothstep(0.05, 0.9, wSkills);
    const waveSpeed = elapsed * (1.2 + Math.min(2.0, scrollVelocity * 0.05));
    for (let i = 0; i < activeCount; i++) {
      const i3 = i * 3;
      const hx = helixPos[i3];
      const hy = helixPos[i3 + 1] + Math.sin(waveSpeed + hx * 0.85) * 0.35;
      const hz = helixPos[i3 + 2] + Math.cos(waveSpeed + hx * 0.65) * 0.28;
      pArr[i3] = THREE.MathUtils.lerp(starPos[i3], hx, helixBlend);
      pArr[i3 + 1] = THREE.MathUtils.lerp(starPos[i3 + 1], hy, helixBlend);
      pArr[i3 + 2] = THREE.MathUtils.lerp(starPos[i3 + 2], hz, helixBlend);
    }
    pGeo.attributes.position.needsUpdate = true;

    // Zone-specific rig position (right in Hero, left in YoMitsu, wide center in Projects/Contact)
    const targetX =
      wHero * 1.45 +
      wOrg * -1.5 +
      wProj * 0.25 +
      wSkills * 0.0 +
      wContact * 0.0 +
      pointer.x * 0.32;
    const targetY =
      wHero * 0.1 +
      wOrg * 0.0 +
      wProj * 0.18 +
      wSkills * -0.1 +
      wContact * 0.05 +
      pointer.y * 0.25;

    rig.position.x += (targetX - rig.position.x) * Math.min(1, dt * 3.5);
    rig.position.y += (targetY - rig.position.y) * Math.min(1, dt * 3.5);
    coreMesh.rotation.x = elapsed * 0.16 + scrollProgress * Math.PI * 1.4;
    coreMesh.rotation.y = elapsed * 0.22 + pointer.x * 0.35;

    const targetZ = 8.4 - wProj * 1.0 - wContact * 0.7 + wSkills * 1.1;
    camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 3.5);
    camera.lookAt(pointer.x * 0.14, pointer.y * 0.1, 0);

    particles.rotation.y =
      THREE.MathUtils.lerp(
        elapsed * (ecoMode ? 0.015 : 0.03) + scrollProgress * 0.55,
        Math.sin(elapsed * 0.2) * 0.12,
        helixBlend
      );
    particles.rotation.x = pointer.y * 0.07 * (1 - helixBlend);

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  return {
    getEcoMode: () => ecoMode,
    toggleEcoMode: () => setEcoMode(!ecoMode),
    setScrollProgress: (val, velocity = 0) => {
      scrollProgressTarget = Math.min(1, Math.max(0, val));
      scrollVelocity = Math.max(scrollVelocity, Math.abs(velocity));
    },
    setActiveZone: (index) => {
      activeZoneTarget = Math.max(0, Math.min(4, index));
    },
    destroy: () => {
      cancelAnimationFrame(rafId);
      renderer.dispose();
    },
  };
}
