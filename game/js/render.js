// render.js — Three.js scene building: bright ice sheet, vivid house rings,
// sake town framing, granite stones, brush trail ribbon, sweep particles,
// smash burst, brooms and the dotted aim trajectory.

import * as THREE from 'three';
import { SHEET } from './physics.js';

export function createRendererAndScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x35202a);
  scene.fog = new THREE.FogExp2(0x59332a, 0.006);
  const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 260);
  camera.position.set(0, 19, -1);
  camera.lookAt(0, 0, -14);

  const sun = new THREE.DirectionalLight(0xffc38a, 3.2);
  sun.position.set(-24, 26, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -26; sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -34;
  sun.shadow.radius = 4; sun.shadow.bias = -0.0004;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xd8ecff, 0x6b4426, 1.15));
  for (const x of [-10.5, 10.5]) for (const z of [-20, -6, 8]) {
    const p = new THREE.PointLight(0xff9a3c, 26, 26, 1.7);
    p.position.set(x, 4, z);
    scene.add(p);
  }
  return { renderer, scene, camera };
}

// ---- procedural canvas textures -------------------------------------------
function makeCanvasTexture(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const iceMap = makeCanvasTexture(512, (ctx, s) => {
  const g = ctx.createLinearGradient(0, 0, s, s);
  g.addColorStop(0, '#f4fbff'); g.addColorStop(0.5, '#d9edf8'); g.addColorStop(1, '#eef8f4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 160; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.10 + Math.random() * 0.22})`;
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    const y = Math.random() * s;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(s * 0.3, y + 16 * (Math.random() - 0.5), s * 0.7, y + 16 * (Math.random() - 0.5), s, y);
    ctx.stroke();
  }
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.14)' : 'rgba(120,170,210,.10)';
    ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }
});
iceMap.colorSpace = THREE.SRGBColorSpace;
iceMap.repeat.set(2, 6);

const graniteMap = makeCanvasTexture(256, (ctx, s) => {
  ctx.fillStyle = '#8a929c'; ctx.fillRect(0, 0, s, s);
  const shades = ['#5d666f', '#aeb6bf', '#d6dbe0', '#454d56', '#efe9dc'];
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = shades[(Math.random() * shades.length) | 0];
    ctx.globalAlpha = 0.4 + Math.random() * 0.6;
    ctx.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
  ctx.globalAlpha = 1;
});
graniteMap.colorSpace = THREE.SRGBColorSpace;

const woodMap = makeCanvasTexture(256, (ctx, s) => {
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 4) {
    ctx.strokeStyle = `rgba(${50 + Math.random() * 50},${28 + Math.random() * 28},12,.55)`;
    ctx.beginPath(); ctx.moveTo(0, y);
    ctx.bezierCurveTo(s * 0.3, y + 5, s * 0.7, y - 5, s, y + 2);
    ctx.stroke();
  }
});
woodMap.colorSpace = THREE.SRGBColorSpace;

export const glowTexture = makeCanvasTexture(128, (ctx, s) => {
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,235,190,1)');
  g.addColorStop(0.35, 'rgba(255,165,75,.55)');
  g.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
});

// ---- ice sheet and house ----------------------------------------------------
export function buildIceSheet(scene) {
  const ice = new THREE.Mesh(
    new THREE.BoxGeometry(SHEET.width, 0.35, SHEET.length),
    new THREE.MeshPhysicalMaterial({
      map: iceMap, color: 0xffffff, roughness: 0.14, metalness: 0,
      clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.4,
    })
  );
  ice.position.set(0, -0.18, SHEET.centerZ);
  ice.receiveShadow = true;
  scene.add(ice);

  // Snow apron and warm town ground around the sheet.
  const snow = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 56),
    new THREE.MeshPhysicalMaterial({ color: 0xe6eff2, roughness: 0.6, clearcoat: 0.3 })
  );
  snow.rotation.x = -Math.PI / 2;
  snow.position.set(0, -0.38, -3);
  snow.receiveShadow = true;
  scene.add(snow);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshStandardMaterial({ color: 0x4a2e22, roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.5;
  scene.add(ground);

  // Wooden boards along both sides.
  const boardMat = new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.72 });
  for (const x of [-8.2, 8.2]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, SHEET.length + 1), boardMat);
    board.position.set(x, 0.32, SHEET.centerZ);
    board.castShadow = board.receiveShadow = true;
    scene.add(board);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(17.6, 1.0, 1.1), boardMat);
  back.position.set(0, 0.32, -23.6);
  back.castShadow = true;
  scene.add(back);
  return ice;
}

