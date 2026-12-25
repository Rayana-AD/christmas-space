import * as THREE from 'three';
import { FIR_TREES, SLED_FINISH, SLED_PATH, SLED_START, SLED_STARS, SNOW_PILES, terrainHeight } from './layout.js';
import { createSled, mesh, std } from './props.js';
import { createMagicCircle } from './fx.js';

function snowPile(radius = 1.1) {
  const pile = new THREE.Group();
  const snow = std('#f4f8ff', { roughness: 0.96 });
  pile.add(mesh(new THREE.SphereGeometry(radius, 14, 12), snow, 0, radius * 0.28, 0));
  pile.add(mesh(new THREE.SphereGeometry(radius * 0.62, 12, 10), snow, radius * 0.38, radius * 0.22, radius * 0.12));
  pile.add(mesh(new THREE.SphereGeometry(radius * 0.5, 12, 10), snow, -radius * 0.34, radius * 0.18, -radius * 0.16));
  pile.scale.y = 0.62;
  return pile;
}

function paintStarryNightTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  const glow = ctx.createRadialGradient(128, 128, 8, 128, 128, 118);
  glow.addColorStop(0, 'rgba(255, 248, 210, 0.98)');
  glow.addColorStop(0.18, 'rgba(255, 214, 92, 0.92)');
  glow.addColorStop(0.42, 'rgba(255, 196, 74, 0.38)');
  glow.addColorStop(0.7, 'rgba(168, 204, 255, 0.16)');
  glow.addColorStop(1, 'rgba(120, 160, 230, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.translate(128, 128);
  for (let ring = 0; ring < 5; ring += 1) {
    ctx.beginPath();
    const radius = 28 + ring * 14;
    for (let a = 0; a <= Math.PI * 2.15; a += 0.08) {
      const wobble = Math.sin(a * 3 + ring) * (3.2 + ring * 0.6);
      const x = Math.cos(a + ring * 0.35) * (radius + wobble);
      const y = Math.sin(a + ring * 0.35) * (radius + wobble) * 0.92;
      if (a === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ring % 2 === 0 ? 'rgba(255, 226, 130, 0.78)' : 'rgba(186, 214, 255, 0.62)';
    ctx.lineWidth = 5.5 - ring * 0.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 16, Math.sin(angle) * 16);
    ctx.lineTo(Math.cos(angle) * (46 + (i % 3) * 8), Math.sin(angle) * (46 + (i % 3) * 8));
    ctx.strokeStyle = 'rgba(255, 244, 196, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createStarryNightStar() {
  const group = new THREE.Group();
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: paintStarryNightTexture(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  sprite.scale.set(2.35, 2.35, 1);
  group.add(sprite);

  const core = mesh(
    new THREE.SphereGeometry(0.2, 16, 14),
    new THREE.MeshStandardMaterial({
      color: 0xfff6c8,
      emissive: 0xffd15a,
      emissiveIntensity: 2.6,
      roughness: 0.28
    })
  );
  group.add(core);

  const halo = mesh(
    new THREE.TorusGeometry(0.48, 0.028, 8, 36),
    new THREE.MeshStandardMaterial({
      color: 0xffe7a3,
      emissive: 0xffd36a,
      emissiveIntensity: 1.8,
      transparent: true,
      opacity: 0.9
    }),
    0,
    0,
    0
  );
  halo.rotation.x = Math.PI / 2.4;
  group.add(halo);

  const swirl = mesh(
    new THREE.TorusGeometry(0.72, 0.02, 8, 40),
    new THREE.MeshStandardMaterial({
      color: 0xd7e6ff,
      emissive: 0x9ec4ff,
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.78
    }),
    0,
    0,
    0
  );
  swirl.rotation.x = Math.PI / 1.85;
  swirl.rotation.z = 0.55;
  group.add(swirl);

  const glow = new THREE.PointLight(0xffe08a, 1.8, 6.2, 2);
  group.add(glow);
  group.userData.halo = halo;
  group.userData.swirl = swirl;
  group.userData.sprite = sprite;
  return group;
}

function addPackedTrail(group) {
  const samples = [];
  for (let i = 0; i < SLED_PATH.length - 1; i += 1) {
    const a = SLED_PATH[i];
    const b = SLED_PATH[i + 1];
    const steps = 10;
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      samples.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    }
  }
  samples.push(SLED_PATH[SLED_PATH.length - 1]);

  const positions = [];
  const indices = [];
  const width = 0.92;
  samples.forEach((point, index) => {
    const prev = samples[Math.max(0, index - 1)];
    const next = samples[Math.min(samples.length - 1, index + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const y = terrainHeight(point.x, point.z) + 0.035;
    positions.push(point.x + nx * width, y, point.z + nz * width);
    positions.push(point.x - nx * width, y, point.z - nz * width);
    if (index < samples.length - 1) {
      const i = index * 2;
      indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const trail = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      color: 0xd5e4f6,
      roughness: 0.92,
      transparent: true,
      opacity: 0.72
    })
  );
  group.add(trail);
}

function fir(scale = 1) {
  const tree = new THREE.Group();
  tree.add(mesh(new THREE.CylinderGeometry(0.12 * scale, 0.16 * scale, 0.7 * scale, 8), std('#5a3824'), 0, 0.35 * scale, 0));
  [0.9, 1.45, 1.95].forEach((y, index) => {
    tree.add(mesh(
      new THREE.ConeGeometry((1.15 - index * 0.22) * scale, 1.05 * scale, 10),
      std(index % 2 ? '#1d4a30' : '#245c38', { roughness: 0.86 }),
      0,
      y * scale,
      0
    ));
    tree.add(mesh(
      new THREE.ConeGeometry((0.8 - index * 0.16) * scale, 0.28 * scale, 10),
      std('#f4f8ff', { roughness: 0.95 }),
      0,
      (y + 0.28) * scale,
      0
    ));
  });
  return tree;
}

export function createAlpineCourse(scene) {
  const group = new THREE.Group();
  const slopeGeo = new THREE.PlaneGeometry(28, 42, 28, 42);
  const slopePos = slopeGeo.attributes.position;
  for (let i = 0; i < slopePos.count; i += 1) {
    const x = slopePos.getX(i);
    const z = slopePos.getY(i) * -1 - 33;
    slopePos.setZ(i, terrainHeight(x, z));
  }
  slopeGeo.computeVertexNormals();
  const slope = mesh(slopeGeo, std('#eaf2ff', { roughness: 0.95 }), 0, 0, -33);
  slope.rotation.x = -Math.PI / 2;
  group.add(slope);

  FIR_TREES.forEach((item, index) => {
    const tree = fir(1.22 + (index % 3) * 0.14);
    tree.position.set(item.x, terrainHeight(item.x, item.z), item.z);
    group.add(tree);
  });

  [[-8, -20], [8.5, -21], [-9, -29], [9.2, -32], [-8.4, -40], [8.8, -43], [-7.5, -48], [7.6, -50]].forEach(([x, z], index) => {
    const tree = fir(1.4 + (index % 2) * 0.2);
    tree.position.set(x, terrainHeight(x, z), z);
    group.add(tree);
  });

  addPackedTrail(group);

  SNOW_PILES.forEach((pile) => {
    const mound = snowPile(pile.r);
    mound.position.set(pile.x, terrainHeight(pile.x, pile.z), pile.z);
    group.add(mound);
  });

  const trailPositions = new Float32Array(120 * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  const trail = new THREE.Line(
    trailGeo,
    new THREE.LineBasicMaterial({ color: 0xd7e6ff, transparent: true, opacity: 0.88 })
  );
  group.add(trail);
  const trailPoints = [];

  const sprayCount = 90;
  const sprayPositions = new Float32Array(sprayCount * 3);
  const sprayLife = new Float32Array(sprayCount);
  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPositions, 3));
  const spray = new THREE.Points(
    sprayGeo,
    new THREE.PointsMaterial({ color: 0xf4f8ff, size: 0.24, transparent: true, opacity: 0.9, depthWrite: false })
  );
  group.add(spray);

  const streakCount = 48;
  const streakPositions = new Float32Array(streakCount * 3);
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPositions, 3));
  const streaks = new THREE.Points(
    streakGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, transparent: true, opacity: 0.0, depthWrite: false })
  );
  group.add(streaks);
  for (let i = 0; i < streakCount; i += 1) {
    streakPositions[i * 3] = (Math.random() - 0.5) * 8;
    streakPositions[i * 3 + 1] = 0.6 + Math.random() * 2.2;
    streakPositions[i * 3 + 2] = -Math.random() * 10;
  }

  const startY = terrainHeight(SLED_START.x, SLED_START.z);
  const startGate = mesh(new THREE.TorusGeometry(1.3, 0.06, 8, 20, Math.PI), std('#e8c27a', { emissive: 0xc9a36a, emissiveIntensity: 0.6 }), SLED_START.x, startY + 1.3, SLED_START.z + 1.8);
  group.add(startGate);
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 80;
  const signCtx = signCanvas.getContext('2d');
  signCtx.fillStyle = '#8d2430';
  signCtx.fillRect(0, 0, 256, 80);
  signCtx.fillStyle = '#ffe7a3';
  signCtx.font = 'bold 36px serif';
  signCtx.textAlign = 'center';
  signCtx.fillText('双人雪橇', 128, 52);
  const signMap = new THREE.CanvasTexture(signCanvas);
  signMap.colorSpace = THREE.SRGBColorSpace;
  const sign = mesh(
    new THREE.PlaneGeometry(1.7, 0.52),
    new THREE.MeshStandardMaterial({ map: signMap, emissive: 0x5a1820, emissiveIntensity: 0.25, roughness: 0.6 }),
    SLED_START.x + 2.35,
    startY + 1.95,
    SLED_START.z + 0.15
  );
  group.add(sign);
  const post = mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 8), std('#6a4330'), SLED_START.x + 2.35, startY + 0.85, SLED_START.z + 0.15);
  group.add(post);
  const sledLight = new THREE.PointLight(0xffd27a, 1.6, 8, 2);
  sledLight.position.set(SLED_START.x, startY + 1.6, SLED_START.z);
  group.add(sledLight);
  const finish = createMagicCircle(0xffe7a3);
  finish.position.set(SLED_FINISH.x, terrainHeight(SLED_FINISH.x, SLED_FINISH.z), SLED_FINISH.z);
  group.add(finish);

  const sled = createSled();
  sled.position.set(SLED_START.x, startY, SLED_START.z);
  group.add(sled);

  const stars = SLED_STARS.map((spot) => {
    const star = createStarryNightStar();
    star.position.set(spot.x, terrainHeight(spot.x, spot.z) + 1.05, spot.z);
    group.add(star);
    return { ...spot, mesh: star };
  });

  const returnPortal = createMagicCircle(0x9ec4ff);
  returnPortal.position.set(0, 0, -7.5);
  group.add(returnPortal);

  scene.add(group);
  return {
    group,
    sled,
    stars,
    returnPortal,
    pushTrail(x, z) {
      trailPoints.push({ x, z });
      if (trailPoints.length > 120) trailPoints.shift();
      trailPoints.forEach((point, index) => {
        trailPositions[index * 3] = point.x;
        trailPositions[index * 3 + 1] = terrainHeight(point.x, point.z) + 0.05;
        trailPositions[index * 3 + 2] = point.z;
      });
      trailGeo.setDrawRange(0, trailPoints.length);
      trailGeo.attributes.position.needsUpdate = true;
    },
    tickMotion(dt, sled, riding) {
      const speed = Math.abs(sled?.speed || 0);
      const yaw = sled?.yaw || 0;
      spray.material.opacity = riding ? Math.min(0.95, 0.25 + speed * 0.12) : 0.0;
      streaks.material.opacity = riding ? Math.min(0.7, speed * 0.1) : 0.0;
      for (let i = 0; i < sprayCount; i += 1) {
        sprayLife[i] -= dt;
        if (riding && speed > 0.4 && sprayLife[i] <= 0) {
          sprayLife[i] = 0.28 + Math.random() * 0.25;
          sprayPositions[i * 3] = sled.x + (Math.random() - 0.5) * 0.7;
          sprayPositions[i * 3 + 1] = terrainHeight(sled.x, sled.z) + 0.08;
          sprayPositions[i * 3 + 2] = sled.z + 0.55;
        } else {
          sprayPositions[i * 3] += Math.sin(yaw) * dt * 0.4;
          sprayPositions[i * 3 + 1] += dt * 0.55;
          sprayPositions[i * 3 + 2] += dt * (1.4 + speed * 0.35);
        }
      }
      sprayGeo.attributes.position.needsUpdate = true;
      if (riding) {
        for (let i = 0; i < streakCount; i += 1) {
          streakPositions[i * 3 + 2] += dt * (8 + speed * 3.2);
          if (streakPositions[i * 3 + 2] > 2) {
            streakPositions[i * 3] = sled.x + (Math.random() - 0.5) * 7;
            streakPositions[i * 3 + 1] = terrainHeight(sled.x, sled.z) + 0.5 + Math.random() * 2.1;
            streakPositions[i * 3 + 2] = sled.z - 8 - Math.random() * 4;
          }
        }
        streakGeo.attributes.position.needsUpdate = true;
      }
    }
  };
}
