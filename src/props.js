import * as THREE from 'three';
import { barkTexture, fabricTexture } from './textures.js';

export function std(color, extras = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
    metalness: 0.04,
    ...extras
  });
}

export function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
}

export function box(w, h, d, material, x, y, z) {
  return mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z);
}

export function cyl(rt, rb, h, material, x, y, z, seg = 16) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material, x, y, z);
}

function addOrnaments(group, radius, y, count, palette) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + y;
    const ornament = mesh(
      new THREE.SphereGeometry(0.07, 10, 10),
      std(palette[i % palette.length], { roughness: 0.25, metalness: 0.45 }),
      Math.cos(a) * radius,
      y,
      Math.sin(a) * radius
    );
    group.add(ornament);
  }
}

function addLights(group, radius, y, count, bulbs) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const color = [0xffd27a, 0xff6b6b, 0x8dffb0, 0x8ec5ff][i % 4];
    const bulb = mesh(
      new THREE.SphereGeometry(0.045, 8, 8),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 2.4,
        roughness: 0.3
      }),
      Math.cos(a) * radius,
      y,
      Math.sin(a) * radius
    );
    bulb.castShadow = false;
    bulb.userData.twinkle = i * 0.7;
    bulbs.push(bulb);
    group.add(bulb);
  }
}

export function createChristmasTree({ scale = 1, outdoor = false } = {}) {
  const tree = new THREE.Group();
  const bulbs = [];
  const bark = std('#ffffff', { map: barkTexture(), roughness: 0.9 });
  tree.add(cyl(0.12 * scale, 0.18 * scale, 0.7 * scale, bark, 0, 0.35 * scale, 0, 10));

  const greens = outdoor ? ['#1d4a30', '#24603a', '#1a432c'] : ['#1f5a36', '#2a7344', '#184c2d'];
  const layers = [
    { y: 0.85, r: 1.15, h: 1.15 },
    { y: 1.55, r: 0.92, h: 1.05 },
    { y: 2.2, r: 0.7, h: 0.95 },
    { y: 2.78, r: 0.48, h: 0.8 }
  ];

  layers.forEach((layer, index) => {
    const cone = mesh(
      new THREE.ConeGeometry(layer.r * scale, layer.h * scale, 12),
      std(greens[index % greens.length], { roughness: 0.85 }),
      0,
      layer.y * scale,
      0
    );
    tree.add(cone);

    if (outdoor) {
      const snow = mesh(
        new THREE.ConeGeometry(layer.r * scale * 0.72, layer.h * scale * 0.28, 12),
        std('#f4f8ff', { roughness: 0.95 }),
        0,
        (layer.y + layer.h * 0.28) * scale,
        0
      );
      snow.castShadow = false;
      tree.add(snow);
    }

    addOrnaments(tree, layer.r * scale * 0.72, (layer.y - 0.12) * scale, 7 + index, ['#d4af61', '#c23b3b', '#f0e6c8']);
    addLights(tree, layer.r * scale * 0.78, (layer.y - 0.02) * scale, 8 + index, bulbs);
  });

  const star = mesh(
    new THREE.OctahedronGeometry(0.16 * scale),
    new THREE.MeshStandardMaterial({
      color: 0xffe7a3,
      emissive: 0xffd36a,
      emissiveIntensity: 3.2,
      roughness: 0.2
    }),
    0,
    3.28 * scale,
    0
  );
  tree.add(star);

  const glow = new THREE.PointLight(0xffc978, outdoor ? 2.4 : 1.8, outdoor ? 14 : 8, 2);
  glow.position.set(0, 1.8 * scale, 0);
  tree.add(glow);

  tree.userData.bulbs = bulbs;
  tree.userData.star = star;
  tree.userData.glow = glow;
  return tree;
}

export function setTreeLit(tree, lit) {
  tree.userData.lit = lit;
  tree.userData.bulbs.forEach((bulb) => {
    bulb.material.emissiveIntensity = lit ? 2.2 : 0.28;
    bulb.visible = true;
  });
  tree.userData.star.material.emissiveIntensity = lit ? 3.4 : 0.45;
  tree.userData.glow.intensity = lit ? 2.1 : 0.45;
}