export function buildHouseRings(scene) {
  const rings = [
    [SHEET.houseRadius, 0x1e6fd9],       // vivid blue outer ring
    [3.55, 0xffffff],                    // white
    [2.0, 0xe03324],                     // vivid red
    [0.55, 0xffffff],                    // button
  ];
  rings.forEach(([radius, color], i) => {
    const ring = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 72),
      new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.02 + i * 0.012, SHEET.houseZ);
    ring.receiveShadow = true;
    scene.add(ring);
  });
  // Sheet lines: centre line, tee line, hog lines, hack.
  const line = (w, l, x, z, color = 0xffffff, opacity = 0.8) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, l),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.045, z);
    scene.add(m);
  };
  line(0.09, SHEET.length - 2, 0, SHEET.centerZ);
  line(SHEET.width, 0.12, 0, SHEET.houseZ, 0xe03324, 0.95);
  line(SHEET.width, 0.12, 0, SHEET.houseZ + 7.2);
  line(SHEET.width, 0.12, 0, SHEET.hackZ - 3.4);
  line(2.0, 0.3, 0, SHEET.hackZ, 0x2b190f, 0.95);
}

// ---- sake town framing --------------------------------------------------------
export function buildSakeTown(scene) {
  const tileMat = new THREE.MeshStandardMaterial({ color: 0x37312e, roughness: 0.55 });
  const plaster = new THREE.MeshStandardMaterial({ color: 0xf2e5c9, roughness: 0.92 });
  const timber = new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.8 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff9a3c, emissiveIntensity: 1.9 });
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff8c2e, emissiveIntensity: 2.6, roughness: 0.5 });

  function storehouse(x, z, ry, w, h) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 4.8), plaster);
    body.position.y = h / 2;
    body.castShadow = body.receiveShadow = true;
    g.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 2.0, 4), tileMat);
    roof.scale.z = 0.62; roof.position.y = h + 0.95; roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);
    for (let i = 0; i < 3; i++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.3), winMat);
      win.position.set(-w / 2 + 1.2 + (i * (w - 2.4)) / 2, h * 0.58, 2.46);
      g.add(win);
    }
    const noren = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x8e2f22, roughness: 0.9, side: THREE.DoubleSide })
    );
    noren.position.set(0, 1.6, 2.46);
    g.add(noren);
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    scene.add(g);
  }
  storehouse(-13.5, -19, 0.5, 7.5, 5.4);
  storehouse(13.5, -19, -0.5, 7.5, 5.4);
  storehouse(-14, -3, 0.55, 8, 4.6);
  storehouse(14, -3, -0.55, 8, 4.6);
  storehouse(-13.5, 12, 0.6, 7, 5.0);
  storehouse(13.5, 12, -0.6, 7, 5.0);

  // Sake barrels and paper lanterns along the boards.
  const hoopMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.45, metalness: 0.55 });
  function barrel(x, z, s = 1) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.72 * s, 0.72 * s, 1.45 * s, 24), timber);
    body.position.y = 0.73 * s;
    body.castShadow = body.receiveShadow = true;
    g.add(body);
    for (const y of [0.28, 0.78, 1.28]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.735 * s, 0.035 * s, 8, 32), hoopMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = y * s;
      g.add(hoop);
    }
    const lid = new THREE.Mesh(
      new THREE.CircleGeometry(0.68 * s, 24),
      new THREE.MeshStandardMaterial({ color: 0xf0dfba, roughness: 0.65 })
    );
    lid.rotation.x = -Math.PI / 2;
    lid.position.y = 1.46 * s;
    g.add(lid);
    g.position.set(x, 0, z);
    scene.add(g);
  }
  for (const [x, z] of [[-9.8, -22], [10, -21], [-10, -9], [10.2, 1], [-9.9, 6], [10, 14]]) {
    barrel(x, z, 0.95 + Math.random() * 0.3);
  }
  for (const x of [-10.2, 10.2]) for (const z of [-20, -6, 8]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 10), timber);
    pole.position.set(x, 1.8, z);
    pole.castShadow = true;
    scene.add(pole);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 18), lanternMat);
    lamp.scale.y = 1.22;
    lamp.position.set(x, 3.7, z);
    scene.add(lamp);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    glow.scale.set(4.8, 4.8, 1);
    glow.position.set(x, 3.7, z);
    scene.add(glow);
  }

  // Noren banners with calligraphy.
  function bannerTexture(text, color) {
    return makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = color; ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 92px Georgia';
      ctx.textAlign = 'center';
      [...text].forEach((ch, i) => ctx.fillText(ch, s / 2, 96 + i * 92));
      ctx.strokeStyle = 'rgba(255,240,200,.85)';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, s - 20, s - 20);
    });
  }
  for (const [x, z, text, color] of [
    [-10.4, -15, '酒藏', '#8e2f22'], [10.4, -15, '冰壺', '#274b73'],
    [-10.4, 3, 'CAVA', '#8e2f22'], [10.4, 3, '勝負', '#274b73'],
  ]) {
    const tex = bannerTexture(text, color);
    tex.colorSpace = THREE.SRGBColorSpace;
    const b = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 3.3),
      new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.85 })
    );
    b.position.set(x, 2.3, z);
    b.rotation.y = x < 0 ? 0.4 : -0.4;
    b.castShadow = true;
    scene.add(b);
  }

  // String lanterns sagging across the sheet.
  const beadGeo = new THREE.SphereGeometry(0.22, 12, 10);
  const wireMat = new THREE.LineBasicMaterial({ color: 0x2b190f, transparent: true, opacity: 0.7 });
  for (const z of [-22, -11, 0, 10]) {
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const x = -11.5 + t * 23;
      const y = 9.2 - Math.sin(t * Math.PI) * 1.6;
      pts.push(new THREE.Vector3(x, y, z));
      if (i % 2 === 0) {
        const bead = new THREE.Mesh(beadGeo, lanternMat);
        bead.scale.y = 1.25;
        bead.position.set(x, y - 0.3, z);
        scene.add(bead);
      }
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  }

  // Dusk sky, moon, rooftops and mountains behind the house.
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(120, 32, 18),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vP; void main(){vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `varying vec3 vP; void main(){float h=normalize(vP).y;
        vec3 top=vec3(.13,.10,.26); vec3 mid=vec3(.50,.24,.28); vec3 low=vec3(1.0,.60,.30);
        vec3 c=h>.28?mix(mid,top,smoothstep(.28,.85,h)):mix(low,mid,smoothstep(-.05,.28,h));
        gl_FragColor=vec4(c,1.0);}`,
    })
  );
  scene.add(sky);
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(3.6, 40),
    new THREE.MeshBasicMaterial({ color: 0xfff0c8, fog: false })
  );
  moon.position.set(28, 34, -88);
  scene.add(moon);
  const mMat = new THREE.MeshStandardMaterial({ color: 0x45304a, roughness: 1 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.8 });
  for (const [x, z, h, r] of [[-36, -62, 18, 24], [-8, -68, 24, 29], [22, -64, 16, 22], [46, -60, 13, 17]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mMat);
    m.position.set(x, h / 2 - 1, z);
    scene.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.34, h * 0.34, 7), capMat);
    cap.position.set(x, h - h * 0.17 - 1, z);
    scene.add(cap);
  }
}

