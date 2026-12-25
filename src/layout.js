export const TREE_SPOT = { x: 0, z: -3.15 };
export const SOFA_SPOT = { x: 0, z: 1.22 };
export const SOFA_BOX = { minX: -1.6, maxX: 1.6, minZ: 1.55, maxZ: 2.75 };
export const SOFA_PLACE_RANGE = 2.2;
export const SOFA_THROW_RANGE = 4.8;
export const THROW_CHARGE_MS = 1100;
export const SOFA_SLOTS = [
  { x: -0.84, y: 0.73, z: 2.18 },
  { x: -0.42, y: 0.73, z: 2.18 },
  { x: 0, y: 0.73, z: 2.18 },
  { x: 0.42, y: 0.73, z: 2.18 },
  { x: 0.84, y: 0.73, z: 2.18 }
];
export const PORTAL_IN = { x: 0, z: -5.15 };
export const PORTAL_OUT = { x: 0, z: -7.5 };
export const OUTDOOR_SPAWN = { x: 0, z: -10.6 };
export const INDOOR_SPAWN = { x: 0.4, z: -4.4 };
export const RITUAL_LEFT = { x: -1.35, z: -3.15 };
export const RITUAL_RIGHT = { x: 1.35, z: -3.15 };
export const SLED_START = { x: 1.6, z: -13.0 };
export const SLED_FINISH = { x: 0.2, z: -47.5 };

export const BELL_PICKUPS = [
  { id: 'bell-0', x: -4.4, z: 3.6, color: 'gold', trait: 'plain', name: '金铃' },
  { id: 'bell-1', x: 4.6, z: 1.4, color: 'red', trait: 'echo', name: '回声铃' },
  { id: 'bell-2', x: -2.4, z: -1.6, color: 'green', trait: 'frost', name: '霜铃' },
  { id: 'bell-3', x: 3.2, z: -2.4, color: 'blue', trait: 'choir', name: '合唱铃' },
  { id: 'bell-4', x: 6.1, z: -1.8, color: 'gold', trait: 'duet', name: '双人铃' },
  { id: 'bell-5', x: -6.0, z: 2.6, color: 'red', trait: 'plain', name: '暖铃' }
];

export const BELL_HOOKS = [
  { id: 'hook-0', x: -2.4, z: 5.12, color: 'gold' },
  { id: 'hook-1', x: -1.2, z: 5.12, color: 'red' },
  { id: 'hook-2', x: 0, z: 5.12, color: 'green' },
  { id: 'hook-3', x: 1.2, z: 5.12, color: 'blue' },
  { id: 'hook-4', x: 2.4, z: 5.12, color: 'gold' },
  { id: 'hook-5', x: 3.6, z: 5.12, color: 'red' }
];

export const BELL_HANG_RANGE = 5.4;

export const HIDDEN_GIFTS = [
  { id: 'gift-0', x: 0.18, z: 0.92, type: 'warm', special: true, name: '暖光礼物', hide: '桌下' },
  { id: 'gift-1', x: -5.15, z: 3.15, type: 'chime', special: true, name: '会响的礼物', hide: '扶手椅旁' },
  { id: 'gift-2', x: -2.85, z: -5.35, type: 'shy', special: true, name: '害羞礼物', hide: '窗帘后' },
  { id: 'gift-3', x: 6.85, z: 2.05, type: 'pair', special: true, name: '双人礼物', hide: '书架边' },
  { id: 'gift-4', x: -1.35, z: -2.15, type: 'drift', special: true, name: '会滑的礼物', hide: '地毯边' }
];

export const DECOY_GIFTS = [
  { id: 'decoy-0', x: 1.35, z: 3.15, type: 'decoy', special: false, name: '普通礼物' },
  { id: 'decoy-1', x: -4.6, z: 3.7, type: 'decoy', special: false, name: '普通礼物' },
  { id: 'decoy-2', x: 4.8, z: -1.2, type: 'decoy', special: false, name: '普通礼物' },
  { id: 'decoy-3', x: -1.6, z: 4.6, type: 'decoy', special: false, name: '普通礼物' },
  { id: 'decoy-4', x: 2.6, z: -4.4, type: 'decoy', special: false, name: '普通礼物' },
  { id: 'decoy-5', x: 5.6, z: 4.4, type: 'decoy', special: false, name: '普通礼物' }
];

