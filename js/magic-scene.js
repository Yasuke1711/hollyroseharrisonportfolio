import * as THREE from 'three';

(function initHollyMagicScene() {
  const canvas = document.getElementById('magic-scene');
  if (!canvas) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fallback = () => document.body.classList.add('magic-scene-fallback');
  const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      stencil: false
    });
  } catch (error) {
    fallback();
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 90);
  camera.position.set(0, 0, 14);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0x9bc9cf, 0.72));

  const seaLight = new THREE.PointLight(0x66d9d4, 18, 24, 1.8);
  seaLight.position.set(4.2, 2.1, 2.2);
  scene.add(seaLight);

  const roseLight = new THREE.PointLight(0xb6758e, 13, 22, 1.9);
  roseLight.position.set(-4.8, -1.8, 1.4);
  scene.add(roseLight);

  const moonLight = new THREE.DirectionalLight(0xe8dce8, 0.8);
  moonLight.position.set(-2, 5, 7);
  scene.add(moonLight);

  let viewport = { width: 0, height: 0, worldWidth: 0, worldHeight: 0 };

  function measure() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const aspect = width / height;

    viewport.width = width;
    viewport.height = height;
    viewport.worldHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    viewport.worldWidth = viewport.worldHeight * aspect;

    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setSize(width, height, false);
    placeJewel();
    seedStars();
    placeRunes();
    renderStatic();
  }

  // Star points use a tiny shader so each one breathes independently.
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
      '  gl_FragColor = vec4(vec3(0.78, 0.82, 0.91), alpha);',
      '}'
    ].join('\n')
  });

  const starField = new THREE.Points(starGeometry, starMaterial);
  scene.add(starField);

  function seedStars() {
    const count = viewport.width < 680 ? 250 : 560;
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

  // Soft radial glow behind the crystal.
  function makeGlowTexture() {
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 256;
    glowCanvas.height = 256;
    const context = glowCanvas.getContext('2d');
    const gradient = context.createRadialGradient(128, 128, 4, 128, 128, 126);
    gradient.addColorStop(0, 'rgba(105,235,225,0.42)');
    gradient.addColorStop(0.28, 'rgba(73,184,190,0.2)');
    gradient.addColorStop(0.62, 'rgba(100,82,125,0.07)');
    gradient.addColorStop(1, 'rgba(40,25,55,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
    const texture = new THREE.CanvasTexture(glowCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  const jewel = new THREE.Group();
  const jewelGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowTexture(),
    color: 0x8ce8df,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  jewelGlow.scale.set(4.7, 4.7, 1);
  jewelGlow.position.z = -0.85;
  jewel.add(jewelGlow);

  const gemGeometry = new THREE.OctahedronGeometry(0.92, 0);
  const gem = new THREE.Mesh(gemGeometry, new THREE.MeshPhysicalMaterial({
    color: 0x79d5d0,
    metalness: 0.24,
    roughness: 0.13,
    transmission: 0.18,
    thickness: 0.9,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.82,
    flatShading: true,
    side: THREE.DoubleSide
  }));
  gem.scale.set(0.78, 1.3, 0.66);
  jewel.add(gem);

  const innerGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.48, 0),
    new THREE.MeshBasicMaterial({
      color: 0x9cf6e9,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  innerGem.scale.set(0.72, 1.18, 0.58);
  jewel.add(innerGem);

  const gemEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(gemGeometry),
    new THREE.LineBasicMaterial({
      color: 0xb7fff2,
      transparent: true,
      opacity: 0.56
    })
  );
  gemEdges.scale.copy(gem.scale);
  jewel.add(gemEdges);

  const orbitA = new THREE.Mesh(
    new THREE.TorusGeometry(1.28, 0.008, 5, 100),
    new THREE.MeshBasicMaterial({
      color: 0x9adbd6,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    })
  );
  orbitA.scale.set(1, 0.62, 1);
  orbitA.rotation.set(1.05, 0.32, -0.24);
  jewel.add(orbitA);

  const orbitB = new THREE.Mesh(
    new THREE.TorusGeometry(1.48, 0.005, 4, 100),
    new THREE.MeshBasicMaterial({
      color: 0xc18c98,
      transparent: true,
      opacity: 0.25,
      depthWrite: false
    })
  );
  orbitB.scale.set(0.78, 1, 1);
  orbitB.rotation.set(0.46, 1.04, 0.72);
  jewel.add(orbitB);

  const satellite = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xe8d1ae })
  );
  satellite.position.set(1.2, 0.34, 0.08);
  jewel.add(satellite);

  const secondSatellite = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xb7fff2 })
  );
  secondSatellite.position.set(-1.05, -0.58, 0.12);
  jewel.add(secondSatellite);

  scene.add(jewel);

  // A few drifting rune-motes bring back the original hand-drawn magic.
  const runeGlyphs = ['ᛉ', 'ᚲ', 'ᛚ', 'ᛜ'];
  const runes = [];

  function makeRuneTexture(glyph, color) {
    const runeCanvas = document.createElement('canvas');
    runeCanvas.width = 128;
    runeCanvas.height = 128;
    const context = runeCanvas.getContext('2d');
    context.clearRect(0, 0, 128, 128);
    context.font = '56px Georgia, serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.shadowColor = color;
    context.shadowBlur = 18;
    context.fillStyle = color;
    context.fillText(glyph, 64, 66);
    const texture = new THREE.CanvasTexture(runeCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  runeGlyphs.forEach((glyph, index) => {
    const tint = index % 2 === 0 ? '#b98a9b' : '#9adbd6';
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeRuneTexture(glyph, tint),
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    sprite.scale.set(0.3, 0.36, 1);
    sprite.userData = {
      drift: 0.12 + Math.random() * 0.18,
      sway: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.11
    };
    runes.push(sprite);
    scene.add(sprite);
  });

  function placeRunes() {
    runes.forEach((rune) => {
      rune.position.set(
        (Math.random() - 0.5) * viewport.worldWidth * 0.92,
        (Math.random() - 0.5) * viewport.worldHeight * 1.1,
        -2 - Math.random() * 5
      );
    });
  }

  function placeJewel() {
    const mobile = viewport.width < 680;
    jewel.scale.setScalar(mobile ? 0.72 : 0.94);
    jewel.position.set(viewport.worldWidth * (mobile ? 0.29 : 0.31), viewport.worldHeight * 0.15, -1.4);
  }

  function renderStatic() {
    renderer.render(scene, camera);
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

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    document.body.classList.add('magic-scene-fallback');
    stop();
  });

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
    starField.rotation.z = elapsed * 0.0012;

    jewel.position.x = viewport.worldWidth * (viewport.width < 680 ? 0.29 : 0.31) + pointer.smoothX * 0.3;
    jewel.position.y = viewport.worldHeight * 0.15 - (scrollY / Math.max(1, viewport.height)) * viewport.worldHeight + Math.sin(elapsed * 0.62) * 0.22 + pointer.smoothY * 0.22;
    jewel.rotation.y = Math.sin(elapsed * 0.31) * 0.24 + pointer.smoothX * 0.22;
    jewel.rotation.x = Math.sin(elapsed * 0.42) * 0.14 - pointer.smoothY * 0.16;
    jewel.rotation.z = Math.sin(elapsed * 0.22) * 0.08;
    gem.rotation.y = Math.sin(elapsed * 0.46) * 0.12;
    innerGem.rotation.y = -elapsed * 0.18;
    orbitA.rotation.z += delta * 0.09;
    orbitB.rotation.y += delta * 0.07;
    satellite.rotation.y += delta * 0.6;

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
    else renderStatic();
  });

  measure();

  if (reducedMotion) {
    renderStatic();
  } else {
    start();
  }
})();