export function createFireplace() {
  const group = new THREE.Group();
  const stone = std('#8d8176', { roughness: 0.92 });
  const dark = std('#2a211c', { roughness: 0.8 });
  group.add(box(2.4, 2.3, 0.7, stone, 0, 1.15, 0));
  group.add(box(1.3, 1.15, 0.4, dark, 0, 0.72, 0.22));
  group.add(box(2.7, 0.16, 0.86, std('#cbb79a'), 0, 2.28, 0.04));
  group.add(box(0.18, 0.7, 0.18, std('#efe2cc'), -0.7, 2.7, 0.1));
  group.add(box(0.18, 0.55, 0.18, std('#efe2cc'), 0.15, 2.62, 0.1));
  group.add(cyl(0.08, 0.08, 0.22, std('#f4ead8'), -0.7, 2.42, 0.1, 10));
  group.add(cyl(0.08, 0.08, 0.18, std('#f4ead8'), 0.15, 2.4, 0.1, 10));

  const fire = new THREE.Group();
  fire.position.set(0, 0.28, 0.28);
  for (let i = 0; i < 8; i += 1) {
    const flame = mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshBasicMaterial({
        color: i % 2 ? 0xffb14a : 0xff6a2a,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    flame.castShadow = false;
    flame.userData.phase = Math.random() * Math.PI * 2;
    fire.add(flame);
  }
  group.add(fire);

  const light = new THREE.PointLight(0xff8a3d, 2.6, 10, 2);
  light.position.set(0, 0.9, 0.7);
  group.add(light);

  group.userData.fire = fire;
  group.userData.light = light;
  return group;
}

export function createSofa() {
  const group = new THREE.Group();
  const cloth = std('#ffffff', { map: fabricTexture('#7a2a32'), roughness: 0.86 });
  const cushion = std('#ffffff', { map: fabricTexture('#9a3a40'), roughness: 0.9 });
  group.add(box(2.8, 0.42, 1.05, cloth, 0, 0.36, 0));
  group.add(box(2.8, 0.7, 0.22, cloth, 0, 0.86, -0.42));
  group.add(box(0.22, 0.62, 1.05, cloth, -1.3, 0.72, 0));
  group.add(box(0.22, 0.62, 1.05, cloth, 1.3, 0.72, 0));
  group.add(box(1.15, 0.18, 0.7, cushion, -0.62, 0.64, 0.05));
  group.add(box(1.15, 0.18, 0.7, cushion, 0.62, 0.64, 0.05));
  return group;
}

export function createGift(color, x, z, s = 1, special = false) {
  const group = new THREE.Group();
  group.add(box(0.42 * s, 0.34 * s, 0.42 * s, std(color, { roughness: 0.45 }), 0, 0.17 * s, 0));
  const ribbon = special ? '#ffe7a3' : '#d8c3a4';
  group.add(box(0.08 * s, 0.36 * s, 0.44 * s, std(ribbon, { metalness: 0.3, roughness: 0.35 }), 0, 0.18 * s, 0));
  group.add(box(0.44 * s, 0.36 * s, 0.08 * s, std(ribbon, { metalness: 0.3, roughness: 0.35 }), 0, 0.18 * s, 0));
  if (special) {
    const star = mesh(
      new THREE.OctahedronGeometry(0.07 * s),
      new THREE.MeshStandardMaterial({ color: 0xffe7a3, emissive: 0xffd27a, emissiveIntensity: 1.8 })
    );
    star.position.set(0, 0.42 * s, 0);
    group.add(star);
    const glow = new THREE.PointLight(0xffd27a, 0.45, 2.2, 2);
    glow.position.y = 0.3;
    group.add(glow);
  }
  group.position.set(x, 0, z);
  return group;
}

export function createCat(tint = '#c9844a') {
  const cat = new THREE.Group();
  const fur = std(tint, { roughness: 0.9 });
  const cream = std('#fff6ec', { roughness: 0.92 });
  const pink = std('#f4b7be', { roughness: 0.65 });
  const body = mesh(new THREE.SphereGeometry(0.16, 18, 16), fur, 0, 0.18, 0);
  body.scale.set(1.08, 0.9, 1.22);
  cat.add(body);
  const belly = mesh(new THREE.SphereGeometry(0.12, 14, 12), cream, 0, 0.15, 0.08);
  belly.scale.set(0.95, 0.8, 1.05);
  cat.add(belly);
  cat.add(mesh(new THREE.SphereGeometry(0.09, 12, 10), cream, 0, 0.26, 0.1));
  const head = mesh(new THREE.SphereGeometry(0.175, 18, 16), fur, 0, 0.4, 0.13);
  head.scale.set(1.12, 1.02, 1.04);
  cat.add(head);
  cat.add(mesh(new THREE.SphereGeometry(0.085, 14, 12), cream, 0, 0.34, 0.26));
  [[-0.1, 0.54], [0.1, 0.54]].forEach(([x, y]) => {
    const ear = mesh(new THREE.ConeGeometry(0.062, 0.14, 10), fur, x, y, 0.1);
    ear.rotation.z = x > 0 ? -0.32 : 0.32;
    cat.add(ear);
    const inner = mesh(new THREE.ConeGeometry(0.034, 0.08, 8), pink, x, y - 0.012, 0.125);
    inner.rotation.z = ear.rotation.z;
    cat.add(inner);
  });
  [[-0.058, 0.42], [0.058, 0.42]].forEach(([x, y]) => {
    const eyeWhite = mesh(new THREE.SphereGeometry(0.042, 12, 12), std('#fffdf8'), x, y, 0.27);
    eyeWhite.scale.set(1, 1.15, 0.7);
    cat.add(eyeWhite);
    cat.add(mesh(new THREE.SphereGeometry(0.028, 10, 10), std('#2b211c'), x, y - 0.002, 0.295));
    cat.add(mesh(new THREE.SphereGeometry(0.012, 8, 8), std('#fffaf2'), x + 0.01, y + 0.012, 0.315));
  });
  cat.add(mesh(new THREE.SphereGeometry(0.02, 8, 8), pink, 0, 0.355, 0.33));
  const smile = mesh(new THREE.TorusGeometry(0.028, 0.006, 6, 10, Math.PI), std('#5a3a32'), 0, 0.332, 0.325);
  smile.rotation.x = Math.PI;
  cat.add(smile);
  cat.add(mesh(new THREE.SphereGeometry(0.034, 8, 8), std('#f3b4ae', { transparent: true, opacity: 0.78 }), -0.1, 0.36, 0.24));
  cat.add(mesh(new THREE.SphereGeometry(0.034, 8, 8), std('#f3b4ae', { transparent: true, opacity: 0.78 }), 0.1, 0.36, 0.24));
  cat.add(mesh(new THREE.SphereGeometry(0.038, 10, 10), std('#d64545'), 0, 0.27, 0.2));
  cat.add(mesh(new THREE.SphereGeometry(0.022, 8, 8), std('#f0d48a', { metalness: 0.35, roughness: 0.3 }), 0, 0.255, 0.23));
  const tail = new THREE.Group();
  tail.position.set(0, 0.22, -0.16);
  const tailMesh = mesh(new THREE.SphereGeometry(0.05, 12, 10), fur, 0, 0.1, -0.1);
  tailMesh.scale.set(0.75, 0.75, 1.9);
  tail.add(tailMesh);
  tail.add(mesh(new THREE.SphereGeometry(0.045, 10, 10), cream, 0, 0.18, -0.18));
  cat.add(tail);
  cat.userData.tail = tail;
  cat.userData.head = head;
  cat.userData.legs = [];
  [[-0.07, 0.09], [0.07, 0.09], [-0.075, -0.09], [0.075, -0.09]].forEach(([x, z]) => {
    const leg = mesh(new THREE.SphereGeometry(0.048, 10, 8), fur, x, 0.05, z);
    leg.scale.set(0.95, 1.05, 1.15);
    cat.add(leg);
    cat.userData.legs.push(leg);
  });
  return cat;
}

export function createSanta() {
  const santa = new THREE.Group();
  const red = std('#e25555', { roughness: 0.58 });
  const white = std('#fff8f0', { roughness: 0.9 });
  const skin = std('#f7d4be', { roughness: 0.52 });
  const body = mesh(new THREE.SphereGeometry(0.28, 18, 16), red, 0, 0.5, 0);
  body.scale.set(1.12, 1.08, 1.02);
  santa.add(body);
  const belly = mesh(new THREE.SphereGeometry(0.2, 14, 12), white, 0, 0.4, 0.16);
  belly.scale.set(1.05, 0.9, 0.7);
  santa.add(belly);
  santa.add(cyl(0.2, 0.22, 0.07, std('#3a2418'), 0, 0.34, 0, 14));
  santa.add(box(0.09, 0.07, 0.04, std('#f0d48a', { metalness: 0.45, roughness: 0.28 }), 0, 0.34, 0.2));
  santa.add(mesh(new THREE.SphereGeometry(0.09, 10, 10), std('#3a2418'), -0.12, 0.1, 0.04));
  santa.add(mesh(new THREE.SphereGeometry(0.09, 10, 10), std('#3a2418'), 0.12, 0.1, 0.04));
  const head = mesh(new THREE.SphereGeometry(0.24, 18, 16), skin, 0, 0.96, 0.02);
  santa.add(head);
  santa.add(mesh(new THREE.SphereGeometry(0.17, 14, 12), white, 0, 0.84, 0.1));
  santa.add(mesh(new THREE.SphereGeometry(0.09, 12, 10), white, -0.13, 0.92, 0.12));
  santa.add(mesh(new THREE.SphereGeometry(0.09, 12, 10), white, 0.13, 0.92, 0.12));
  santa.add(mesh(new THREE.SphereGeometry(0.07, 10, 10), white, 0, 0.78, 0.16));
  [[-0.075, 1.0], [0.075, 1.0]].forEach(([x, y]) => {
    const eyeWhite = mesh(new THREE.SphereGeometry(0.04, 12, 12), std('#fffdf8'), x, y, 0.2);
    eyeWhite.scale.set(1, 1.12, 0.7);
    santa.add(eyeWhite);
    santa.add(mesh(new THREE.SphereGeometry(0.024, 10, 10), std('#2a211c'), x, y - 0.002, 0.225));
    santa.add(mesh(new THREE.SphereGeometry(0.01, 8, 8), white, x + 0.008, y + 0.01, 0.242));
  });
  santa.add(mesh(new THREE.SphereGeometry(0.042, 10, 10), std('#f3aaa4'), -0.14, 0.92, 0.14));
  santa.add(mesh(new THREE.SphereGeometry(0.042, 10, 10), std('#f3aaa4'), 0.14, 0.92, 0.14));
  santa.add(mesh(new THREE.SphereGeometry(0.032, 10, 10), std('#e08980'), 0, 0.94, 0.24));
  const smile = mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 12, Math.PI), std('#c46b62'), 0, 0.9, 0.22);
  smile.rotation.x = Math.PI;
  santa.add(smile);
  const hat = mesh(new THREE.ConeGeometry(0.22, 0.36, 14), red, 0.03, 1.24, -0.02);
  hat.rotation.z = -0.22;
  santa.add(hat);
  const brim = mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 18), white, 0, 1.08, 0.01);
  brim.rotation.x = Math.PI / 2;
  santa.add(brim);
  santa.add(mesh(new THREE.SphereGeometry(0.075, 12, 10), white, 0.14, 1.42, -0.05));
  santa.add(mesh(new THREE.SphereGeometry(0.085, 10, 10), red, -0.3, 0.56, 0.02));
  santa.add(mesh(new THREE.SphereGeometry(0.085, 10, 10), red, 0.3, 0.56, 0.02));
  santa.add(mesh(new THREE.SphereGeometry(0.07, 10, 10), white, -0.32, 0.44, 0.05));
  santa.add(mesh(new THREE.SphereGeometry(0.07, 10, 10), white, 0.32, 0.44, 0.05));
  const sack = mesh(new THREE.SphereGeometry(0.2, 12, 10), std('#b33a42'), 0.36, 0.38, -0.1);
  sack.scale.set(1, 1.18, 0.92);
  santa.add(sack);
  santa.add(mesh(new THREE.SphereGeometry(0.055, 8, 8), std('#f0d48a'), 0.36, 0.56, -0.1));
  santa.visible = false;
  return santa;
}