export const ALL_GIFTS = [...HIDDEN_GIFTS, ...DECOY_GIFTS];

export const DECOR_TREES = [
  { x: -5.4, z: -17.2, r: 1.5 },
  { x: -7.2, z: -14, r: 1.0 },
  { x: 7.4, z: -15, r: 1.15 },
  { x: -10, z: -20, r: 1.4 },
  { x: 9, z: -21, r: 1.25 },
  { x: -8.2, z: -24, r: 1.55 },
  { x: 8.1, z: -26, r: 1.3 },
  { x: -8, z: -20, r: 1.2 },
  { x: 8.5, z: -21, r: 1.2 },
  { x: -9, z: -29, r: 1.25 },
  { x: 9.2, z: -32, r: 1.25 },
  { x: -8.4, z: -40, r: 1.3 },
  { x: 8.8, z: -43, r: 1.3 },
  { x: -7.5, z: -48, r: 1.2 },
  { x: 7.6, z: -50, r: 1.2 }
];

export const FIR_TREES = [
  { x: 0.05, z: -16.5, r: 0.86 },
  { x: -0.04, z: -23.6, r: 0.88 },
  { x: 0.06, z: -30.7, r: 0.88 },
  { x: -0.05, z: -37.8, r: 0.88 },
  { x: 0.04, z: -44.4, r: 0.86 },
  { x: -7.15, z: -16.0, r: 1.05 },
  { x: 7.2, z: -18.8, r: 1.08 },
  { x: -7.2, z: -22.8, r: 1.1 },
  { x: 7.25, z: -25.6, r: 1.05 },
  { x: -7.25, z: -29.4, r: 1.12 },
  { x: 7.2, z: -32.6, r: 1.08 },
  { x: -7.2, z: -36.6, r: 1.1 },
  { x: 7.25, z: -39.6, r: 1.06 },
  { x: -7.15, z: -43.2, r: 1.08 },
  { x: 7.15, z: -46.2, r: 1.1 },
  { x: -7.1, z: -49.0, r: 1.05 },
  { x: 7.05, z: -49.6, r: 1.02 }
];

export const SNOW_PILES = [
  { x: 1.7, z: -15.2, r: 1.12 },
  { x: 0.1, z: -20.1, r: 1.18 },
  { x: -3.05, z: -24.4, r: 1.14 },
  { x: 0.05, z: -27.0, r: 1.18 },
  { x: 3.05, z: -31.5, r: 1.14 },
  { x: -0.05, z: -34.0, r: 1.18 },
  { x: -3.05, z: -38.5, r: 1.14 },
  { x: 0.1, z: -41.0, r: 1.16 }
];

export const SLED_PATH = [
  { x: 1.6, z: -13.0 },
  { x: 3.2, z: -16.8 },
  { x: 3.25, z: -19.0 },
  { x: -3.15, z: -21.2 },
  { x: -3.2, z: -25.8 },
  { x: 3.15, z: -28.2 },
  { x: 3.2, z: -32.8 },
  { x: -3.15, z: -35.2 },
  { x: -3.2, z: -39.8 },
  { x: 3.15, z: -42.2 },
  { x: 3.2, z: -45.8 },
  { x: 0.2, z: -47.5 }
];

export const SLED_STARS = [
  { id: 'sled-0', x: 3.25, z: -19.0 },
  { id: 'sled-1', x: -3.2, z: -25.8 },
  { id: 'sled-2', x: 3.2, z: -32.8 },
  { id: 'sled-3', x: -3.2, z: -39.8 }
];
export const SLED_STAR_POINTS = 100;

export const POUFS = [
  { x: -4.7, z: 2.55, r: 0.42 },
  { x: 2.3, z: 2.7, r: 0.42 }
];

