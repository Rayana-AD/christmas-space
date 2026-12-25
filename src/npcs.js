import { pushOutOfPoufs, terrainHeight } from './layout.js';
import { createCat, createSanta } from './props.js';

function keepCatOffPoufs(mesh) {
  const clear = pushOutOfPoufs(mesh.position.x, mesh.position.z, 0.34);
  mesh.position.x = clear.x;
  mesh.position.z = clear.z;
}

function keepCatApart(mesh, avatars, minDist = 0.92) {
  avatars.forEach((avatar) => {
    const dx = mesh.position.x - avatar.x;
    const dz = mesh.position.z - avatar.z;
    const dist = Math.hypot(dx, dz);
    if (dist >= minDist) return;
    if (dist < 1e-4) {
      mesh.position.x += minDist;
      return;
    }
    const push = minDist - dist;
    mesh.position.x += (dx / dist) * push;
    mesh.position.z += (dz / dist) * push;
  });
}

function wander(npc, points, speed, time, dt) {
  const target = points[npc.userData.leg];
  const dx = target.x - npc.position.x;
  const dz = target.z - npc.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.18) {
    npc.userData.leg = (npc.userData.leg + 1) % points.length;
    npc.userData.moving = false;
    return;
  }
  npc.userData.moving = true;
  npc.position.x += (dx / dist) * speed * dt;
  npc.position.z += (dz / dist) * speed * dt;
  npc.rotation.y = Math.atan2(dx, dz);
  npc.userData.legs?.forEach((leg, index) => {
    leg.position.y = 0.05 + Math.abs(Math.sin(time * 8 + index)) * 0.03;
  });
  if (npc.userData.tail) npc.userData.tail.rotation.z = Math.sin(time * 3.2) * 0.45;
}

