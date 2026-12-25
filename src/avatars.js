import * as THREE from 'three';
import { createAvatarMaterials, cyl, mesh } from './props.js';

function limb(material, radius, length) {
  const group = new THREE.Group();
  group.add(cyl(radius, radius * 0.9, length, material, 0, -length / 2, 0, 12));
  return group;
}

function makeNameSprite(name) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(28, 16, 14, 0.62)';
  ctx.roundRect(16, 12, 224, 40, 16);
  ctx.fill();
  ctx.fillStyle = '#fff6ea';
  ctx.font = '28px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 128, 34, 200);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(1.35, 0.34, 1);
  sprite.position.y = 2.18;
  return sprite;
}

function addFace(head, mats) {
  const white = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.35 });
  const eyeL = mesh(new THREE.SphereGeometry(0.038, 10, 10), white, -0.065, 0.025, 0.155);
  const eyeR = mesh(new THREE.SphereGeometry(0.038, 10, 10), white, 0.065, 0.025, 0.155);
  eyeL.scale.set(1, 1.15, 0.6);
  eyeR.scale.set(1, 1.15, 0.6);
  head.add(eyeL, eyeR);
  head.add(mesh(new THREE.SphereGeometry(0.02, 8, 8), mats.dark, -0.065, 0.022, 0.182));
  head.add(mesh(new THREE.SphereGeometry(0.02, 8, 8), mats.dark, 0.065, 0.022, 0.182));
  const blush = new THREE.MeshStandardMaterial({ color: '#e59a8c', roughness: 0.6 });
  head.add(mesh(new THREE.SphereGeometry(0.032, 8, 8), blush, -0.11, -0.035, 0.145));
  head.add(mesh(new THREE.SphereGeometry(0.032, 8, 8), blush, 0.11, -0.035, 0.145));
  const smile = mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 10, Math.PI), mats.dark, 0, -0.055, 0.165);
  smile.rotation.x = Math.PI;
  head.add(smile);
}

export function createAvatar(kind = 'girl', name = '旅人') {
  const mats = createAvatarMaterials(kind);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  let skirt = null;
  let hem = null;
  if (kind === 'girl') {
    skirt = mesh(new THREE.CylinderGeometry(0.18, 0.4, 0.7, 18), mats.cloth, 0, 0.62, 0);
    body.add(skirt);
    hem = mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 20), mats.accent, 0, 0.28, 0);
    hem.rotation.x = Math.PI / 2;
    body.add(hem);
    body.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.36, 16), mats.cloth, 0, 1.08, 0));
    const collar = mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 16), mats.accent, 0, 1.26, 0);
    collar.rotation.x = Math.PI / 2;
    body.add(collar);
    body.add(mesh(new THREE.SphereGeometry(0.045, 10, 10), mats.gold, 0, 1.18, 0.18));
  } else {
    body.add(mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.46, 12), mats.dark, 0, 0.58, 0));
    body.add(mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.52, 16), mats.cloth, 0, 1.05, 0));
    const scarf = mesh(new THREE.TorusGeometry(0.145, 0.042, 8, 16), mats.accent, 0, 1.27, 0);
    scarf.rotation.x = Math.PI / 2;
    body.add(scarf);
    body.add(mesh(new THREE.BoxGeometry(0.09, 0.3, 0.05), mats.accent, 0.07, 1.1, 0.15));
  }

  const head = new THREE.Group();
  head.position.y = 1.5;
  head.add(mesh(new THREE.SphereGeometry(0.175, 18, 18), mats.skin));
  addFace(head, mats);

  if (kind === 'girl') {
    head.add(mesh(new THREE.SphereGeometry(0.185, 16, 16), mats.hair, 0, 0.06, -0.04));
    head.add(mesh(new THREE.SphereGeometry(0.09, 12, 12), mats.hair, -0.15, -0.02, -0.02));
    head.add(mesh(new THREE.SphereGeometry(0.09, 12, 12), mats.hair, 0.15, -0.02, -0.02));
    const pony = mesh(new THREE.CapsuleGeometry(0.07, 0.28, 6, 10), mats.hair, 0.02, -0.18, -0.16);
    pony.rotation.x = 0.35;
    head.add(pony);
    head.add(mesh(new THREE.SphereGeometry(0.07, 10, 10), mats.hair, 0, 0.12, 0.12));
    const bowL = mesh(new THREE.SphereGeometry(0.055, 10, 10), mats.cloth, 0.13, 0.16, 0.04);
    const bowR = mesh(new THREE.SphereGeometry(0.055, 10, 10), mats.cloth, 0.22, 0.16, 0.02);
    bowL.scale.set(1.2, 0.7, 0.7);
    bowR.scale.set(1.2, 0.7, 0.7);
    head.add(bowL, bowR);
    head.add(mesh(new THREE.SphereGeometry(0.03, 8, 8), mats.gold, 0.175, 0.16, 0.05));
  } else {
    head.add(mesh(new THREE.SphereGeometry(0.18, 16, 16), mats.hair, 0, 0.05, -0.03));
    const hat = mesh(new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI / 1.65), mats.cloth, 0, 0.1, 0);
    head.add(hat);
    const brim = mesh(new THREE.TorusGeometry(0.175, 0.032, 8, 16), mats.accent, 0, 0.05, 0);
    brim.rotation.x = Math.PI / 2;
    head.add(brim);
    head.add(mesh(new THREE.SphereGeometry(0.05, 10, 10), mats.accent, 0, 0.28, 0));
  }
  body.add(head);

  const leftArm = limb(mats.cloth, 0.05, 0.4);
  const rightArm = limb(mats.cloth, 0.05, 0.4);
  leftArm.position.set(-0.24, 1.22, 0);
  rightArm.position.set(0.24, 1.22, 0);
  leftArm.rotation.z = 0.12;
  rightArm.rotation.z = -0.12;
  leftArm.add(mesh(new THREE.SphereGeometry(0.05, 10, 10), mats.skin, 0, -0.42, 0));
  rightArm.add(mesh(new THREE.SphereGeometry(0.05, 10, 10), mats.skin, 0, -0.42, 0));
  body.add(leftArm, rightArm);

  const makeLeg = (x) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.7, 0);
    hip.add(limb(kind === 'girl' ? mats.accent : mats.dark, 0.055, 0.24));
    const knee = new THREE.Group();
    knee.position.y = -0.24;
    knee.add(limb(kind === 'girl' ? mats.accent : mats.dark, 0.05, 0.24));
    knee.add(mesh(new THREE.BoxGeometry(0.11, 0.09, 0.18), mats.boot, 0, -0.26, 0.03));
    hip.add(knee);
    return { hip, knee };
  };
  const left = makeLeg(-0.09);
  const right = makeLeg(0.09);
  body.add(left.hip, right.hip);

  root.add(makeNameSprite(name));
  root.userData = {
    kind,
    leftArm,
    rightArm,
    leftLeg: left.hip,
    rightLeg: right.hip,
    leftKnee: left.knee,
    rightKnee: right.knee,
    body,
    head,
    skirt,
    hem,
    walkPhase: 0
  };
  return root;
}