export function createLamp(x, z) {
  const group = new THREE.Group();
  group.add(cyl(0.08, 0.12, 0.08, std('#cbb79a'), 0, 0.04, 0));
  group.add(cyl(0.03, 0.03, 1.15, std('#d8c3a4'), 0, 0.62, 0, 8));
  const shade = mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.28, 16, 1, true),
    std('#f3d7a4', { emissive: 0xffc98a, emissiveIntensity: 0.55, side: THREE.DoubleSide }),
    0,
    1.28,
    0
  );
  group.add(shade);
  const light = new THREE.PointLight(0xffd2a1, 1.3, 6, 2);
  light.position.set(0, 1.2, 0);
  group.add(light);
  group.position.set(x, 0, z);
  return group;
}

export function createArmchair() {
  const group = new THREE.Group();
  const cloth = std('#ffffff', { map: fabricTexture('#6d3036'), roughness: 0.88 });
  group.add(box(1.05, 0.38, 0.95, cloth, 0, 0.34, 0));
  group.add(box(1.05, 0.72, 0.2, cloth, 0, 0.82, -0.38));
  group.add(box(0.18, 0.5, 0.95, cloth, -0.44, 0.62, 0));
  group.add(box(0.18, 0.5, 0.95, cloth, 0.44, 0.62, 0));
  group.add(box(0.7, 0.12, 0.55, std('#c9a36a', { roughness: 0.8 }), 0, 0.58, 0.05));
  return group;
}

