import * as THREE from 'three';
import { plasterTexture, rugTexture, snowTexture, woodFloorTexture } from './textures.js';
import { COURSE_TREES, POUFS, WALL_STEPS, pushOutOfPoufs, terrainHeight } from './layout.js';
import {
  box,
  createArmchair,
  createCandle,
  createChandelier,
  createChristmasTree,
  createFireplace,
  createGift,
  createFramedArt,
  createLamp,
  createPouf,
  createSofa,
  createWoodenHorse,
  createWreath,
  cyl,
  mesh,
  setTreeLit,
  std
} from './props.js';

export const ROOM = {
  minX: -7.4,
  maxX: 7.4,
  minZ: -5.7,
  maxZ: 5.8
};

export const COLLIDERS = [
  { minX: -7.6, maxX: -5.1, minZ: -2.3, maxZ: 0.3 },
  { minX: -1.6, maxX: 1.6, minZ: 1.55, maxZ: 2.75 },
  { minX: -0.9, maxX: 0.9, minZ: -4.9, maxZ: -3.3 },
  { minX: 5.15, maxX: 6.45, minZ: -4.85, maxZ: -3.75, horse: true },
  { minX: -0.7, maxX: 0.7, minZ: -0.7, maxZ: 0.7 },
  { minX: -6.7, maxX: -5.4, minZ: 1.5, maxZ: 2.7 },
  { minX: 6.95, maxX: 7.55, minZ: 2.15, maxZ: 3.85 }
];

function createStarryNightTexture(hero = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = hero ? 128 : 64;
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const mid = size / 2;
  ctx.clearRect(0, 0, size, size);
  const glow = ctx.createRadialGradient(mid, mid, 1, mid, mid, mid - 1);
  glow.addColorStop(0, 'rgba(255, 250, 220, 1)');
  glow.addColorStop(0.16, 'rgba(255, 214, 96, 0.95)');
  glow.addColorStop(0.38, 'rgba(255, 196, 78, 0.42)');
  glow.addColorStop(0.68, 'rgba(164, 198, 255, 0.18)');
  glow.addColorStop(1, 'rgba(120, 160, 230, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  if (hero) {
    ctx.save();
    ctx.translate(mid, mid);
    for (let ring = 0; ring < 4; ring += 1) {
      ctx.beginPath();
      const radius = 16 + ring * 10;
      for (let a = 0; a <= Math.PI * 2.1; a += 0.1) {
        const wobble = Math.sin(a * 3 + ring) * (2.2 + ring * 0.4);
        const x = Math.cos(a + ring * 0.4) * (radius + wobble);
        const y = Math.sin(a + ring * 0.4) * (radius + wobble) * 0.9;
        if (a === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = ring % 2 === 0 ? 'rgba(255, 226, 130, 0.8)' : 'rgba(186, 214, 255, 0.62)';
      ctx.lineWidth = 3.4 - ring * 0.4;
      ctx.stroke();
    }
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createStarField(count, size, map, yBoost = 6) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const r = 48 + Math.random() * 30;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.48;
    positions[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
    positions[i * 3 + 1] = Math.cos(phi) * r * 0.7 + yBoost;
    positions[i * 3 + 2] = -18 - Math.random() * 28;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0xfff1c2,
      map,
      size,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
}

function createStars() {
  const group = new THREE.Group();
  group.add(createStarField(760, 1.15, createStarryNightTexture(false)));
  group.add(createStarField(90, 2.6, createStarryNightTexture(true), 7));
  const heroMap = createStarryNightTexture(true);
  for (let i = 0; i < 14; i += 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: heroMap,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    const r = 42 + Math.random() * 18;
    const theta = Math.random() * Math.PI * 2;
    const phi = 0.12 + Math.random() * 0.38;
    sprite.position.set(
      Math.cos(theta) * Math.sin(phi) * r,
      Math.cos(phi) * r * 0.72 + 8,
      -16 - Math.random() * 26
    );
    const scale = 2.8 + Math.random() * 2.4;
    sprite.scale.set(scale, scale, 1);
    group.add(sprite);
  }
  return group;
}

function createSnowflakeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);
  ctx.translate(32, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const x = Math.cos(angle) * 12;
    const y = Math.sin(angle) * 12;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 244, 255, 0.98)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * 27, Math.sin(angle) * 27);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 13, Math.sin(angle) * 13);
    ctx.lineTo(Math.cos(angle + 0.5) * 20, Math.sin(angle + 0.5) * 20);
    ctx.moveTo(Math.cos(angle) * 13, Math.sin(angle) * 13);
    ctx.lineTo(Math.cos(angle - 0.5) * 20, Math.sin(angle - 0.5) * 20);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createOvalFlakeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);
  ctx.translate(32, 32);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
  glow.addColorStop(0, 'rgba(255,255,255,0.98)');
  glow.addColorStop(0.55, 'rgba(236, 246, 255, 0.9)');
  glow.addColorStop(1, 'rgba(220, 236, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 22, 0.2, 0, Math.PI * 2);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createFlakeCloud(count, map, size) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 40;
    positions[i * 3 + 1] = Math.random() * 16;
    positions[i * 3 + 2] = -7 - Math.random() * 48;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const snow = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0xffffff,
      map,
      size,
      transparent: true,
      opacity: 0.92,
      alphaTest: 0.12,
      depthWrite: false
    })
  );
  snow.userData.positions = positions;
  return snow;
}

