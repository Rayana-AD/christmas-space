import express from 'express';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import {
  BELL_HANG_RANGE,
  BELL_HOOKS,
  BELL_PICKUPS,
  ALL_GIFTS,
  COURSE_TREES,
  SNOW_PILES,
  HIDDEN_GIFTS,
  SOFA_SLOTS,
  SOFA_THROW_RANGE,
  INDOOR_SPAWN,
  OUTDOOR_SPAWN,
  PORTAL_IN,
  PORTAL_OUT,
  RITUAL_LEFT,
  RITUAL_RIGHT,
  SLED_FINISH,
  SLED_START,
  SLED_STAR_POINTS,
  SLED_STARS,
  dist2,
  distToSofa,
  isOutdoors,
  terrainHeight,
  terrainSlope,
  throwPowerNeeded
} from './src/layout.js';

const PORT = Number(process.env.PORT) || 3780;
const HOST = '0.0.0.0';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: true } });
const players = new Map();

function emptyFlags(list) {
  return Object.fromEntries(list.map((item) => [item.id, false]));
}

function createGameState() {
  return {
    bellsTaken: emptyFlags(BELL_PICKUPS),
    bellsHung: emptyFlags(BELL_PICKUPS),
    hooksHung: emptyFlags(BELL_HOOKS),
    gifts: Object.fromEntries(ALL_GIFTS.map((gift) => [gift.id, {
      ...gift,
      found: false,
      onSofa: false,
      visible: gift.type !== 'shy',
      carriedBy: null,
      y: 0,
      vx: 0,
      vz: 0,
      homeX: gift.x,
      homeZ: gift.z
    }])),
    bells: Object.fromEntries(BELL_PICKUPS.map((bell) => [bell.id, { x: bell.x, z: bell.z }])),
    carrying: {},
    carryingBell: {},
    carryingGift: {},
    ritual: { left: null, right: null, progress: 0 },
    treeLit: false,
    sledStars: emptyFlags(SLED_STARS),
    score: 0,
    sled: {
      x: SLED_START.x,
      z: SLED_START.z,
      y: terrainHeight(SLED_START.x, SLED_START.z),
      yaw: 0,
      pitch: 0,
      speed: 0,
      riders: [],
      finished: false
    },
    lastDuetAt: 0,
    message: '欢迎来到平安夜小屋。特别礼物要捡起来放到沙发上，彩铃要挂同色挂钩。'
  };
}

let game = createGameState();

function findSpot(list, id) {
  return list.find((item) => item.id === id);
}

function nearbyPlayers(x, z, radius, exceptId) {
  return [...players.values()].filter((player) => player.id !== exceptId && dist2(player.x, player.z, x, z) < radius);
}

function refreshGiftVisibility() {
  ALL_GIFTS.forEach((gift) => {
    const live = game.gifts[gift.id];
    if (live.carriedBy || live.found || live.onSofa) {
      live.visible = true;
      return;
    }
    if (gift.type === 'shy') {
      live.visible = [...players.values()].filter((player) => dist2(player.x, player.z, live.x, live.z) < 4.2).length >= 2;
    } else {
      live.visible = true;
    }
  });
}

function specialFoundCount() {
  return HIDDEN_GIFTS.filter((gift) => game.gifts[gift.id].found).length;
}

function resetSledIfIdle() {
  if (game.sled.riders.length) return;
  game.sled.x = SLED_START.x;
  game.sled.z = SLED_START.z;
  game.sled.y = terrainHeight(SLED_START.x, SLED_START.z);
  game.sled.yaw = 0;
  game.sled.pitch = 0;
  game.sled.speed = 0;
  game.sled.steer = 0;
  game.sled.yawRate = 0;
}

function collectSledStar(id, playerName = '') {
  if (!id || game.sledStars[id]) return false;
  game.sledStars[id] = true;
  game.score = (game.score || 0) + SLED_STAR_POINTS;
  const stars = Object.values(game.sledStars).filter(Boolean).length;
  game.message = `${playerName ? `${playerName} ` : ''}摘到杉林星，+${SLED_STAR_POINTS} 积分。现在 ${game.score} 分，星星 ${stars}/4。`;
  return true;
}

function broadcastGame() {
  refreshGiftVisibility();
  io.emit('game', game);
}

function publicPlayer(player) {
  return {
    id: player.id,
    name: player.name,
    avatar: player.avatar,
    x: player.x,
    y: player.y,
    z: player.z,
    rot: player.rot,
    moving: player.moving,
    sit: player.sit || null
  };
}

