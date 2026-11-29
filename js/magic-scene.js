import * as THREE from 'three';

(function initHollyMagicScene() {
  const canvas = document.getElementById('magic-scene');
  if (!canvas) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
  let renderer;

  function useFallback() {
    document.body.classList.remove('magic-scene-ready');
    document.body.classList.add('magic-scene-fallback');
  }

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      stencil: false
    });
  } catch (error) {
    useFallback();
    return;
  }

  document.body.classList.remove('magic-scene-fallback');
  document.body.classList.add('magic-scene-ready');
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 90);
  camera.position.set(0, 0, 14);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xc5b5c3, 0.68));

  const sigilLight = new THREE.PointLight(0x9bc9bd, 9, 20, 1.8);
  sigilLight.position.set(3.5, 1.8, 2);
  scene.add(sigilLight);

  const roseLight = new THREE.PointLight(0xb6758e, 8, 20, 1.9);
  roseLight.position.set(-4, -2, 1);
  scene.add(roseLight);

  const moonLight = new THREE.DirectionalLight(0xe8dce8, 0.55);
  moonLight.position.set(-2, 5, 7);
  scene.add(moonLight);

  const viewport = { width: 0, height: 0, worldWidth: 0, worldHeight: 0 };

  function measure() {
    viewport.width = Math.max(1, window.innerWidth);
    viewport.height = Math.max(1, window.innerHeight);
    viewport.worldHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    viewport.worldWidth = viewport.worldHeight * viewport.width / viewport.height;

    camera.aspect = viewport.width / viewport.height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setSize(viewport.width, viewport.height, false);

    seedStars();
    placeSigil();
    placeRunes();
    renderer.render(scene, camera);
  }

  // A fine-grained starfield with individual pulse phases.
  const starGeometry = new THREE.BufferGeometry();
  const starMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: [
      'precision highp float;',
      'attribute float aSize;',
      'attribute float aPhase;',
      'attribute float aAlpha;',
      'uniform float uTime;',
      'varying float vAlpha;',
      'void main() {',
      '  float pulse = 0.68 + 0.32 * sin(uTime * 0.72 + aPhase);',
      '  vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);',
      '  gl_Position = projectionMatrix * viewPosition;',
      '  gl_PointSize = max(1.0, aSize * pulse * (45.0 / max(1.0, -viewPosition.z)));',
      '  vAlpha = aAlpha * (0.62 + 0.38 * pulse);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'precision highp float;',
      'varying float vAlpha;',
      'void main() {',
      '  float radius = length(gl_PointCoord - vec2(0.5));',
      '  float halo = 1.0 - smoothstep(0.08, 0.5, radius);',
      '  float heart = 1.0 - smoothstep(0.0, 0.16, radius);',
      '  float alpha = vAlpha * (halo * 0.42 + heart * 0.58);',
      '  gl_FragColor = vec4(vec3(0.82, 0.77, 0.84), alpha);',
      '}'
    ].join('\n')
  });

  const starField = new THREE.Points(starGeometry, starMaterial);
  scene.add(starField);

  function seedStars() {
    const count = viewport.width < 680 ? 230 : 520;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const alphas = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      const offset = i * 3;
      positions[offset] = (Math.random() - 0.5) * viewport.worldWidth * 1.3;
      positions[offset + 1] = (Math.random() - 0.5) * viewport.worldHeight * 1.45;
      positions[offset + 2] = -10 + Math.random() * 13;
      sizes[i] = 0.55 + Math.random() * 1.45;
      phases[i] = Math.random() * Math.PI * 2;
      alphas[i] = 0.18 + Math.random() * 0.5;
    }

    starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    starGeometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    starGeometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    starGeometry.computeBoundingSphere();
  }

  const sigil = new THREE.Group();
  const outerWheel = new THREE.Group();
  const innerWheel = new THREE.Group();
  const sigilCore = new THREE.Group();
  sigil.add(outerWheel, innerWheel, sigilCore);
  scene.add(sigil);

  const antiqueGold = new THREE.LineBasicMaterial({
    color: 0xcaa96e,
    transparent: true,
    opacity: 0.36,
    depthWrite: false
  });
  const paleGold = new THREE.LineBasicMaterial({
    color: 0xe1c99b,
    transparent: true,
    opacity: 0.25,
    depthWrite: false
  });
  const roseLine = new THREE.LineBasicMaterial({
    color: 0xc18c98,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  const softGold = new THREE.LineBasicMaterial({
    color: 0xd9bd8b,
    transparent: true,
    opacity: 0.17,
    depthWrite: false
  });

  function addCircle(parent, radius, material, segments) {
    const points = [];
    const count = segments || 180;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.LineLoop(geometry, material);
    parent.add(line);
    return line;
  }

  function addPath(parent, points, material, closed) {
    const vectors = points.map((point) => new THREE.Vector3(point[0], point[1], 0));
    const geometry = new THREE.BufferGeometry().setFromPoints(vectors);
    const line = closed
      ? new THREE.LineLoop(geometry, material)
      : new THREE.Line(geometry, material);
    parent.add(line);
    return line;
  }

  function addTriangle(parent, radius, rotation, material) {
    const points = [];
    for (let i = 0; i < 3; i += 1) {
      const angle = rotation + (i / 3) * Math.PI * 2 - Math.PI / 2;
      points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
    }
    return addPath(parent, points, material, true);
  }

  // Outer chart: concentric rings, compass axes, and fine radial graduations.
  addCircle(outerWheel, 3.05, antiqueGold, 240);
  addCircle(outerWheel, 2.91, paleGold, 240);
  addCircle(outerWheel, 2.68, softGold, 220);
  addCircle(outerWheel, 2.3, antiqueGold, 200);
  addCircle(outerWheel, 2.22, softGold, 200);

  addPath(outerWheel, [[0, -3.0], [0, 3.0]], paleGold, false);
  addPath(outerWheel, [[-3.0, 0], [3.0, 0]], paleGold, false);
  addPath(outerWheel, [[-2.12, -2.12], [2.12, 2.12]], softGold, false);
  addPath(outerWheel, [[-2.12, 2.12], [2.12, -2.12]], softGold, false);

  const ticks = [];
  for (let i = 0; i < 72; i += 1) {
    const angle = (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    const medium = i % 3 === 0;
    const inner = major ? 2.56 : medium ? 2.61 : 2.64;
    const outer = 2.78;
    ticks.push([
      [Math.cos(angle) * inner, Math.sin(angle) * inner],
      [Math.cos(angle) * outer, Math.sin(angle) * outer]
    ]);
  }
  ticks.forEach((tick, index) => addPath(outerWheel, tick, index % 6 === 0 ? antiqueGold : softGold, false));

  // Interlocking geometry recreates the layered astrological chart from the first design.
  addTriangle(outerWheel, 1.96, 0, paleGold);
  addTriangle(outerWheel, 1.96, Math.PI, roseLine);
  addCircle(innerWheel, 1.72, paleGold, 180);
  addCircle(innerWheel, 1.56, roseLine, 180);
  addCircle(innerWheel, 1.28, antiqueGold, 160);
  addCircle(innerWheel, 1.08, softGold, 140);

  addPath(innerWheel, [[0, -1.7], [0, 1.7]], softGold, false);
  addPath(innerWheel, [[-1.7, 0], [1.7, 0]], softGold, false);

  const innerDiamond = addPath(
    innerWheel,
    [[0, 1.43], [1.12, 0], [0, -1.43], [-1.12, 0]],
    roseLine,
    true
  );
  innerDiamond.position.z = 0.015;

  // A central eight-point star, enclosed by a fine annulus.
  addCircle(sigilCore, 0.48, antiqueGold, 120);
  addCircle(sigilCore, 0.36, softGold, 100);

  const starPoints = [];
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const radius = i % 2 === 0 ? 0.64 : 0.22;
    starPoints.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }
  addPath(sigilCore, starPoints, paleGold, true);

  const centerDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.045, 24),
    new THREE.MeshBasicMaterial({ color: 0xd8bd8b, transparent: true, opacity: 0.72 })
  );
  centerDot.position.z = 0.02;
  sigilCore.add(centerDot);

  // Small orbiting crescent inside the inner ring, echoing the original moon mark.
  const crescentShape = new THREE.Shape();
  crescentShape.absarc(0, 0, 0.13, -Math.PI / 2, Math.PI / 2, false);
  crescentShape.absarc(0.065, 0, 0.13, Math.PI / 2, -Math.PI / 2, true);
  const crescent = new THREE.Mesh(
    new THREE.ShapeGeometry(crescentShape, 24),
    new THREE.MeshBasicMaterial({
      color: 0xc18c98,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    })
  );
  crescent.position.set(0, 0.9, 0.025);
  sigilCore.add(crescent);

  // Delicate rune motes drift independently around the chart.
  const runeGlyphs = ['ᛉ', 'ᚲ', 'ᛚ', 'ᛜ'];
  const runes = [];

  function makeRuneTexture(glyph, tint) {
    const runeCanvas = document.createElement('canvas');
    runeCanvas.width = 128;
    runeCanvas.height = 128;
    const context = runeCanvas.getContext('2d');
    context.font = '56px Georgia, serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.shadowColor = tint;
    context.shadowBlur = 18;
    context.fillStyle = tint;
    context.fillText(glyph, 64, 66);
    const texture = new THREE.CanvasTexture(runeCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  runeGlyphs.forEach((glyph, index) => {
    const tint = index % 2 === 0 ? '#c5a77c' : '#b98a9b';
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeRuneTexture(glyph, tint),
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    sprite.scale.set(0.28, 0.34, 1);
    sprite.userData = {
      drift: 0.1 + Math.random() * 0.17,
      sway: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.12
    };
    runes.push(sprite);
    scene.add(sprite);
  });

  function placeRunes() {
    runes.forEach((rune) => {
      rune.position.set(
        (Math.random() - 0.5) * viewport.worldWidth * 0.94,
        (Math.random() - 0.5) * viewport.worldHeight * 1.08,
        -2 - Math.random() * 5
      );
    });
  }

  function placeSigil() {
    const mobile = viewport.width < 680;
    sigil.scale.setScalar(mobile ? 0.62 : 0.92);
    sigil.position.set(
      viewport.worldWidth * (mobile ? 0.2 : 0.28),
      viewport.worldHeight * 0.12,
      -2.2
    );
  }

  function onPointerMove(event) {
    pointer.x = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    pointer.y = 1 - (event.clientY / Math.max(1, window.innerHeight)) * 2;
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', measure, { passive: true });

  let scrollY = window.scrollY || 0;
  window.addEventListener('scroll', () => {
    scrollY = window.scrollY || 0;
  }, { passive: true });

  let animationFrame = 0;
  let startedAt = 0;
  let lastFrame = 0;
  let running = false;

  function stop() {
    running = false;
    if (animationFrame) {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    useFallback();
    stop();
  });

  function animate(now) {
    if (!running || document.hidden) {
      animationFrame = 0;
      return;
    }

    if (!startedAt) startedAt = now;
    const elapsed = (now - startedAt) / 1000;
    const delta = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0.016;
    lastFrame = now;

    pointer.smoothX += (pointer.x - pointer.smoothX) * 0.035;
    pointer.smoothY += (pointer.y - pointer.smoothY) * 0.035;

    starMaterial.uniforms.uTime.value = elapsed;
    starField.rotation.z = elapsed * 0.0011;

    const mobile = viewport.width < 680;
    sigil.position.y = viewport.worldHeight * 0.12
      - (scrollY / Math.max(1, viewport.height)) * viewport.worldHeight
      + Math.sin(elapsed * 0.38) * 0.12
      + pointer.smoothY * 0.12;
    sigil.position.x = viewport.worldWidth * (mobile ? 0.2 : 0.28) + pointer.smoothX * 0.18;

    outerWheel.rotation.z = elapsed * 0.018 + pointer.smoothX * 0.018;
    innerWheel.rotation.z = -elapsed * 0.032 - pointer.smoothX * 0.025;
    sigilCore.rotation.z = Math.sin(elapsed * 0.22) * 0.08;
    sigilCore.scale.setScalar(1 + Math.sin(elapsed * 0.8) * 0.018);
    sigilLight.intensity = 8.5 + Math.sin(elapsed * 0.72) * 1.2;

    runes.forEach((rune) => {
      rune.position.y += rune.userData.drift * delta;
      rune.position.x += Math.sin(elapsed * 0.35 + rune.userData.sway) * delta * 0.05;
      rune.material.rotation += rune.userData.spin * delta;
      if (rune.position.y > viewport.worldHeight * 0.64) {
        rune.position.y = -viewport.worldHeight * 0.64;
        rune.position.x = (Math.random() - 0.5) * viewport.worldWidth * 0.92;
      }
    });

    renderer.render(scene, camera);
    animationFrame = requestAnimationFrame(animate);
  }

  function start() {
    if (running || document.hidden) return;
    running = true;
    lastFrame = 0;
    animationFrame = requestAnimationFrame(animate);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (!reducedMotion) start();
    else renderer.render(scene, camera);
  });

  measure();

  if (reducedMotion) renderer.render(scene, camera);
  else start();
})();