// ---- stones -------------------------------------------------------------------
const graniteMat = new THREE.MeshPhysicalMaterial({
  map: graniteMap, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.22, envMapIntensity: 1.1,
});
const contactShadowMat = new THREE.MeshBasicMaterial({
  color: 0x10202c, transparent: true, opacity: 0.4, depthWrite: false,
});

export function makeStoneMesh(team) {
  const group = new THREE.Group();
  group.scale.setScalar(1.46); // stone radius about 0.7 world units
  const profile = [
    [0, 0], [0.34, 0], [0.46, 0.10], [0.48, 0.28],
    [0.42, 0.44], [0.28, 0.52], [0, 0.54],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), graniteMat);
  body.castShadow = body.receiveShadow = true;
  group.add(body);
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.49, 0.17, 64, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: team === 'cat' ? 0xe03324 : 0x1e6fd9, roughness: 0.22, clearcoat: 0.95,
    })
  );
  band.position.y = 0.28;
  band.castShadow = true;
  group.add(band);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.31, 0.09, 32),
    new THREE.MeshStandardMaterial({ color: team === 'cat' ? 0xffd9c9 : 0xd7ecff, roughness: 0.35 })
  );
  cap.position.y = 0.56;
  cap.castShadow = true;
  group.add(cap);
  const brass = new THREE.MeshStandardMaterial({ color: 0xc79a55, roughness: 0.26, metalness: 0.88 });
  for (const x of [-0.14, 0.14]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10), brass);
    post.position.set(x, 0.70, 0);
    post.castShadow = true;
    group.add(post);
  }
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 12), brass);
  grip.rotation.z = Math.PI / 2;
  grip.position.y = 0.83;
  grip.castShadow = true;
  group.add(grip);
  const contact = new THREE.Mesh(new THREE.CircleGeometry(0.58, 32), contactShadowMat);
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.02;
  group.add(contact);
  return group;
}