export function createPouf(x, z) {
  const pouf = mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.32, 16), std('#ffffff', { map: fabricTexture('#8d4a3a'), roughness: 0.9 }), x, 0.16, z);
  return pouf;
}

export function createCandle(x, y, z) {
  const group = new THREE.Group();
  group.add(cyl(0.045, 0.05, 0.16, std('#f4ead8'), 0, 0.08, 0, 10));
  const flame = mesh(
    new THREE.SphereGeometry(0.035, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9 })
  );
  flame.position.y = 0.2;
  flame.castShadow = false;
  group.add(flame);
  const light = new THREE.PointLight(0xffc27a, 0.55, 3.2, 2);
  light.position.y = 0.24;
  group.add(light);
  group.position.set(x, y, z);
  group.userData.flame = flame;
  group.userData.light = light;
  return group;
}

export function createChandelier() {
  const group = new THREE.Group();
  group.add(cyl(0.03, 0.03, 0.55, std('#d8c3a4'), 0, 0.2, 0, 8));
  group.add(mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 20), std('#c9a36a', { metalness: 0.4, roughness: 0.35 }), 0, -0.08, 0));
  const lights = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const bulb = mesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffe2b0,
        emissive: 0xffc978,
        emissiveIntensity: 2.4,
        roughness: 0.3
      }),
      Math.cos(a) * 0.42,
      -0.16,
      Math.sin(a) * 0.42
    );
    bulb.castShadow = false;
    group.add(bulb);
    lights.push(bulb);
  }
  const glow = new THREE.PointLight(0xffd2a0, 1.8, 12, 2);
  glow.position.y = -0.2;
  group.add(glow);
  group.userData.lights = lights;
  group.userData.glow = glow;
  return group;
}