function createSnowfall() {
  const group = new THREE.Group();
  const hex = createFlakeCloud(620, createSnowflakeTexture(), 0.32);
  const oval = createFlakeCloud(280, createOvalFlakeTexture(), 0.22);
  group.add(hex);
  group.add(oval);
  group.userData.clouds = [hex, oval];
  return group;
}

function createWindowWall(wallMat, woodMat) {
  const group = new THREE.Group();
  group.add(box(5.1, 4.4, 0.28, wallMat, -5.45, 2.2, -6.5));
  group.add(box(5.1, 4.4, 0.28, wallMat, 5.45, 2.2, -6.5));
  group.add(box(5.8, 0.85, 0.28, wallMat, 0, 0.42, -6.5));
  group.add(box(5.8, 0.7, 0.28, wallMat, 0, 4.05, -6.5));

  group.add(box(6.3, 0.12, 0.18, woodMat, 0, 3.68, -6.34));
  group.add(box(6.3, 0.12, 0.18, woodMat, 0, 0.88, -6.34));
  group.add(box(0.12, 2.92, 0.18, woodMat, -3.08, 2.28, -6.34));
  group.add(box(0.12, 2.92, 0.18, woodMat, 3.08, 2.28, -6.34));
  group.add(box(0.08, 2.76, 0.1, woodMat, 0, 2.28, -6.34));
  group.add(box(6.1, 0.08, 0.1, woodMat, 0, 2.28, -6.34));

  const glass = mesh(
    new THREE.PlaneGeometry(6.0, 2.76),
    new THREE.MeshPhysicalMaterial({
      color: 0xb9d4ff,
      transparent: true,
      opacity: 0.12,
      roughness: 0.05,
      metalness: 0,
      transmission: 0.6,
      thickness: 0.1
    }),
    0,
    2.28,
    -6.36
  );
  glass.castShadow = false;
  group.add(glass);

  const curtainMat = std('#8d2430', { roughness: 0.85, side: THREE.DoubleSide });
  const leftCurtain = mesh(new THREE.PlaneGeometry(1.05, 2.95), curtainMat, -3.55, 2.22, -6.28);
  const rightCurtain = mesh(new THREE.PlaneGeometry(1.05, 2.95), curtainMat, 3.55, 2.22, -6.28);
  group.add(leftCurtain, rightCurtain);
  return group;
}