export function createNpcWorld(scene) {
  const cats = [
    { id: 'cat-0', tint: '#e0a15a', x: -3.4, z: 1.2, path: [{ x: -3.4, z: 1.2 }, { x: -1.8, z: -1.4 }, { x: -4.6, z: -2.8 }, { x: -5.2, z: 0.6 }] },
    { id: 'cat-1', tint: '#f3eadc', x: 3.6, z: 0.4, path: [{ x: 3.6, z: 0.4 }, { x: 5.2, z: 1.8 }, { x: 3.5, z: 3.7 }, { x: 4.4, z: -0.8 }] },
    { id: 'cat-2', tint: '#6a5346', x: -0.8, z: 3.8, path: [{ x: -0.8, z: 3.8 }, { x: 1.4, z: 4.4 }, { x: -2.2, z: 4.2 }, { x: 0.2, z: 3.2 }] }
  ].map((spot) => {
    const mesh = createCat(spot.tint);
    mesh.position.set(spot.x, 0, spot.z);
    mesh.userData.leg = 0;
    mesh.userData.circleActive = false;
    mesh.userData.circleAngle = 0;
    mesh.userData.circleTraveled = 0;
    mesh.userData.circleDir = -1;
    scene.add(mesh);
    return { id: spot.id, mesh, path: spot.path };
  });

  const santaIndoor = createSanta();
  santaIndoor.position.set(-5.4, 0, -0.4);
  santaIndoor.rotation.y = Math.PI / 2;
  scene.add(santaIndoor);
  const santaOutdoor = createSanta();
  santaOutdoor.position.set(-4.2, terrainHeight(-4.2, -16.4), -16.4);
  scene.add(santaOutdoor);

  return {
    cats,
    santaIndoor,
    santaOutdoor,
    nearestCat(x, z, radius = 1.25) {
      return cats
        .map((cat) => ({ cat, d: Math.hypot(cat.mesh.position.x - x, cat.mesh.position.z - z) }))
        .filter((item) => item.d < radius)
        .sort((a, b) => a.d - b.d)[0]?.cat || null;
    },
    petCat(cat, time, player) {
      if (!cat) return;
      cat.mesh.userData.circleActive = true;
      cat.mesh.userData.circleDir = -1;
      cat.mesh.userData.circleTraveled = 0;
      const px = player?.x ?? cat.mesh.position.x;
      const pz = player?.z ?? cat.mesh.position.z;
      cat.mesh.userData.circleAngle = Math.atan2(cat.mesh.position.x - px, cat.mesh.position.z - pz);
    },
    tick(time, dt, santaHere, avatars = []) {
      cats.forEach((cat) => {
        const mesh = cat.mesh;
        if (mesh.userData.circleActive && avatars[0]) {
          const dir = mesh.userData.circleDir || -1;
          const stepAngle = dt * 1.7;
          mesh.userData.circleAngle += stepAngle * dir;
          mesh.userData.circleTraveled += stepAngle;
          const target = avatars[0];
          const radius = 1.22;
          const destX = target.x + Math.sin(mesh.userData.circleAngle) * radius;
          const destZ = target.z + Math.cos(mesh.userData.circleAngle) * radius;
          const dx = destX - mesh.position.x;
          const dz = destZ - mesh.position.z;
          const dist = Math.hypot(dx, dz);
          const step = Math.min(dist, 1.85 * dt);
          if (dist > 0.001) {
            mesh.position.x += (dx / dist) * step;
            mesh.position.z += (dz / dist) * step;
          }
          const face = Math.atan2(
            Math.cos(mesh.userData.circleAngle) * dir,
            -Math.sin(mesh.userData.circleAngle) * dir
          );
          let turn = face - mesh.rotation.y;
          while (turn > Math.PI) turn -= Math.PI * 2;
          while (turn < -Math.PI) turn += Math.PI * 2;
          mesh.rotation.y += turn * Math.min(1, dt * 8);
          mesh.position.y = Math.abs(Math.sin(time * 6.2)) * 0.028;
          mesh.rotation.z = 0.06 * dir;
          if (mesh.userData.head) mesh.userData.head.rotation.y = -0.28 * dir;
          mesh.userData.legs?.forEach((leg, index) => {
            leg.position.y = 0.05 + Math.abs(Math.sin(time * 7.4 + index * 0.9)) * 0.028;
          });
          if (mesh.userData.tail) {
            mesh.userData.tail.rotation.x = -0.55;
            mesh.userData.tail.rotation.z = Math.sin(time * 5.2) * 0.28;
          }
          if (mesh.userData.circleTraveled >= Math.PI * 4) {
            mesh.userData.circleActive = false;
            mesh.position.y = 0;
            mesh.rotation.z = 0;
          }
          keepCatApart(mesh, avatars, 1.05);
          keepCatOffPoufs(mesh);
          return;
        }

        mesh.position.y = 0;
        mesh.rotation.z = 0;
        if (mesh.userData.head) {
          mesh.userData.head.rotation.z = 0;
          mesh.userData.head.rotation.y = 0;
        }
        if (mesh.userData.tail) mesh.userData.tail.rotation.x = 0;
        wander(mesh, cat.path, 0.55, time, dt);
        keepCatApart(mesh, avatars);
        keepCatOffPoufs(mesh);
      });

      santaIndoor.visible = santaHere;
      santaOutdoor.visible = santaHere;
      if (santaHere) {
        santaIndoor.position.y = Math.sin(time * 2) * 0.03;
        santaIndoor.rotation.y = Math.PI / 2 + Math.sin(time * 1.2) * 0.08;
        santaOutdoor.position.y = terrainHeight(-4.2, -16.4) + Math.sin(time * 2) * 0.03;
      }
    }
  };
}

export function isSantaHour(now = new Date()) {
  const hour = now.getHours();
  return hour === 0 || hour === 12;
}

export function santaIsHere(gameCleared = false, now = new Date()) {
  return Boolean(gameCleared) || isSantaHour(now);
}

export function santaCountdown(gameCleared = false, now = new Date()) {
  if (santaIsHere(gameCleared, now)) {
    return gameCleared && !isSantaHour(now)
      ? '通关惊喜：圣诞老人来了，去壁炉边或屋外看看。'
      : '圣诞老人已经来了，去壁炉边或屋外看看。';
  }
  const next = new Date(now);
  if (now.getHours() < 12) next.setHours(12, 0, 0, 0);
  else next.setHours(24, 0, 0, 0);
  const mins = Math.max(0, Math.round((next - now) / 60000));
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return hours > 0
    ? `圣诞老人会在通关或 12 点出现，还有 ${hours} 小时 ${rest} 分`
    : `圣诞老人会在通关或 12 点出现，还有 ${rest} 分`;
}