export function addSmashGlow(stoneMesh) {
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, color: 0xff5a32, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  glow.scale.set(2.6, 2.6, 1);
  glow.position.y = 0.42;
  stoneMesh.add(glow);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.05, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0xff7a3c, transparent: true, opacity: 0.95 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.14;
  stoneMesh.add(ring);
  return { glow, ring };
}

// ---- brush trail ribbon ---------------------------------------------------------
export function createBrushTrail(scene) {
  const maxPoints = 240;
  const positions = new Float32Array(maxPoints * 2 * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const index = [];
  for (let i = 0; i < maxPoints - 1; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geo.setIndex(index);
  const ribbon = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color: 0xff8c1a, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide,
  }));
  ribbon.frustumCulled = false;
  scene.add(ribbon);

  // Bold centre streak over the ribbon so the trail reads at thumbnail size.
  const streakGeo = new THREE.BufferGeometry();
  const streak = new THREE.Line(streakGeo, new THREE.LineBasicMaterial({
    color: 0xffd166, transparent: true, opacity: 0.95,
  }));
  streak.frustumCulled = false;
  scene.add(streak);

  function updateBrushTrail(points) {
    const n = Math.min(points.length, maxPoints);
    for (let i = 0; i < n; i++) {
      const p = points[i];
      const q = points[Math.min(i + 1, n - 1)];
      const dx = q.x - p.x, dz = q.z - p.z;
      const len = Math.hypot(dx, dz) || 1;
      const px = (-dz / len) * 0.55, pz = (dx / len) * 0.55;
      positions.set([p.x - px, 0.055, p.z - pz, p.x + px, 0.055, p.z + pz], i * 6);
    }
    geo.attributes.position.needsUpdate = true;
    geo.setDrawRange(0, Math.max(0, (n - 1) * 6));
    streakGeo.setFromPoints(points.map((p) => new THREE.Vector3(p.x, 0.07, p.z)));
  }
  return { updateBrushTrail };
}