export function animateAvatar(avatar, moving, dt, sitting = false) {
  const data = avatar.userData;
  data.walkPhase += dt * (moving ? 9 : 2.2);
  if (sitting) {
    const breathe = Math.sin(data.walkPhase) * 0.01;
    const onSofa = typeof sitting === 'string' && sitting.startsWith('sofa');
    data.leftArm.rotation.x = -1.08;
    data.rightArm.rotation.x = -1.02;
    data.leftArm.rotation.z = 0.42;
    data.rightArm.rotation.z = -0.36;
    data.leftLeg.rotation.x = -1.38;
    data.rightLeg.rotation.x = -1.34;
    data.leftLeg.rotation.z = 0.12;
    data.rightLeg.rotation.z = -0.1;
    data.leftKnee.rotation.x = 1.42;
    data.rightKnee.rotation.x = 1.38;
    data.body.position.y = (onSofa ? -0.04 : -0.34) + breathe;
    data.body.rotation.x = onSofa ? -0.14 : -0.07;
    data.head.rotation.x = 0.05;
    if (data.skirt) {
      data.skirt.scale.set(1.28, 0.4, 1.42);
      data.skirt.position.set(0, 0.8, 0.14);
    }
    if (data.hem) {
      data.hem.scale.set(1.18, 1.18, 1.22);
      data.hem.position.set(0, 0.64, 0.18);
    }
    return;
  }
  const swing = moving ? Math.sin(data.walkPhase) * 0.55 : Math.sin(data.walkPhase) * 0.05;
  data.leftArm.rotation.x = swing;
  data.rightArm.rotation.x = -swing;
  data.leftArm.rotation.z = 0.12;
  data.rightArm.rotation.z = -0.12;
  data.leftLeg.rotation.x = -swing;
  data.rightLeg.rotation.x = swing;
  data.leftLeg.rotation.z = 0;
  data.rightLeg.rotation.z = 0;
  data.leftKnee.rotation.x = moving ? Math.max(0, swing) * 0.35 : 0;
  data.rightKnee.rotation.x = moving ? Math.max(0, -swing) * 0.35 : 0;
  data.body.position.y = moving ? Math.abs(Math.sin(data.walkPhase)) * 0.035 : Math.sin(data.walkPhase) * 0.01;
  data.body.rotation.x = 0;
  data.head.rotation.x = 0;
  if (data.skirt) {
    data.skirt.scale.set(1, 1, 1);
    data.skirt.position.set(0, 0.62, 0);
  }
  if (data.hem) {
    data.hem.scale.set(1, 1, 1);
    data.hem.position.set(0, 0.28, 0);
  }
}