export function createSled() {
  const sled = new THREE.Group();
  const wood = std('#8a5532', { roughness: 0.6 });
  sled.add(box(0.78, 0.1, 1.5, wood, 0, 0.16, 0));
  sled.add(box(0.1, 0.12, 1.55, std('#c9a36a', { metalness: 0.35, roughness: 0.4 }), -0.32, 0.08, 0));
  sled.add(box(0.1, 0.12, 1.55, std('#c9a36a', { metalness: 0.35, roughness: 0.4 }), 0.32, 0.08, 0));
  sled.add(box(0.7, 0.1, 0.1, wood, 0, 0.3, 0.55));
  sled.add(box(0.62, 0.08, 0.42, std('#b4232c', { roughness: 0.7 }), 0, 0.24, 0.12));
  sled.add(box(0.62, 0.08, 0.42, std('#245c38', { roughness: 0.7 }), 0, 0.24, -0.38));
  const glow = new THREE.PointLight(0xffd27a, 1.1, 4.5, 2);
  glow.position.set(0, 0.7, 0);
  sled.add(glow);
  return sled;
}

export function createBell() {
  const bell = new THREE.Group();
  bell.add(mesh(new THREE.SphereGeometry(0.11, 12, 10, 0, Math.PI * 2, 0, Math.PI / 1.6), std('#e8c27a', { metalness: 0.55, roughness: 0.28 }), 0, 0.08, 0));
  bell.add(cyl(0.02, 0.02, 0.08, std('#e8c27a', { metalness: 0.5 }), 0, 0.2, 0, 8));
  return bell;
}

function portraitTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (kind === 'family') {
    const sky = ctx.createLinearGradient(0, 0, 0, 320);
    sky.addColorStop(0, '#f7e2c4');
    sky.addColorStop(1, '#d0896c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#fff8ee';
    ctx.fillRect(22, 22, 212, 230);
    ctx.fillStyle = '#c9846a';
    ctx.fillRect(34, 168, 188, 70);
    ctx.fillStyle = '#7a2a32';
    ctx.beginPath();
    ctx.ellipse(92, 128, 28, 46, 0, 0, Math.PI * 2);
    ctx.ellipse(164, 132, 26, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f1c7ad';
    ctx.beginPath();
    ctx.arc(92, 96, 20, 0, Math.PI * 2);
    ctx.arc(164, 100, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3424';
    ctx.beginPath();
    ctx.arc(92, 86, 20, Math.PI, Math.PI * 2);
    ctx.arc(164, 90, 19, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#245c38';
    ctx.fillRect(78, 118, 28, 8);
    ctx.fillStyle = '#c4333c';
    ctx.fillRect(150, 122, 28, 8);
    ctx.fillStyle = '#5a3424';
    ctx.font = '22px serif';
    ctx.fillText('平安夜合影', 72, 286);
  } else if (kind === 'window') {
    ctx.fillStyle = '#1b2744';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#f4f8ff';
    ctx.fillRect(24, 28, 208, 220);
    ctx.fillStyle = '#dce9ff';
    ctx.fillRect(24, 168, 208, 80);
    ctx.fillStyle = '#245c38';
    ctx.beginPath();
    ctx.moveTo(128, 62);
    ctx.lineTo(176, 128);
    ctx.lineTo(150, 128);
    ctx.lineTo(188, 188);
    ctx.lineTo(68, 188);
    ctx.lineTo(106, 128);
    ctx.lineTo(80, 128);
    ctx.fill();
    ctx.fillStyle = '#ffe7a3';
    ctx.beginPath();
    ctx.arc(188, 68, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6ea';
    ctx.font = '20px serif';
    ctx.fillText('窗外的树', 78, 282);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, 320);
    bg.addColorStop(0, '#f8ead4');
    bg.addColorStop(1, '#e2b48a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#c4333c';
    ctx.beginPath();
    ctx.moveTo(78, 168);
    ctx.lineTo(178, 168);
    ctx.lineTo(196, 250);
    ctx.lineTo(60, 250);
    ctx.fill();
    ctx.fillStyle = '#f1c7ad';
    ctx.beginPath();
    ctx.arc(128, 118, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3424';
    ctx.beginPath();
    ctx.arc(128, 96, 38, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4efe6';
    ctx.fillRect(96, 150, 64, 16);
    ctx.fillStyle = '#7a2a32';
    ctx.font = '20px serif';
    ctx.fillText('节日肖像', 82, 286);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createFramedArt(kind, w = 0.9, h = 1.15) {
  const group = new THREE.Group();
  group.add(box(w + 0.1, h + 0.1, 0.06, std('#c9a36a', { metalness: 0.25, roughness: 0.4 })));
  const art = mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: portraitTexture(kind), roughness: 0.7 })
  );
  art.position.z = 0.04;
  group.add(art);
  return group;
}

export function createWreath() {
  const wreath = new THREE.Group();
  const ring = mesh(
    new THREE.TorusGeometry(0.38, 0.1, 10, 20),
    std('#245c34', { roughness: 0.8 })
  );
  wreath.add(ring);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    wreath.add(mesh(
      new THREE.SphereGeometry(0.05, 8, 8),
      std(i % 2 ? '#c23b3b' : '#e8c27a', { roughness: 0.35 }),
      Math.cos(a) * 0.38,
      Math.sin(a) * 0.38,
      0.04
    ));
  }
  return wreath;
}

export function createWoodenHorse() {
  const horse = new THREE.Group();
  const wood = std('#c99252', { roughness: 0.58 });
  const darkWood = std('#8a552c', { roughness: 0.55 });
  const cream = std('#f4e2c4', { roughness: 0.68 });
  const red = std('#c4333c', { roughness: 0.52 });
  const gold = std('#e8c27a', { metalness: 0.35, roughness: 0.32 });
  [-0.18, 0.18].forEach((x) => {
    const rocker = mesh(new THREE.TorusGeometry(0.48, 0.038, 8, 20, Math.PI), darkWood, x, 0.06, 0);
    rocker.rotation.y = Math.PI / 2;
    rocker.rotation.z = Math.PI;
    horse.add(rocker);
  });
  [[-0.16, 0.26], [0.16, 0.26], [-0.16, -0.26], [0.16, -0.26]].forEach(([x, z]) => {
    horse.add(cyl(0.035, 0.04, 0.34, darkWood, x, 0.3, z, 8));
  });
  const body = mesh(new THREE.SphereGeometry(0.26, 16, 14), wood, 0, 0.64, -0.02);
  body.scale.set(0.78, 0.7, 1.55);
  horse.add(body);
  horse.add(mesh(new THREE.SphereGeometry(0.18, 12, 10), cream, 0, 0.58, 0.02));
  const neck = cyl(0.07, 0.1, 0.34, wood, 0, 0.9, 0.3, 10);
  neck.rotation.x = 0.7;
  horse.add(neck);
  const head = mesh(new THREE.SphereGeometry(0.13, 14, 12), wood, 0, 1.08, 0.46);
  head.scale.set(0.85, 0.8, 1.05);
  horse.add(head);
  const muzzle = mesh(new THREE.SphereGeometry(0.08, 12, 10), cream, 0, 1.02, 0.6);
  muzzle.scale.set(0.85, 0.7, 1.15);
  horse.add(muzzle);
  horse.add(mesh(new THREE.SphereGeometry(0.02, 8, 8), std('#2a211c'), -0.055, 1.12, 0.54));
  horse.add(mesh(new THREE.SphereGeometry(0.02, 8, 8), std('#2a211c'), 0.055, 1.12, 0.54));
  horse.add(mesh(new THREE.ConeGeometry(0.04, 0.13, 8), wood, -0.07, 1.22, 0.4));
  horse.add(mesh(new THREE.ConeGeometry(0.04, 0.13, 8), wood, 0.07, 1.22, 0.4));
  [[0.0, 1.16, 0.32], [0.0, 1.1, 0.22], [0.0, 1.02, 0.12]].forEach(([x, y, z]) => {
    horse.add(mesh(new THREE.SphereGeometry(0.055, 8, 8), darkWood, x, y, z));
  });
  horse.add(box(0.3, 0.07, 0.36, red, 0, 0.82, -0.04));
  horse.add(box(0.32, 0.035, 0.08, gold, 0, 0.8, 0.12));
  const tail = mesh(new THREE.SphereGeometry(0.06, 10, 8), darkWood, 0, 0.72, -0.42);
  tail.scale.set(0.65, 0.7, 1.7);
  horse.add(tail);
  horse.userData.seatY = 0.92;
  return horse;
}

export function createAvatarMaterials(kind) {
  if (kind === 'girl') {
    return {
      skin: std('#f1c7ad', { roughness: 0.55 }),
      hair: std('#5a3424', { roughness: 0.7 }),
      cloth: std('#c4333c', { roughness: 0.62 }),
      accent: std('#f4efe6', { roughness: 0.85 }),
      dark: std('#3a2420', { roughness: 0.7 }),
      boot: std('#4a2c24', { roughness: 0.6 }),
      gold: std('#e8c27a', { metalness: 0.35, roughness: 0.35 })
    };
  }
  return {
    skin: std('#efc2a6', { roughness: 0.55 }),
    hair: std('#2c211c', { roughness: 0.7 }),
    cloth: std('#2f6d48', { roughness: 0.7 }),
    accent: std('#b4232c', { roughness: 0.75 }),
    dark: std('#2a3038', { roughness: 0.7 }),
    boot: std('#3b2a22', { roughness: 0.6 }),
    gold: std('#e8c27a', { metalness: 0.35, roughness: 0.35 })
  };
}