export function createWorld(scene) {
  const wood = std('#ffffff', { map: woodFloorTexture(), roughness: 0.7 });
  const wall = std('#ffffff', { map: plasterTexture(), roughness: 0.92 });
  const woodTrim = std('#7a4a2c', { roughness: 0.6 });

  const floor = mesh(new THREE.PlaneGeometry(16, 13), wood);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ceiling = mesh(new THREE.PlaneGeometry(16, 13), std('#f6ead8', { roughness: 0.95 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.4;
  scene.add(ceiling);

  scene.add(box(0.28, 4.4, 13, wall, -8, 2.2, 0));
  scene.add(box(0.28, 4.4, 13, wall, 8, 2.2, 0));
  scene.add(box(16, 4.4, 0.28, wall, 0, 2.2, 6.5));
  scene.add(createWindowWall(wall, woodTrim));

  for (let i = -3; i <= 3; i += 1) {
    scene.add(box(0.16, 0.18, 13, woodTrim, i * 2.2, 4.28, 0));
  }

  const rug = mesh(new THREE.CircleGeometry(2.3, 32), std('#ffffff', { map: rugTexture(), roughness: 0.9 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.02, 0.2);
  scene.add(rug);

  const fireplace = createFireplace();
  fireplace.position.set(-6.55, 0, -1.0);
  fireplace.rotation.y = Math.PI / 2;
  scene.add(fireplace);

  const sofa = createSofa();
  sofa.position.set(0, 0, 2.15);
  scene.add(sofa);

  scene.add(box(1.3, 0.12, 0.7, woodTrim, 0, 0.42, 0.15));
  scene.add(cyl(0.08, 0.08, 0.36, woodTrim, -0.45, 0.18, -0.1, 8));
  scene.add(cyl(0.08, 0.08, 0.36, woodTrim, 0.45, 0.18, -0.1, 8));
  scene.add(cyl(0.08, 0.08, 0.36, woodTrim, -0.45, 0.18, 0.4, 8));
  scene.add(cyl(0.08, 0.08, 0.36, woodTrim, 0.45, 0.18, 0.4, 8));

  const indoorTree = createChristmasTree({ scale: 0.92 });
  indoorTree.position.set(0, 0, -4.15);
  setTreeLit(indoorTree, false);
  scene.add(indoorTree);

  const armchair = createArmchair();
  armchair.position.set(-6.05, 0, 2.1);
  armchair.rotation.y = Math.PI / 2.4;
  scene.add(armchair);
  POUFS.forEach((pouf) => scene.add(createPouf(pouf.x, pouf.z)));

  const throwBlanket = mesh(
    new THREE.BoxGeometry(1.3, 0.08, 0.7),
    std('#c9a36a', { roughness: 0.9 }),
    0.7,
    0.78,
    2.15
  );
  scene.add(throwBlanket);
  scene.add(box(0.42, 0.16, 0.28, std('#f0e2c4', { roughness: 0.85 }), -0.85, 0.78, 2.2));
  scene.add(box(0.38, 0.14, 0.26, std('#d9b48a', { roughness: 0.85 }), 0.15, 0.76, 2.28));

  const sideRug = mesh(new THREE.CircleGeometry(1.15, 24), std('#7a3034', { roughness: 0.92 }));
  sideRug.rotation.x = -Math.PI / 2;
  sideRug.position.set(-5.3, 0.025, 1.7);
  scene.add(sideRug);

  scene.add(box(0.7, 0.08, 0.46, woodTrim, 0, 0.5, 0.15));
  scene.add(cyl(0.07, 0.06, 0.1, std('#f4efe6'), -0.18, 0.58, 0.12, 10));
  scene.add(cyl(0.07, 0.06, 0.1, std('#f4efe6'), 0.16, 0.58, 0.2, 10));

  const candles = [
    createCandle(-6.95, 2.36, -0.55),
    createCandle(-6.95, 2.36, -1.45),
    createCandle(0.0, 0.5, 0.15),
    createCandle(6.38, 0.86, 3.54)
  ];
  candles.forEach((candle) => scene.add(candle));

  scene.add(box(0.92, 0.12, 1.72, woodTrim, 6.42, 0.06, 2.98));
  WALL_STEPS.forEach((step) => {
    scene.add(box(step.hx * 2, step.y, step.hz * 2, std(step.color, { roughness: 0.72 }), step.x, step.y / 2, step.z));
  });

  const horse = createWoodenHorse();
  horse.position.set(5.8, 0, -4.3);
  horse.rotation.y = -Math.PI / 2.4;
  scene.add(horse);

  const chandelier = createChandelier();
  chandelier.position.set(0, 4.05, 0.4);
  scene.add(chandelier);

  const sconceL = new THREE.PointLight(0xffc89a, 0.9, 6, 2);
  sconceL.position.set(-7.4, 2.6, 2.4);
  scene.add(sconceL);
  const sconceR = new THREE.PointLight(0xffc89a, 0.9, 6, 2);
  sconceR.position.set(7.4, 2.6, 2.2);
  scene.add(sconceR);

  scene.add(createGift('#b4232c', -0.7, -3.5, 1));
  scene.add(createGift('#2f6a45', 0.55, -3.35, 0.85));
  scene.add(createGift('#d4af61', 0.1, -3.7, 0.7));
  scene.add(createGift('#8d2430', 5.4, -3.8, 1.1));
  scene.add(createLamp(-5.8, 3.8));
  scene.add(createLamp(5.9, 3.6));

  const wreath = createWreath();
  wreath.position.set(0, 2.55, 6.32);
  scene.add(wreath);

  const portrait = createFramedArt('portrait', 0.82, 1.05);
  portrait.position.set(-3.3, 2.35, 6.32);
  portrait.rotation.y = Math.PI;
  scene.add(portrait);
  const familyPhoto = createFramedArt('family', 1.05, 0.82);
  familyPhoto.position.set(3.2, 2.3, 6.32);
  familyPhoto.rotation.y = Math.PI;
  scene.add(familyPhoto);
  const windowPhoto = createFramedArt('window', 0.78, 1.0);
  windowPhoto.position.set(-7.82, 2.4, 3.4);
  windowPhoto.rotation.y = Math.PI / 2;
  scene.add(windowPhoto);
  const hearthPhoto = createFramedArt('family', 0.72, 0.9);
  hearthPhoto.position.set(7.82, 2.35, -2.6);
  hearthPhoto.rotation.y = -Math.PI / 2;
  scene.add(hearthPhoto);

  const garland = mesh(
    new THREE.TorusGeometry(2.7, 0.05, 8, 40, Math.PI),
    std('#245c34', { roughness: 0.8 }),
    0,
    3.72,
    -6.2
  );
  scene.add(garland);

  for (let i = 0; i < 14; i += 1) {
    const x = -3.1 + i * 0.48;
    const bulbColor = [0xffd27a, 0xff7a7a, 0x9dffc0, 0x9ec4ff][i % 4];
    const bulb = mesh(
      new THREE.SphereGeometry(0.045, 8, 8),
      new THREE.MeshStandardMaterial({
        color: bulbColor,
        emissive: bulbColor,
        emissiveIntensity: 2.2,
        roughness: 0.3
      }),
      x,
      3.78 + Math.sin(i * 0.8) * 0.06,
      -6.18
    );
    bulb.castShadow = false;
    scene.add(bulb);
  }

  scene.add(box(0.16, 0.42, 0.08, std('#b4232c'), -6.95, 1.55, -0.35));
  scene.add(box(0.16, 0.42, 0.08, std('#2f6d48'), -6.95, 1.55, -1.0));
  scene.add(box(0.16, 0.42, 0.08, std('#d4af61'), -6.95, 1.55, -1.65));

  const outdoor = new THREE.Group();
  const snowGeo = new THREE.PlaneGeometry(70, 70, 40, 40);
  const snowPos = snowGeo.attributes.position;
  for (let i = 0; i < snowPos.count; i += 1) {
    const x = snowPos.getX(i);
    const z = snowPos.getY(i) * -1 - 28;
    snowPos.setZ(i, terrainHeight(x, z) - 0.02);
  }
  snowGeo.computeVertexNormals();
  const snowGround = mesh(snowGeo, std('#ffffff', { map: snowTexture(), roughness: 0.95 }));
  snowGround.rotation.x = -Math.PI / 2;
  snowGround.position.set(0, 0, -28);
  outdoor.add(snowGround);

  const outdoorTree = createChristmasTree({ scale: 2.15, outdoor: true });
  outdoorTree.position.set(-5.4, terrainHeight(-5.4, -17.2), -17.2);
  outdoor.add(outdoorTree);

  [[-7.2, -14, 1.1], [7.4, -15, 1.3], [-10, -20, 1.6], [9, -21, 1.4], [-8.2, -24, 1.8], [8.1, -26, 1.5]].forEach(([x, z, s]) => {
    const pine = createChristmasTree({ scale: s, outdoor: true });
    pine.position.set(x, terrainHeight(x, z), z);
    outdoor.add(pine);
  });

  for (let i = 0; i < 10; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (8.6 + (i % 3) * 0.7);
    const z = -18 - i * 3.1;
    outdoor.add(mesh(
      new THREE.SphereGeometry(1.05 + (i % 3) * 0.18, 10, 10),
      std('#eef4ff', { roughness: 1 }),
      x,
      terrainHeight(x, z) + 0.2,
      z
    ));
  }

  const moon = mesh(
    new THREE.SphereGeometry(1.6, 20, 20),
    new THREE.MeshStandardMaterial({
      color: 0xfff4d2,
      emissive: 0xffe7b0,
      emissiveIntensity: 1.8,
      roughness: 0.4
    }),
    10,
    16,
    -34
  );
  moon.castShadow = false;
  outdoor.add(moon);
  outdoor.add(createStars());
  const snowfall = createSnowfall();
  outdoor.add(snowfall);
  scene.add(outdoor);

  const hemi = new THREE.HemisphereLight(0xc9d8ff, 0x6a4330, 0.78);
  scene.add(hemi);
  scene.add(new THREE.AmbientLight(0xffe0bc, 0.34));

  const moonLight = new THREE.DirectionalLight(0xc9d8ff, 0.85);
  moonLight.position.set(8, 14, -22);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.left = -18;
  moonLight.shadow.camera.right = 18;
  moonLight.shadow.camera.top = 18;
  moonLight.shadow.camera.bottom = -18;
  scene.add(moonLight);

  const warmFill = new THREE.PointLight(0xffc89a, 1.5, 16, 2);
  warmFill.position.set(0, 3.3, 0.6);
  scene.add(warmFill);

  const sofaGlow = new THREE.PointLight(0xffb888, 0.8, 7, 2);
  sofaGlow.position.set(0, 1.6, 2.2);
  scene.add(sofaGlow);

  const windowGlow = new THREE.PointLight(0x9eb6ff, 1.2, 14, 2);
  windowGlow.position.set(0, 2.4, -5.4);
  scene.add(windowGlow);

  const bulbs = [...indoorTree.userData.bulbs, ...outdoorTree.userData.bulbs];

  return {
    indoorTree,
    outdoorTree,
    fireplace,
    snowfall,
    bulbs,
    candles,
    chandelier,
    horse,
    setIndoorTreeLit(lit) {
      setTreeLit(indoorTree, lit);
    },
    tick(time, dt) {
      fireplace.userData.fire.children.forEach((flame) => {
        const p = flame.userData.phase;
        flame.position.set(
          Math.sin(time * 3 + p) * 0.08,
          0.16 + Math.abs(Math.sin(time * 4.2 + p)) * 0.22,
          Math.cos(time * 2.6 + p) * 0.05
        );
        flame.scale.setScalar(0.75 + Math.sin(time * 7 + p) * 0.28);
      });
      fireplace.userData.light.intensity = 2.3 + Math.sin(time * 9) * 0.35;

      bulbs.forEach((bulb) => {
        const indoor = indoorTree.userData.bulbs.includes(bulb);
        if (indoor && !indoorTree.userData.lit) {
          bulb.material.emissiveIntensity = 0.1;
          return;
        }
        bulb.material.emissiveIntensity = 1.6 + Math.sin(time * 3 + bulb.userData.twinkle) * 0.9;
      });
      candles.forEach((candle, index) => {
        const flicker = 0.45 + Math.sin(time * 8 + index) * 0.12;
        candle.userData.light.intensity = flicker;
        candle.userData.flame.scale.setScalar(0.9 + Math.sin(time * 10 + index) * 0.15);
      });
      chandelier.userData.glow.intensity = 1.7 + Math.sin(time * 1.6) * 0.15;
      indoorTree.userData.star.rotation.y += dt * 0.6;
      outdoorTree.userData.star.rotation.y += dt * 0.4;
      horse.rotation.x = Math.sin(time * (horse.userData.riding ? 5.2 : 1.4)) * (horse.userData.riding ? 0.08 : 0.025);

      snowfall.userData.clouds.forEach((cloud) => {
        const positions = cloud.userData.positions;
        for (let i = 0; i < positions.length; i += 3) {
          positions[i + 1] -= dt * (0.6 + (i % 7) * 0.05);
          positions[i] += Math.sin(time + i) * dt * 0.15;
          if (positions[i + 1] < 0) positions[i + 1] = 14;
        }
        cloud.geometry.attributes.position.needsUpdate = true;
      });
    }
  };
}

export const OUTDOOR = {
  minX: -12.5,
  maxX: 12.5,
  minZ: -52,
  maxZ: -6.7
};

export function resolveCollision(x, z, radius = 0.32, ignoreHorse = false) {
  const outdoors = z < -6.55;
  let nx = outdoors
    ? THREE.MathUtils.clamp(x, OUTDOOR.minX + radius, OUTDOOR.maxX - radius)
    : THREE.MathUtils.clamp(x, ROOM.minX + radius, ROOM.maxX - radius);
  let nz = outdoors
    ? THREE.MathUtils.clamp(z, OUTDOOR.minZ + radius, OUTDOOR.maxZ - radius)
    : THREE.MathUtils.clamp(z, ROOM.minZ + radius, ROOM.maxZ - radius);
  if (outdoors) {
    for (const tree of COURSE_TREES) {
      const dx = nx - tree.x;
      const dz = nz - tree.z;
      const dist = Math.hypot(dx, dz);
      const reach = tree.r + radius + 0.18;
      if (dist < reach && dist > 1e-4) {
        const push = (reach - dist) / dist;
        nx += dx * push;
        nz += dz * push;
      }
    }
    return { x: nx, z: nz };
  }
  for (const box of COLLIDERS) {
    if (ignoreHorse && box.horse) continue;
    const nearestX = THREE.MathUtils.clamp(nx, box.minX, box.maxX);
    const nearestZ = THREE.MathUtils.clamp(nz, box.minZ, box.maxZ);
    const dx = nx - nearestX;
    const dz = nz - nearestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq < 1e-6) {
        nx = box.maxX + radius;
      } else {
        const dist = Math.sqrt(distSq);
        const push = (radius - dist) / dist;
        nx += dx * push;
        nz += dz * push;
      }
    }
  }
  const clear = pushOutOfPoufs(nx, nz, radius);
  nx = THREE.MathUtils.clamp(clear.x, ROOM.minX + radius, ROOM.maxX - radius);
  nz = THREE.MathUtils.clamp(clear.z, ROOM.minZ + radius, ROOM.maxZ - radius);
  return { x: nx, z: nz };
}