// ---- sweep particles --------------------------------------------------------------
export function createSweepParticles(scene) {
  const count = 700;
  const pos = new Float32Array(count * 3).fill(-999);
  const vel = new Float32Array(count * 3);
  const life = new Float32Array(count);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffffff, size: 0.24, transparent: true, opacity: 0.95, depthWrite: false,
  }));
  points.frustumCulled = false;
  scene.add(points);
  let cursor = 0;

  function spawnSweepParticles(x, z, n = 26, spread = 1) {
    for (let k = 0; k < n; k++) {
      const i = cursor;
      cursor = (cursor + 1) % count;
      pos[i * 3] = x + (Math.random() - 0.5) * 1.5 * spread;
      pos[i * 3 + 1] = 0.12 + Math.random() * 0.5;
      pos[i * 3 + 2] = z + (Math.random() - 0.5) * 1.1 * spread;
      vel[i * 3] = (Math.random() - 0.5) * 3.4;
      vel[i * 3 + 1] = 1.2 + Math.random() * 2.6;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 3.4 - 1.2;
      life[i] = 0.55 + Math.random() * 0.5;
    }
    geo.attributes.position.needsUpdate = true;
  }
  function stepSweepParticles(dt) {
    for (let i = 0; i < count; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      vel[i * 3 + 1] -= 7.5 * dt;
      pos[i * 3] += vel[i * 3] * dt;
      pos[i * 3 + 1] = Math.max(0.05, pos[i * 3 + 1] + vel[i * 3 + 1] * dt);
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      if (life[i] <= 0) pos[i * 3 + 1] = -999;
    }
    geo.attributes.position.needsUpdate = true;
  }
  return { spawnSweepParticles, stepSweepParticles };
}

// ---- smash burst and shockwave ------------------------------------------------------
export function createSmashBurst(scene) {
  const count = 320;
  const pos = new Float32Array(count * 3).fill(-999);
  const vel = [];
  for (let i = 0; i < count; i++) vel.push(new THREE.Vector3());
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffc27a, size: 0.3, transparent: true, opacity: 0, depthWrite: false,
  }));
  points.frustumCulled = false;
  points.visible = false;
  scene.add(points);
  const shockwave = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.09, 10, 64),
    new THREE.MeshBasicMaterial({ color: 0xff8a3c, transparent: true, opacity: 0, depthWrite: false })
  );
  shockwave.rotation.x = Math.PI / 2;
  shockwave.position.y = 0.12;
  shockwave.visible = false;
  scene.add(shockwave);
  let life = 0;

  function triggerSmashBurst(x, z, power = 1) {
    for (let i = 0; i < count; i++) {
      pos[i * 3] = x; pos[i * 3 + 1] = 0.5; pos[i * 3 + 2] = z;
      const a = Math.random() * Math.PI * 2;
      const sp = (2.5 + Math.random() * 8) * power;
      vel[i].set(Math.cos(a) * sp, 3 + Math.random() * 6 * power, Math.sin(a) * sp);
    }
    geo.attributes.position.needsUpdate = true;
    life = 1;
    points.visible = true;
    points.material.opacity = 1;
    shockwave.position.x = x;
    shockwave.position.z = z;
    shockwave.scale.setScalar(0.6);
    shockwave.visible = true;
    shockwave.material.opacity = 0.95;
  }
  function stepSmashBurst(dt) {
    if (life <= 0) return;
    life -= dt * 1.15;
    for (let i = 0; i < count; i++) {
      vel[i].y -= 12 * dt;
      pos[i * 3] += vel[i].x * dt;
      pos[i * 3 + 1] = Math.max(0.06, pos[i * 3 + 1] + vel[i].y * dt);
      pos[i * 3 + 2] += vel[i].z * dt;
    }
    geo.attributes.position.needsUpdate = true;
    points.material.opacity = Math.max(0, life);
    shockwave.scale.addScalar(dt * 9);
    shockwave.material.opacity = Math.max(0, life * 0.95);
    if (life <= 0) { points.visible = false; shockwave.visible = false; }
  }
  // Freeze the burst mid-explosion for staged screenshots.
  function freezeSmashBurstAt(x, z, power = 1) {
    triggerSmashBurst(x, z, power);
    for (let i = 0; i < 14; i++) stepSmashBurst(0.016);
    life = 0.85;
    points.material.opacity = 0.95;
    shockwave.material.opacity = 0.9;
  }
  return { triggerSmashBurst, stepSmashBurst, freezeSmashBurstAt };
}