io.on('connection', (socket) => {
  socket.on('join', (payload = {}) => {
    const name = String(payload.name || '旅人').trim().slice(0, 16) || '旅人';
    const avatar = payload.avatar === 'girl' ? 'girl' : 'boy';
    const player = {
      id: socket.id,
      name,
      avatar,
      x: 2.1 + (Math.random() - 0.5) * 1.2,
      y: 0,
      z: 0.4 + Math.random() * 0.5,
      rot: 0,
      moving: false,
      sit: null
    };
    players.set(socket.id, player);
    socket.emit('welcome', {
      id: socket.id,
      you: publicPlayer(player),
      players: [...players.values()].map(publicPlayer),
      game
    });
    socket.broadcast.emit('player-joined', publicPlayer(player));
  });

  socket.on('state', (state = {}) => {
    const player = players.get(socket.id);
    if (!player) return;
    player.x = Number(state.x) || 0;
    player.y = Number.isFinite(Number(state.y)) ? Number(state.y) : 0;
    player.z = Number(state.z) || 0;
    player.rot = Number(state.rot) || 0;
    player.moving = Boolean(state.moving);
    player.sit = typeof state.sit === 'string' ? state.sit : null;
    socket.broadcast.emit('state', publicPlayer(player));
  });

  socket.on('ritual', ({ side, active }) => {
    if (side !== 'left' && side !== 'right') return;
    if (active) game.ritual[side] = socket.id;
    else if (game.ritual[side] === socket.id) game.ritual[side] = null;
  });

  socket.on('sled-input', (input = {}) => {
    const seat = game.sled.riders.indexOf(socket.id);
    if (seat < 0) return;
    game.sled.inputs = game.sled.inputs || {};
    game.sled.inputs[socket.id] = {
      steer: Number(input.steer) || 0,
      throttle: Number(input.throttle) || 0
    };
  });

  socket.on('interact', (payload = {}) => {
    const player = players.get(socket.id);
    if (!player) return;
    const { type, id } = payload;
    const carry = game.carrying[socket.id] || null;

    if (type === 'portal-out' && dist2(player.x, player.z, PORTAL_IN.x, PORTAL_IN.z) < 2.7) {
      player.x = OUTDOOR_SPAWN.x;
      player.z = OUTDOOR_SPAWN.z;
      socket.emit('teleport', { x: player.x, z: player.z, outdoors: true });
      game.message = `${player.name} 穿过魔法窗，来到了星空雪原。`;
    }

    if (type === 'portal-in' && dist2(player.x, player.z, PORTAL_OUT.x, PORTAL_OUT.z) < 1.6) {
      player.x = INDOOR_SPAWN.x;
      player.z = INDOOR_SPAWN.z;
      socket.emit('teleport', { x: player.x, z: player.z, outdoors: false });
      game.message = `${player.name} 带着一身雪花回到了小屋。`;
    }

    if (type === 'pickup-bell' && !carry) {
      const spot = findSpot(BELL_PICKUPS, id);
      const pos = game.bells[id] || spot;
      if (spot && pos && !game.bellsTaken[id] && !game.bellsHung[id] && dist2(player.x, player.z, pos.x, pos.z) < 1.5) {
        game.bellsTaken[id] = true;
        game.carrying[socket.id] = 'bell';
        game.carryingBell[socket.id] = id;
        game.message = `${player.name} 捡起了${spot.name}。带到同色挂钩前就能挂上。`;
      }
    }

    if (type === 'hang-bell' && carry === 'bell') {
      const bell = findSpot(BELL_PICKUPS, game.carryingBell[socket.id]);
      const requested = findSpot(BELL_HOOKS, id);
      const matching = BELL_HOOKS
        .filter((hook) => bell && hook.color === bell.color && !game.hooksHung[hook.id])
        .map((hook) => ({ hook, dist: dist2(player.x, player.z, hook.x, hook.z) }))
        .filter((item) => item.dist < BELL_HANG_RANGE + 0.8)
        .sort((a, b) => a.dist - b.dist)[0];
      const hook = matching?.hook || requested;
      const hookId = hook?.id;
      const hookDist = hook ? dist2(player.x, player.z, hook.x, hook.z) : Infinity;
      if (hook && bell && hookId && !game.hooksHung[hookId] && hookDist < BELL_HANG_RANGE + 0.8) {
        const alone = players.size < 2;
        const power = Number(payload.power);
        const needed = throwPowerNeeded(hookDist, BELL_HANG_RANGE + 0.8, 1.35);
        if (hook.color !== bell.color) {
          game.message = `${bell.name}要挂在同色挂钩上。`;
        } else if (Number.isFinite(power) && power + 0.03 < needed) {
          game.message = '力气小了，按住互动键多蓄一会儿，再把彩铃抛上去。';
        } else if (!alone && bell.trait === 'echo' && nearbyPlayers(player.x, player.z, 3.2, socket.id).length < 1) {
          game.message = '回声铃需要另一位朋友站在附近，一起听它响。';
        } else if (!alone && bell.trait === 'duet' && nearbyPlayers(player.x, player.z, 3.4, socket.id).length < 1) {
          game.message = '双人铃需要另一位朋友站在旁边，一起把它挂上。';
        } else if (!alone && bell.trait === 'choir' && nearbyPlayers(player.x, player.z, 3.6, socket.id).length < 1) {
          game.message = '合唱铃需要另一位朋友在附近一起唱。';
        } else {
          game.hooksHung[hookId] = true;
          game.bellsHung[bell.id] = true;
          game.carrying[socket.id] = null;
          game.carryingBell[socket.id] = null;
          const hung = Object.values(game.hooksHung).filter(Boolean).length;
          game.message = hung === 6
            ? '通关：彩铃都挂好了，小屋响起温暖的和声。'
            : `${player.name} 把${bell.name}挂上了同色挂钩${bell.trait === 'frost' ? '，霜花亮起来' : ''}。`;
        }
      }
    }

    if ((type === 'pickup-gift' || type === 'find-gift') && !carry) {
      const live = game.gifts[id];
      if (live && !live.carriedBy && !live.onSofa && live.visible && dist2(player.x, player.z, live.x, live.z) < 1.5) {
        if (live.type === 'shy' && !live.visible) {
          game.message = '害羞礼物躲起来了，需要两个人一起靠近。';
        } else if (live.type === 'pair' && nearbyPlayers(live.x, live.z, 2.2, socket.id).length < 1) {
          game.message = '双人礼物要两位朋友同时站在旁边才能捡起。';
        } else {
          live.carriedBy = socket.id;
          game.carrying[socket.id] = 'gift';
          game.carryingGift[socket.id] = id;
          if (live.special) {
            game.message = `${player.name} 捡起了特别礼物·${live.name}。带到沙发附近，按住互动键蓄力后抛上去。`;
          } else if (live.type === 'decoy') {
            game.message = '这是普通礼物，只是干扰。特别礼物带着金色星星，要放到沙发上。';
          } else {
            game.message = `${player.name} 捡起了礼物。按 E 可以放下。`;
          }
        }
      }
    }

    if (type === 'place-gift' && carry === 'gift') {
      const giftId = game.carryingGift[socket.id];
      const live = game.gifts[giftId];
      const sofaDist = distToSofa(player.x, player.z);
      const power = Number(payload.power);
      const needed = throwPowerNeeded(sofaDist, SOFA_THROW_RANGE, 1.2);
      if (live?.special && sofaDist < SOFA_THROW_RANGE && Number.isFinite(power) && power + 0.03 < needed) {
        game.message = '力气小了，按住互动键多蓄一会儿，再把礼物抛到沙发上。';
      } else if (live?.special && sofaDist < SOFA_THROW_RANGE) {
        const slot = SOFA_SLOTS[specialFoundCount()] || SOFA_SLOTS[SOFA_SLOTS.length - 1];
        live.carriedBy = null;
        live.onSofa = true;
        live.found = true;
        live.visible = true;
        live.x = slot.x;
        live.y = slot.y;
        live.z = slot.z;
        live.homeX = slot.x;
        live.homeZ = slot.z;
        game.carrying[socket.id] = null;
        game.carryingGift[socket.id] = null;
        const found = specialFoundCount();
        game.message = found === 5
          ? '通关：特别礼物都放到沙发上了，捉迷藏结束！'
          : `${player.name} 把特别礼物·${live.name}放到了沙发上。`;
      }
    }

    if (type === 'drop-item' && carry) {
      const dropX = player.x + Math.sin(player.rot || 0) * 0.55;
      const dropZ = player.z + Math.cos(player.rot || 0) * 0.55;
      if (carry === 'bell') {
        const bellId = game.carryingBell[socket.id];
        if (bellId && game.bells[bellId]) {
          game.bells[bellId].x = dropX;
          game.bells[bellId].z = dropZ;
          game.bellsTaken[bellId] = false;
        }
        game.carrying[socket.id] = null;
        game.carryingBell[socket.id] = null;
        game.message = `${player.name} 放下了彩铃。`;
      } else if (carry === 'gift') {
        const giftId = game.carryingGift[socket.id];
        const live = game.gifts[giftId];
        if (live) {
          live.carriedBy = null;
          live.x = dropX;
          live.y = 0;
          live.z = dropZ;
          live.homeX = dropX;
          live.homeZ = dropZ;
          live.visible = true;
        }
        game.carrying[socket.id] = null;
        game.carryingGift[socket.id] = null;
        game.message = `${player.name} 放下了礼物。`;
      }
    }

    if (type === 'mount-sled') {
      if (game.sled.riders.includes(socket.id)) return;
      if (game.sled.riders.length >= 2) {
        game.message = '雪橇已经坐满两位朋友了。';
      } else if (dist2(player.x, player.z, game.sled.x, game.sled.z) < 1.8) {
        game.sled.riders.push(socket.id);
        socket.emit('sled-seat', { seat: game.sled.riders.length - 1 });
        game.message = game.sled.riders.length === 1
          ? `${player.name} 坐上了雪橇。单人：W 加速，S 刹车，A 左转，D 右转，可以同时按。同伴也可以再坐上来。`
          : '双人雪橇出发！前座转向，后座控制快慢。';
      }
    }

    if (type === 'dismount-sled') {
      game.sled.riders = game.sled.riders.filter((id) => id !== socket.id);
      socket.emit('sled-seat', { seat: -1 });
      resetSledIfIdle();
    }

    if (type === 'sled-star') {
      const spot = findSpot(SLED_STARS, id);
      if (spot && dist2(game.sled.x, game.sled.z, spot.x, spot.z) < 1.6) {
        collectSledStar(id, player.name);
      }
    }

    broadcastGame();
  });

  socket.on('voice-offer', ({ to, sdp }) => {
    if (to && sdp) io.to(to).emit('voice-offer', { from: socket.id, sdp });
  });
  socket.on('voice-answer', ({ to, sdp }) => {
    if (to && sdp) io.to(to).emit('voice-answer', { from: socket.id, sdp });
  });
  socket.on('voice-ice', ({ to, candidate }) => {
    if (to && candidate) io.to(to).emit('voice-ice', { from: socket.id, candidate });
  });

  socket.on('disconnect', () => {
    if (!players.has(socket.id)) return;
    players.delete(socket.id);
    if (game.carrying[socket.id] === 'bell') {
      const bellId = game.carryingBell[socket.id];
      if (bellId) game.bellsTaken[bellId] = false;
    }
    if (game.carrying[socket.id] === 'gift') {
      const giftId = game.carryingGift[socket.id];
      if (giftId && game.gifts[giftId]) game.gifts[giftId].carriedBy = null;
    }
    if (game.ritual.left === socket.id) game.ritual.left = null;
    if (game.ritual.right === socket.id) game.ritual.right = null;
    game.sled.riders = game.sled.riders.filter((id) => id !== socket.id);
    resetSledIfIdle();
    delete game.carrying[socket.id];
    delete game.carryingBell[socket.id];
    delete game.carryingGift[socket.id];
    socket.broadcast.emit('player-left', socket.id);
    broadcastGame();
  });
});