export const SEATS = [
  { id: 'sofa-0', kind: 'sofa', x: -0.52, z: 2.08, y: 0.4, standX: -0.52, standZ: 1.12, range: 1.85, face: Math.PI },
  { id: 'sofa-1', kind: 'sofa', x: 0.52, z: 2.08, y: 0.4, standX: 0.52, standZ: 1.12, range: 1.85, face: Math.PI },
  { id: 'pouf-0', kind: 'pouf', x: -4.7, z: 2.55, y: 0.3, standX: -4.7, standZ: 1.82, range: 1.35, face: Math.PI },
  { id: 'pouf-1', kind: 'pouf', x: 2.3, z: 2.7, y: 0.3, standX: 2.3, standZ: 1.95, range: 1.35, face: Math.PI }
];

export const WALL_STEPS = [
  { id: 'step-0', x: 6.38, z: 2.42, y: 0.26, hx: 0.4, hz: 0.28, color: '#8d2430' },
  { id: 'step-1', x: 6.38, z: 2.98, y: 0.5, hx: 0.4, hz: 0.28, color: '#2f6d48' },
  { id: 'step-2', x: 6.38, z: 3.54, y: 0.74, hx: 0.4, hz: 0.28, color: '#d4af61' }
];

export const BELL_COLORS = {
  gold: 0xe8c27a,
  red: 0xd45454,
  green: 0x5fbf7a,
  blue: 0x7eafff
};

export function dist2(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}

export function pushOutOfPoufs(x, z, radius = 0.32) {
  let nx = x;
  let nz = z;
  POUFS.forEach((pouf) => {
    const dx = nx - pouf.x;
    const dz = nz - pouf.z;
    const dist = Math.hypot(dx, dz);
    const reach = pouf.r + radius;
    if (dist >= reach) return;
    if (dist < 1e-4) {
      nx = pouf.x + reach;
      return;
    }
    const push = (reach - dist) / dist;
    nx += dx * push;
    nz += dz * push;
  });
  return { x: nx, z: nz };
}

export function indoorHeight(x, z) {
  let y = 0;
  WALL_STEPS.forEach((step) => {
    if (Math.abs(x - step.x) <= step.hx && Math.abs(z - step.z) <= step.hz) {
      y = Math.max(y, step.y);
    }
  });
  return y;
}

export function canClimbTo(x, z, currentY = 0) {
  return indoorHeight(x, z) - currentY <= 0.3;
}

export function nearestSeat(x, z) {
  return SEATS
    .map((seat) => ({ seat, dist: dist2(x, z, seat.x, seat.z) }))
    .filter((item) => item.dist < item.seat.range)
    .sort((a, b) => a.dist - b.dist)[0] || null;
}

export function distToSofa(x, z) {
  const nx = Math.min(SOFA_BOX.maxX, Math.max(SOFA_BOX.minX, x));
  const nz = Math.min(SOFA_BOX.maxZ, Math.max(SOFA_BOX.minZ, z));
  return Math.hypot(x - nx, z - nz);
}

export function throwPowerNeeded(dist, range, closeEnough = 1.15) {
  if (dist <= closeEnough) return 0.12;
  return Math.min(1, Math.max(0.22, dist / range));
}

export function isOutdoors(z) {
  return z < -6.55;
}

export function terrainHeight(x, z) {
  if (z > -8.2) return 0;
  const t = Math.min(1, Math.max(0, (-z - 8.2) / 42));
  const downhill = 2.35 * (1 - t);
  const hills =
    Math.sin(x * 0.28) * 0.42 +
    Math.sin(z * 0.19) * 0.55 +
    Math.cos((x * 0.7 + z) * 0.16) * 0.28;
  return Math.max(0.02, downhill + hills * (0.35 + t * 0.7));
}

export function terrainSlope(x, z, yaw) {
  const ahead = 0.7;
  const here = terrainHeight(x, z);
  const next = terrainHeight(x + Math.sin(yaw) * ahead, z - Math.cos(yaw) * ahead);
  return here - next;
}

export const COURSE_TREES = [...FIR_TREES, ...DECOR_TREES];