// ---- brooms ---------------------------------------------------------------------------
export function createBroom(scene, team) {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 3.6, 10),
    new THREE.MeshStandardMaterial({ color: 0x9a6a38, roughness: 0.6 })
  );
  handle.position.y = 1.8;
  handle.castShadow = true;
  g.add(handle);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.22, 0.42),
    new THREE.MeshStandardMaterial({ color: team === 'cat' ? 0xe03324 : 0x1e6fd9, roughness: 0.5 })
  );
  head.position.y = 0.14;
  head.castShadow = true;
  g.add(head);
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.1, 0.46),
    new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.9 })
  );
  pad.position.y = 0.04;
  g.add(pad);
  scene.add(g);
  return g;
}

// ---- aim trajectory guide ---------------------------------------------------------------
export function createAimGuide(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const dotGeo = new THREE.SphereGeometry(0.17, 14, 10);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95 });
  const dots = [];
  for (let i = 0; i < 34; i++) {
    const d = new THREE.Mesh(dotGeo, dotMat);
    d.scale.y = 0.45;
    group.add(d);
    dots.push(d);
  }
  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.4, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95 })
  );
  arrow.rotation.x = -Math.PI / 2;
  group.add(arrow);
  // Target ring where the stone is predicted to stop.
  const targetRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.09, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95 })
  );
  targetRing.rotation.x = Math.PI / 2;
  targetRing.position.y = 0.09;
  group.add(targetRing);

  function updateAimGuide(angle, power, curl, smashArmed) {
    const color = smashArmed ? 0xff5a32 : 0xffd166;
    dotMat.color.set(color);
    arrow.material.color.set(color);
    targetRing.material.color.set(color);
    // Simulate the throw with the same friction and curl as the physics.
    let x = 0, z = SHEET.hackZ;
    let vx = Math.sin(angle) * (4.2 + power * 5.2);
    let vz = -Math.cos(angle) * (4.2 + power * 5.2);
    const path = [];
    for (let step = 0; step < 420; step++) {
      const speed = Math.hypot(vx, vz);
      if (speed < 0.25) break;
      vx += 0.34 * curl * Math.min(1, speed / 5) * 0.016;
      const drop = Math.max(0, speed - 1.28 * 0.016);
      vx *= drop / speed; vz *= drop / speed;
      x += vx * 0.016; z += vz * 0.016;
      if (step % 9 === 0) path.push([x, z]);
    }
    dots.forEach((d, i) => {
      const p = path[i];
      d.visible = !!p;
      if (p) d.position.set(p[0], 0.09, p[1]);
    });
    const end = path[path.length - 1] || [0, SHEET.houseZ];
    targetRing.position.x = end[0];
    targetRing.position.z = end[1];
    const prev = path[path.length - 3] || [0, SHEET.hackZ];
    arrow.position.set(end[0], 0.12, end[1] - 1.1);
    arrow.rotation.z = 0;
  }
  return { group, updateAimGuide };
}