setInterval(() => {
  ALL_GIFTS.forEach((gift) => {
    const live = game.gifts[gift.id];
    if (live.carriedBy) {
      const carrier = players.get(live.carriedBy);
      if (carrier) {
        live.x = carrier.x;
        live.z = carrier.z;
      }
      return;
    }
    if (gift.type === 'drift' && !live.found && !live.onSofa && !live.carriedBy) {
      const nearest = [...players.values()].sort((a, b) => dist2(a.x, a.z, live.x, live.z) - dist2(b.x, b.z, live.x, live.z))[0];
      let tx = Math.cos(Date.now() / 2400) * 1.15;
      let tz = Math.sin(Date.now() / 2400) * 0.85;
      if (nearest && dist2(nearest.x, nearest.z, live.x, live.z) < 2.4) {
        tx = live.x - nearest.x;
        tz = live.z - nearest.z;
      } else {
        tx = live.homeX + tx - live.x;
        tz = live.homeZ + tz - live.z;
      }
      const mag = Math.hypot(tx, tz) || 1;
      live.vx += ((tx / mag) * 0.55 - live.vx) * 0.08;
      live.vz += ((tz / mag) * 0.55 - live.vz) * 0.08;
      live.x = Math.max(-6.4, Math.min(6.4, live.x + live.vx * 0.08));
      live.z = Math.max(-5.1, Math.min(5.1, live.z + live.vz * 0.08));
    }
  });

  const leftPlayer = players.get(game.ritual.left);
  const rightPlayer = players.get(game.ritual.right);
  const leftOk = leftPlayer && dist2(leftPlayer.x, leftPlayer.z, RITUAL_LEFT.x, RITUAL_LEFT.z) < 1.15;
  const rightOk = rightPlayer && dist2(rightPlayer.x, rightPlayer.z, RITUAL_RIGHT.x, RITUAL_RIGHT.z) < 1.15;
  if (!game.treeLit && leftOk && rightOk && game.ritual.left !== game.ritual.right) {
    game.ritual.progress = Math.min(1, game.ritual.progress + 0.08);
    if (game.ritual.progress >= 1) {
      game.treeLit = true;
      game.message = '通关：两位朋友一起施法，圣诞树亮起来了。';
    }
  } else if (!game.treeLit) {
    game.ritual.progress = Math.max(0, game.ritual.progress - 0.04);
  }

  if (game.sled.riders.length) {
    const inputs = game.sled.riders.map((id) => game.sled.inputs?.[id] || { steer: 0, throttle: 0 });
    const steer = game.sled.riders.length === 1 ? inputs[0].steer : inputs[0].steer;
    const throttle = game.sled.riders.length === 1 ? inputs[0].throttle : inputs[1].throttle;
    const slope = terrainSlope(game.sled.x, game.sled.z, game.sled.yaw);
    const prevYaw = game.sled.yaw;
    game.sled.steer = steer;
    game.sled.speed += throttle * 0.22;
    game.sled.speed *= 0.988;
    game.sled.speed = Math.max(-0.4, Math.min(8.4, game.sled.speed + 0.03 + slope * 0.26));
    game.sled.yaw += steer * 0.052;
    game.sled.yawRate = game.sled.yaw - prevYaw;
    game.sled.pitch = Math.max(-0.32, Math.min(0.32, slope * 0.4));
    game.sled.x += Math.sin(game.sled.yaw) * game.sled.speed * 0.05;
    game.sled.z -= Math.cos(game.sled.yaw) * game.sled.speed * 0.05;
    game.sled.x = Math.max(-11.5, Math.min(11.5, game.sled.x));
    game.sled.z = Math.max(-51, Math.min(-12.4, game.sled.z));
    COURSE_TREES.forEach((tree) => {
      const d = dist2(game.sled.x, game.sled.z, tree.x, tree.z);
      const radius = tree.r + 1.15;
      if (d < radius) {
        game.sled.speed *= 0.5;
        const push = (radius + 0.04 - d) / (d || 1);
        game.sled.x += (game.sled.x - tree.x) * push;
        game.sled.z += (game.sled.z - tree.z) * push;
      }
    });
    SNOW_PILES.forEach((pile) => {
      if (dist2(game.sled.x, game.sled.z, pile.x, pile.z) < pile.r + 0.35) {
        game.sled.speed *= 0.94;
      }
    });
    game.sled.y = terrainHeight(game.sled.x, game.sled.z);
    game.sled.riders.forEach((id, seat) => {
      const rider = players.get(id);
      if (!rider) return;
      rider.x = game.sled.x;
      rider.z = game.sled.z + (seat === 0 ? -0.35 : 0.35);
      rider.y = game.sled.y;
      io.to(id).emit('teleport', { x: rider.x, z: rider.z, y: rider.y, outdoors: true, sledding: true });
    });
    SLED_STARS.forEach((star) => {
      if (!game.sledStars[star.id] && dist2(game.sled.x, game.sled.z, star.x, star.z) < 1.85) {
        collectSledStar(star.id);
      }
    });
    if (!game.sled.finished && dist2(game.sled.x, game.sled.z, SLED_FINISH.x, SLED_FINISH.z) < 2.6) {
      game.sled.finished = true;
      game.sled.speed = 0;
      game.message = '通关：双人雪橇穿过杉林，到达了终点法阵。';
    }
  } else {
    resetSledIfIdle();
  }

  broadcastGame();
}, 80);

app.get('/health', (_req, res) => {
  res.json({ ok: true, players: players.size });
});

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(rootDir, 'dist');
const isProd = process.env.NODE_ENV === 'production';

if (isProd) {
  app.use(express.static(distDir));
  app.use((_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  const vite = await createViteServer({
    server: { middlewareMode: true, allowedHosts: true },
    appType: 'spa'
  });
  app.use(vite.middlewares);
}

httpServer.listen(PORT, HOST, () => {
  console.log(`平安夜小屋已打开: http://127.0.0.1:${PORT}`);
});
