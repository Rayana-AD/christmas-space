import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { animateAvatar, createAvatar } from './avatars.js';
import { createNetwork } from './network.js';
import { createWorld, resolveCollision } from './scene.js';
import { VoiceChat } from './voice.js';
import { clearedFlags, createGameWorld, guideFor, guideTarget, nearestInteractable, questLines, warmthHint } from './games.js';
import { COURSE_TREES, RITUAL_LEFT, RITUAL_RIGHT, SEATS, THROW_CHARGE_MS, canClimbTo, dist2, indoorHeight, isOutdoors, terrainHeight, terrainSlope } from './layout.js';
import { ChristmasMusic } from './music.js';
import { createBurst, createGuideMarker } from './fx.js';
import { createNpcWorld, santaCountdown, santaIsHere } from './npcs.js';

const canvas = document.querySelector('#scene');
const lobby = document.querySelector('#lobby');
const hud = document.querySelector('#hud');
const enterBtn = document.querySelector('#enter-btn');
const nameInput = document.querySelector('#name-input');
const muteBtn = document.querySelector('#mute-btn');
const musicBtn = document.querySelector('#music-btn');
const volumeSlider = document.querySelector('#volume-slider');
const songTitle = document.querySelector('#song-title');
const scoreText = document.querySelector('#score-text');
const shareBtn = document.querySelector('#share-btn');
const playerCount = document.querySelector('#player-count');
const voiceStatus = document.querySelector('#voice-status');
const stick = document.querySelector('#stick');
const stickKnob = document.querySelector('#stick-knob');
const questList = document.querySelector('#quest-list');
const gameMessage = document.querySelector('#game-message');
const guideText = document.querySelector('#guide-text');
const warmthText = document.querySelector('#warmth-text');
const interactPrompt = document.querySelector('#interact-prompt');
const interactBtn = document.querySelector('#interact-btn');
const throwMeter = document.querySelector('#throw-meter');
const throwMeterFill = document.querySelector('#throw-meter-fill');
const questPanel = document.querySelector('#quest-panel');
const questToggle = document.querySelector('#quest-toggle');
const touchHint = document.querySelector('#touch-hint');
const desktopHint = document.querySelector('#desktop-hint');
const sledPad = document.querySelector('#sled-pad');
const sledHelp = document.querySelector('#sled-help');
const magicFade = document.querySelector('#magic-fade');
const clearBanner = document.querySelector('#clear-banner');
const clearTitle = document.querySelector('#clear-title');
const clearDetail = document.querySelector('#clear-detail');
const santaHint = document.querySelector('#santa-hint');
const micOnBtn = document.querySelector('#mic-on-btn');
const micOffBtn = document.querySelector('#mic-off-btn');
const micTestBtn = document.querySelector('#mic-test-btn');
const micMeterFill = document.querySelector('#mic-meter-fill');
const micTestStatus = document.querySelector('#mic-test-status');
const hudMeterFill = document.querySelector('#hud-meter-fill');

function isTouchUi() {
  return window.matchMedia('(pointer: coarse)').matches
    || window.innerWidth <= 900
    || (window.innerWidth > window.innerHeight && window.innerHeight <= 540);
}

function syncTouchUi() {
  document.body.classList.toggle('touch-ui', isTouchUi());
}

syncTouchUi();

function touchCopy(text) {
  if (!isTouchUi() || !text) return text;
  return text
    .replaceAll('双击或按 E', '点「互动」')
    .replaceAll('按 E ', '点「互动」')
    .replaceAll('按 E', '点「互动」')
    .replaceAll('WASD', '摇杆')
    .replaceAll('A/D', '摇杆左右')
    .replaceAll('W 加速，S 刹车', '摇杆前后控制快慢');
}

let selectedAvatar = 'girl';
let micPreferred = true;
let lobbyStream = null;
let lobbyAnalyser = null;
let lobbyMeterData = null;
let lobbyAudioCtx = null;
document.querySelectorAll('.avatar-card').forEach((card) => {
  card.addEventListener('click', () => {
    selectedAvatar = card.dataset.avatar;
    document.querySelectorAll('.avatar-card').forEach((item) => item.classList.toggle('selected', item === card));
    music.unlock();
  });
});
lobby.addEventListener('pointerdown', () => {
  music.unlock();
});

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#070b16');

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(0, 2.4, 7.2);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.38, 0.45, 0.84));
composer.addPass(new OutputPass());

const world = createWorld(scene);
const games = createGameWorld(scene);
const npcs = createNpcWorld(scene);
const burst = createBurst(scene);
const guideMarker = createGuideMarker();
scene.add(guideMarker);
const music = new ChristmasMusic();

const keys = new Set();
const look = { yaw: 0, pitch: 0.18, dragging: false, lastX: 0, lastY: 0 };
const stickVec = { x: 0, y: 0 };
const local = {
  x: 2.2,
  z: 0.6,
  rot: 0,
  moving: false,
  avatar: null,
  id: null,
  sledding: false,
  sledSeat: -1,
  ridingHorse: false,
  sitting: null,
  y: 0
};
let gameState = {
  bellsTaken: {},
  bellsHung: {},
  hooksHung: {},
  gifts: {},
  carrying: {},
  carryingBell: {},
  carryingGift: {},
  bells: {},
  ritual: { progress: 0 },
  treeLit: false,
  sledStars: {},
  score: 0,
  sled: { x: 1.6, z: -13.0, yaw: 0, riders: [] },
  message: ''
};
let currentInteract = null;
const carryMarker = new THREE.Mesh(
  new THREE.SphereGeometry(0.1, 10, 10),
  new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffd27a, emissiveIntensity: 1.6 })
);
carryMarker.visible = false;
const remotes = new Map();

let socket = null;
let voice = null;
let entered = false;
let lastSend = 0;
let musicOn = true;
const storedVolume = localStorage.getItem('christmas-volume');
const savedVolume = storedVolume == null || storedVolume === '72' ? 32 : Number(storedVolume);
if (volumeSlider) volumeSlider.value = String(savedVolume);
music.setVolume(savedVolume / 100);
localStorage.setItem('christmas-volume', String(savedVolume));
let lastCleared = { bells: false, gifts: false, tree: false, sled: false };
let lastScore = 0;
let santaAnnounced = false;
let throwCharge = null;
const clock = new THREE.Clock();

function updateCount() {
  playerCount.textContent = `${remotes.size + (entered ? 1 : 0)} 人在屋里`;
}

function addRemote(player) {
  if (remotes.has(player.id) || player.id === socket?.id) return;
  const avatar = createAvatar(player.avatar, player.name);
  avatar.position.set(player.x, 0, player.z);
  avatar.rotation.y = player.rot;
  scene.add(avatar);
  remotes.set(player.id, { ...player, avatar, target: { ...player } });
  updateCount();
}

function removeRemote(id) {
  const remote = remotes.get(id);
  if (!remote) return;
  scene.remove(remote.avatar);
  remotes.delete(id);
  updateCount();
}

function showClear(title, detail) {
  clearTitle.textContent = title;
  clearDetail.textContent = detail;
  clearBanner.classList.remove('hidden');
  burst.play(local.x, 1.2, local.z);
  music.fanfare();
  flashMagic();
  setTimeout(() => clearBanner.classList.add('hidden'), 3200);
}

function applyGame(state) {
  gameState = state;
  games.apply(state);
  world.setIndoorTreeLit(Boolean(state.treeLit));
  questList.innerHTML = questLines(state).map((line) => `<li>${line}</li>`).join('');
  gameMessage.textContent = touchCopy(state.message || '跟着光标走，按 E 互动。');
  if (scoreText) scoreText.textContent = `积分 ${state.score || 0}`;
  if ((state.score || 0) > lastScore) music.chime();
  lastScore = state.score || 0;
  const cleared = clearedFlags(state);
  if (cleared.bells && !lastCleared.bells) showClear('彩铃通关', '同色挂钩都挂好了，小屋响起和声。');
  if (cleared.gifts && !lastCleared.gifts) showClear('礼物通关', '特别礼物都找到了，普通礼物只是干扰。');
  if (cleared.tree && !lastCleared.tree) showClear('圣诞树点亮', '两位朋友一起施法成功。');
  if (cleared.sled && !lastCleared.sled) showClear('雪橇到达终点', '穿过起伏杉林，雪橇稳稳停住。');
  lastCleared = cleared;
}

function flashMagic() {
  magicFade.classList.add('show');
  burst.play(local.x, 1.1, local.z);
  music.chime();
  setTimeout(() => magicFade.classList.remove('show'), 700);
}

function tryInteract() {
  if (!entered || !socket || !currentInteract) return;
  music.resume();
  if (currentInteract.type === 'dismount-sled') {
    socket.emit('interact', { type: 'dismount-sled' });
    local.sledding = false;
    local.sledSeat = -1;
    return;
  }
  if (currentInteract.type === 'mount-horse') {
    local.ridingHorse = true;
    local.x = world.horse.position.x;
    local.z = world.horse.position.z;
    local.rot = world.horse.rotation.y;
    world.horse.userData.riding = true;
    gameMessage.textContent = touchCopy('骑上木马啦，WASD 可以在屋里慢慢逛。');
    return;
  }
  if (currentInteract.type === 'dismount-horse') {
    local.ridingHorse = false;
    world.horse.userData.riding = false;
    const next = resolveCollision(world.horse.position.x - 0.9, world.horse.position.z + 0.4);
    local.x = next.x;
    local.z = next.z;
    gameMessage.textContent = '从木马上下来了。';
    return;
  }
  if (currentInteract.type === 'sit' || currentInteract.type === 'sit-taken') {
    sitDown(currentInteract.id);
    return;
  }
  if (currentInteract.type === 'stand') {
    standUp();
    return;
  }
  if (currentInteract.type === 'pet-cat') {
    const cat = npcs.cats.find((item) => item.id === currentInteract.id);
    npcs.petCat(cat, clock.elapsedTime, local);
    gameMessage.textContent = '小猫顺时针绕了你两圈，尾巴摇得很开心。';
    burst.play(local.x, 0.6, local.z);
    return;
  }
  if (currentInteract.type === 'portal-out' || currentInteract.type === 'portal-in') flashMagic();
  if (currentInteract.type === 'pickup-bell' || currentInteract.type === 'pickup-gift' || currentInteract.type === 'find-gift') {
    music.pickup();
  }
  if (currentInteract.type === 'drop-item') music.drop();
  if (currentInteract.type === 'hang-bell' || currentInteract.type === 'place-gift') music.chime();
  socket.emit('interact', { type: currentInteract.type, id: currentInteract.id });
}

function seatTaken(seatId) {
  return [...remotes.values()].some((remote) => remote.target?.sit === seatId);
}

function sitDown(seatId) {
  const seat = SEATS.find((item) => item.id === seatId);
  if (!seat || gameState.carrying[local.id] || local.ridingHorse || local.sledding) return;
  if (seatTaken(seat.id)) {
    gameMessage.textContent = '这里已经有人坐了。';
    return;
  }
  local.sitting = seat.id;
  local.x = seat.x;
  local.z = seat.z;
  local.y = seat.y;
  local.rot = seat.face;
  local.moving = false;
  gameMessage.textContent = seat.kind === 'sofa' ? '在沙发上坐下了，按 E 或走动就能起来。' : '在圆凳上坐下了，按 E 或走动就能起来。';
}

function standUp() {
  if (!local.sitting) return;
  const seat = SEATS.find((item) => item.id === local.sitting);
  local.sitting = null;
  if (seat) {
    const next = resolveCollision(seat.standX, seat.standZ);
    local.x = next.x;
    local.z = next.z;
  }
  local.y = indoorHeight(local.x, local.z);
  gameMessage.textContent = '站起来了。';
}

function isThrowInteract() {
  return currentInteract?.type === 'place-gift' || currentInteract?.type === 'hang-bell';
}

function throwPower() {
  if (!throwCharge) return 0;
  return Math.min(1, (performance.now() - throwCharge.started) / THROW_CHARGE_MS);
}

function updateThrowMeter() {
  if (!throwMeter || !throwMeterFill) return;
  if (!throwCharge) {
    throwMeter.classList.add('hidden');
    throwMeterFill.style.width = '0%';
    return;
  }
  throwMeter.classList.remove('hidden');
  throwMeterFill.style.width = `${Math.round(throwPower() * 100)}%`;
}

function startThrowCharge() {
  if (!entered || !socket || !isThrowInteract() || throwCharge) return;
  music.resume();
  throwCharge = {
    started: performance.now(),
    type: currentInteract.type,
    id: currentInteract.id
  };
  updateThrowMeter();
}

function finishThrowCharge() {
  if (!throwCharge || !socket) return;
  const power = Math.max(0.08, throwPower());
  const payload = { type: throwCharge.type, id: throwCharge.id, power };
  throwCharge = null;
  updateThrowMeter();
  music.chime();
  socket.emit('interact', payload);
}

function separateFromCats() {
  if (isOutdoors(local.z) || local.ridingHorse || local.sledding || local.sitting) return;
  npcs.cats.forEach((cat) => {
    const dx = local.x - cat.mesh.position.x;
    const dz = local.z - cat.mesh.position.z;
    const dist = Math.hypot(dx, dz);
    const minDist = 0.92;
    if (dist >= minDist) return;
    if (dist < 1e-4) {
      local.x += minDist;
      return;
    }
    const push = minDist - dist;
    local.x += (dx / dist) * push;
    local.z += (dz / dist) * push;
  });
  const next = resolveCollision(local.x, local.z);
  local.x = next.x;
  local.z = next.z;
}

function bindNetwork() {
  socket = createNetwork();
  voice = new VoiceChat(socket);

  socket.on('welcome', async (payload) => {
    local.id = payload.id;
    local.x = payload.you.x;
    local.z = payload.you.z;
    applyGame(payload.game);
    payload.players.forEach((player) => {
      if (player.id !== payload.id) addRemote(player);
    });
    if (!micPreferred && lobbyStream) {
      lobbyStream.getTracks().forEach((track) => track.stop());
      lobbyStream = null;
    }
    await voice.start({ enabled: micPreferred, stream: micPreferred ? lobbyStream : null, muted: false });
    if (voice.audioCtx?.state === 'suspended') await voice.audioCtx.resume();
    muteBtn.textContent = voice.enabled && !voice.muted ? '麦克风开' : '麦克风关';
    voiceStatus.textContent = voice.enabled
      ? (voice.muted ? '麦克风已关闭，仍可听见别人' : '语音已开启，走近对方就能听见')
      : '未获得麦克风，仍可走动，但别人暂时听不见你';
    payload.players.forEach((player) => {
      if (player.id !== payload.id) voice.call(player.id);
    });
    updateCount();
  });

  socket.on('player-joined', (player) => {
    addRemote(player);
    voice.call(player.id);
  });
  socket.on('player-left', removeRemote);
  socket.on('game', applyGame);
  socket.on('sled-seat', ({ seat }) => {
    local.sledSeat = seat;
    local.sledding = seat >= 0;
  });
  socket.on('teleport', ({ x, z, sledding }) => {
    local.x = x;
    local.z = z;
    if (typeof sledding === 'boolean') local.sledding = sledding;
    if (!sledding) look.yaw = 0;
    music.setOutdoor(isOutdoors(z));
  });
  socket.on('state', (player) => {
    const remote = remotes.get(player.id);
    if (!remote) {
      addRemote(player);
      return;
    }
    remote.target = player;
  });
}

function moveLocal(dt) {
  const forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) + stickVec.y;
  const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stickVec.x;
  const mag = Math.hypot(forward, strafe);
  local.moving = mag > 0.08;

  if (local.sitting) {
    if (local.moving) standUp();
    else {
      local.moving = false;
      separateFromCats();
    }
  } else if (local.sledding) {
    const solo = (gameState.sled.riders?.length || 0) <= 1;
    const steer = solo || local.sledSeat <= 0 ? strafe : 0;
    let throttle = solo || local.sledSeat === 1 ? forward : 0;
    if (isTouchUi() && (solo || local.sledSeat === 1) && throttle > -0.2) {
      throttle = Math.max(throttle, 0.62);
    }
    socket?.emit('sled-input', { steer, throttle });
    local.x = gameState.sled.x;
    local.z = gameState.sled.z;
    local.rot = gameState.sled.yaw;
    local.moving = true;
    games.alpine.pushTrail(local.x, local.z);
    const nearTree = COURSE_TREES.some((tree) => dist2(local.x, local.z, tree.x, tree.z) < tree.r + 2.3);
    if (nearTree && Math.abs(gameState.sled?.speed || 0) > 2.2 && performance.now() - (local.lastWhoosh || 0) > 420) {
      music.whoosh();
      local.lastWhoosh = performance.now();
    }
  } else if (local.ridingHorse) {
    if (local.moving) {
      const speed = 2.15;
      const nx = (-Math.sin(look.yaw) * forward + Math.cos(look.yaw) * strafe) / Math.max(mag, 1);
      const nz = (-Math.cos(look.yaw) * forward - Math.sin(look.yaw) * strafe) / Math.max(mag, 1);
      const next = resolveCollision(local.x + nx * speed * dt, local.z + nz * speed * dt, 0.42, true);
      local.x = next.x;
      local.z = next.z;
      local.rot = Math.atan2(nx, nz);
    }
    world.horse.position.set(local.x, 0, local.z);
    world.horse.rotation.y = local.rot;
  } else if (local.moving) {
    const speed = isOutdoors(local.z) ? 3.1 : 2.6;
    const nx = (-Math.sin(look.yaw) * forward + Math.cos(look.yaw) * strafe) / Math.max(mag, 1);
    const nz = (-Math.cos(look.yaw) * forward - Math.sin(look.yaw) * strafe) / Math.max(mag, 1);
    const next = resolveCollision(local.x + nx * speed * dt, local.z + nz * speed * dt);
    if (isOutdoors(next.z) || canClimbTo(next.x, next.z, local.y || 0)) {
      local.x = next.x;
      local.z = next.z;
    }
    local.rot = Math.atan2(nx, nz);
    local.y = isOutdoors(local.z) ? terrainHeight(local.x, local.z) : indoorHeight(local.x, local.z);
    separateFromCats();
  } else {
    local.y = isOutdoors(local.z) ? terrainHeight(local.x, local.z) : indoorHeight(local.x, local.z);
    separateFromCats();
  }

  const onLeft = dist2(local.x, local.z, RITUAL_LEFT.x, RITUAL_LEFT.z) < 1.05;
  const onRight = dist2(local.x, local.z, RITUAL_RIGHT.x, RITUAL_RIGHT.z) < 1.05;
  socket?.emit('ritual', { side: 'left', active: onLeft });
  socket?.emit('ritual', { side: 'right', active: onRight });

  if (local.avatar) {
    const ground = isOutdoors(local.z) ? terrainHeight(local.x, local.z) : (local.y || 0);
    const hop = local.sledding && terrainSlope(local.x, local.z, local.rot) > 0.18 ? 0.16 : 0;
    local.avatar.position.set(local.x, ground + (local.sledding ? 0.12 : 0) + (local.ridingHorse ? 0.58 : 0) + hop, local.z);
    local.avatar.rotation.y = local.rot;
    animateAvatar(local.avatar, local.moving && !local.sledding && !local.ridingHorse && !local.sitting, dt, local.sitting || false);
    carryMarker.visible = false;
  }

  currentInteract = nearestInteractable(local, gameState);
  const itemInteract = currentInteract && ['pickup-gift', 'pickup-bell', 'drop-item', 'hang-bell', 'find-gift', 'place-gift'].includes(currentInteract.type);
  if (local.sitting) {
    currentInteract = { type: 'stand', id: local.sitting, label: '按 E 站起来' };
  } else if (local.ridingHorse) {
    currentInteract = { type: 'dismount-horse', id: 'horse', label: '按 E 离开木马' };
  } else if (!itemInteract && !isOutdoors(local.z) && dist2(local.x, local.z, world.horse.position.x, world.horse.position.z) < 2.05) {
    currentInteract = { type: 'mount-horse', id: 'horse', label: '按 E 骑上木马' };
  } else if (!itemInteract && !isOutdoors(local.z)) {
    const cat = npcs.nearestCat(local.x, local.z);
    if (cat && !gameState.carrying[local.id] && (!currentInteract || currentInteract.type === 'ritual')) {
      currentInteract = { type: 'pet-cat', id: cat.id, label: '双击或按 E 摸摸小猫' };
    }
  }
  if (currentInteract?.type === 'sit' && seatTaken(currentInteract.id)) {
    currentInteract = { type: 'sit-taken', id: currentInteract.id, label: '这里已经有人坐了' };
  }
  if (currentInteract) {
    interactPrompt.textContent = touchCopy(currentInteract.label);
    interactPrompt.classList.toggle('hidden', local.sledding && isTouchUi());
    interactBtn.disabled = false;
    interactBtn.classList.add('ready');
    interactBtn.textContent = currentInteract.type === 'dismount-sled' ? '下车' : '互动';
  } else {
    interactPrompt.classList.add('hidden');
    interactPrompt.textContent = isTouchUi() ? '点「互动」' : '按 E 互动';
    interactBtn.disabled = !local.sledding;
    interactBtn.classList.toggle('ready', Boolean(local.sledding));
    interactBtn.textContent = local.sledding ? '下车' : '互动';
  }
  if (!isThrowInteract()) {
    throwCharge = null;
  }
  updateThrowMeter();

  guideText.textContent = touchCopy(
    local.sledding && isTouchUi()
      ? '单人雪橇：摇杆左右转向，上推加速，下拉刹车。也可以按加速、刹车、左转、右转。点「下车」离开。'
      : guideFor(local, gameState, remotes.size + 1)
  );
  if (sledPad) sledPad.classList.toggle('hidden', !local.sledding);
  if (sledHelp) {
    const solo = (gameState.sled.riders?.length || 0) <= 1;
    sledHelp.textContent = solo
      ? (isTouchUi()
        ? '摇杆或按钮：上/加速，下/刹车，左/右转。可同时推左右和上下。'
        : 'W 加速 · S 刹车 · A 左转 · D 右转 · 可同时按，例如 W+A')
      : (local.sledSeat <= 0 ? '你在前座：A/D 或左右按钮转向' : '你在后座：W/S 或加速刹车按钮控制快慢');
  }
  if (desktopHint) {
    desktopHint.textContent = local.sledding
      ? '雪橇：W 加速，S 刹车，A 左转，D 右转。可以同时按，比如 W+A 边加速边左转。E 下车。'
      : 'WASD 走动 · 捡起后按住 E 蓄力，松手抛到沙发或挂钩 · 手机请横屏';
  }
  if (touchHint) {
    touchHint.textContent = local.sledding
      ? '摇杆左右转向、上推加速、下拉刹车。也可用加速/刹车/左转/右转按钮。点「下车」离开。'
      : '左边摇杆走动，右边按住互动蓄力，松手抛出。手机横屏看起来更清楚。';
  }
  warmthText.textContent = warmthHint(local, gameState);
  const target = guideTarget(local, gameState);
  if (target) {
    guideMarker.visible = true;
    const markerY = (isOutdoors(target.z) ? terrainHeight(target.x, target.z) : 0) + 2.15 + Math.sin(clock.elapsedTime * 3) * 0.08;
    guideMarker.position.set(target.x, markerY, target.z);
  }
}

function updateCamera() {
  const outdoors = isOutdoors(local.z);
  const sledding = local.sledding;
  const speed = Math.abs(gameState.sled?.speed || 0);
  const yaw = sledding ? (gameState.sled?.yaw || 0) : look.yaw;
  const distance = sledding ? 5.8 + Math.min(1.4, speed * 0.16) : outdoors ? 5.2 : 4.0;
  const ground = outdoors ? terrainHeight(local.x, local.z) : (local.y || 0);
  const air = sledding && terrainSlope(local.x, local.z, local.rot) > 0.18 ? 0.35 : 0;
  const height = ground + (sledding ? 2.55 : outdoors ? 2.3 : 1.82) + look.pitch * 1.05 + air;
  let camX = sledding ? local.x - Math.sin(yaw) * distance : local.x + Math.sin(yaw) * distance;
  let camZ = local.z + Math.cos(yaw) * distance;
  if (outdoors) {
    camX = THREE.MathUtils.clamp(camX, -13, 13);
    camZ = THREE.MathUtils.clamp(camZ, -53, -7.8);
  } else {
    camX = THREE.MathUtils.clamp(camX, -7.2, 7.2);
    camZ = THREE.MathUtils.clamp(camZ, -5.5, 5.7);
  }
  if (outdoors) {
    COURSE_TREES.forEach((tree) => {
      const d = dist2(camX, camZ, tree.x, tree.z);
      const radius = tree.r + 1.35;
      if (d < radius) {
        const push = (radius - d) / (d || 1);
        camX += (camX - tree.x) * push;
        camZ += (camZ - tree.z) * push;
      }
    });
  }
  const camGround = outdoors ? terrainHeight(camX, camZ) : 0;
  const targetCam = new THREE.Vector3(camX, Math.max(height, camGround + (sledding ? 1.85 : 1.55)), camZ);
  if (Math.hypot(targetCam.x - local.x, targetCam.z - local.z) < 1.8) {
    const side = yaw + Math.PI / 2;
    targetCam.set(
      local.x + Math.sin(side) * 2.6,
      height + 0.45,
      local.z + Math.cos(side) * 2.6
    );
    if (outdoors) {
      targetCam.x = THREE.MathUtils.clamp(targetCam.x, -13, 13);
      targetCam.z = THREE.MathUtils.clamp(targetCam.z, -53, -7.8);
    } else {
      targetCam.x = THREE.MathUtils.clamp(targetCam.x, -7.2, 7.2);
      targetCam.z = THREE.MathUtils.clamp(targetCam.z, -5.5, 5.7);
    }
  }
  camera.position.lerp(targetCam, sledding ? 0.2 : 0.16);
  camera.lookAt(local.x, ground + (local.sitting ? 1.08 : 1.38) + air, local.z);
  if (sledding) {
    camera.rotateZ(THREE.MathUtils.clamp(-(gameState.sled?.steer || 0) * 0.08, -0.12, 0.12));
  }
  const landscapeMobile = window.innerWidth > window.innerHeight && window.innerHeight <= 540;
  const baseFov = landscapeMobile ? 68 : 60;
  const nextFov = sledding ? baseFov + Math.min(12, speed * 1.7) : baseFov;
  if (Math.abs(camera.fov - nextFov) > 0.05) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }
}

function updateRemotes(dt) {
  remotes.forEach((remote) => {
    remote.x += (remote.target.x - remote.x) * 0.18;
    remote.z += (remote.target.z - remote.z) * 0.18;
    remote.rot = remote.target.rot;
    const remoteY = Number.isFinite(remote.target.y) ? remote.target.y : (isOutdoors(remote.z) ? terrainHeight(remote.x, remote.z) : 0);
    remote.y += (remoteY - (remote.y || 0)) * 0.18;
    remote.avatar.position.set(remote.x, remote.y, remote.z);
    remote.avatar.rotation.y = remote.rot;
    animateAvatar(remote.avatar, remote.target.moving && !remote.target.sit, dt, remote.target.sit || false);
  });
}

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  world.tick(time, dt);
  games.tick(time, gameState, local, remotes);
  const gameCleared = clearedFlags(gameState).bells && clearedFlags(gameState).gifts && clearedFlags(gameState).tree && clearedFlags(gameState).sled;
  const santaHere = santaIsHere(gameCleared);
  const avatars = entered ? [{ x: local.x, z: local.z }, ...[...remotes.values()].map((remote) => ({ x: remote.x, z: remote.z }))] : [];
  npcs.tick(time, dt, santaHere, avatars);
  burst.tick(dt);
  musicBtn.dataset.audio = music.state();
  musicBtn.dataset.level = String(Math.round(music.level()));
  musicBtn.dataset.song = music.currentSong();
  musicBtn.dataset.volume = String(Math.round((music.muted ? 0 : music.volume) * 100));
  if (songTitle) songTitle.textContent = musicOn ? `正在播放 · ${music.currentSong()}` : '音乐已关闭';
  if (santaHint) santaHint.textContent = santaCountdown(gameCleared);
  if (entered && santaHere && !santaAnnounced) {
    santaAnnounced = true;
    showClear('圣诞老人来了', '壁炉边和屋外雪地上出现了圣诞老人。');
  }

  if (entered) {
    moveLocal(dt);
    updateRemotes(dt);
    updateCamera();
    voice?.updateProximity(local, remotes);
    if (hudMeterFill) hudMeterFill.style.width = `${Math.round((voice?.getVolume() || 0) * 100)}%`;
    if (socket && performance.now() - lastSend > 50) {
      socket.emit('state', { x: local.x, y: local.y || 0, z: local.z, rot: local.rot, moving: local.moving, sit: local.sitting });
      lastSend = performance.now();
    }
  } else {
    camera.position.set(3.1 + Math.sin(time * 0.12) * 0.25, 1.85, 4.2);
    camera.lookAt(-0.4, 1.35, -3.6);
  }

  composer.render();
  requestAnimationFrame(tick);
}

function setMicPreference(enabled) {
  micPreferred = enabled;
  micOnBtn.classList.toggle('selected', enabled);
  micOffBtn.classList.toggle('selected', !enabled);
}

async function ensureLobbyMic() {
  if (lobbyStream) return lobbyStream;
  lobbyStream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true },
    video: false
  });
  lobbyAudioCtx = new AudioContext();
  const source = lobbyAudioCtx.createMediaStreamSource(lobbyStream);
  lobbyAnalyser = lobbyAudioCtx.createAnalyser();
  lobbyAnalyser.fftSize = 256;
  source.connect(lobbyAnalyser);
  lobbyMeterData = new Uint8Array(lobbyAnalyser.frequencyBinCount);
  return lobbyStream;
}

function tickLobbyMeter() {
  if (!lobbyAnalyser) return;
  lobbyAnalyser.getByteFrequencyData(lobbyMeterData);
  const sum = lobbyMeterData.reduce((total, value) => total + value, 0);
  const volume = Math.min(1, sum / lobbyMeterData.length / 90);
  micMeterFill.style.width = `${Math.round(volume * 100)}%`;
  if (!lobby.classList.contains('hidden')) requestAnimationFrame(tickLobbyMeter);
}

micOnBtn.addEventListener('click', () => setMicPreference(true));
micOffBtn.addEventListener('click', () => setMicPreference(false));
micTestBtn.addEventListener('click', async () => {
  try {
    await ensureLobbyMic();
    if (lobbyAudioCtx?.state === 'suspended') await lobbyAudioCtx.resume();
    micTestStatus.textContent = '请对着麦克风说话，看音量条是否跳动。';
    tickLobbyMeter();
  } catch {
    micTestStatus.textContent = '没有获得麦克风权限，仍可进门，但别人暂时听不见你。';
  }
});

enterBtn.addEventListener('click', async () => {
  if (entered) return;
  entered = true;
  const name = nameInput.value.trim() || '旅人';
  local.avatar = createAvatar(selectedAvatar, name);
  scene.add(local.avatar);
  lobby.classList.add('hidden');
  hud.classList.remove('hidden');
  bindNetwork();
  socket.emit('join', { name, avatar: selectedAvatar });
  const audioReady = await music.start();
  music.chime();
  if (!audioReady) gameMessage.textContent = '点一下屏幕或按任意键，就能听到圣诞音乐和音效。';
});

muteBtn.addEventListener('click', async () => {
  if (!voice) return;
  if (!voice.enabled) {
    const ok = await voice.enableMic();
    muteBtn.textContent = ok ? '麦克风开' : '麦克风关';
    voiceStatus.textContent = ok ? '语音已开启，走近对方就能听见' : '未获得麦克风，仍可走动，但别人暂时听不见你';
    return;
  }
  voice.setMuted(!voice.muted);
  muteBtn.textContent = voice.muted ? '麦克风关' : '麦克风开';
  voiceStatus.textContent = voice.muted ? '麦克风已关闭，仍可听见别人' : '语音已开启，走近对方就能听见';
});

musicBtn.addEventListener('click', async () => {
  musicOn = !musicOn;
  await music.start();
  if (musicOn && Number(volumeSlider.value) === 0) {
    volumeSlider.value = '32';
    music.setVolume(0.32);
    localStorage.setItem('christmas-volume', '32');
  }
  music.setMuted(!musicOn);
  musicBtn.textContent = musicOn ? '音乐开' : '音乐关';
});

volumeSlider?.addEventListener('input', async () => {
  const value = Number(volumeSlider.value);
  localStorage.setItem('christmas-volume', String(value));
  await music.start();
  music.setVolume(value / 100);
  musicOn = value > 0;
  music.setMuted(!musicOn);
  musicBtn.textContent = musicOn ? '音乐开' : '音乐关';
});

shareBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    shareBtn.textContent = '链接已复制';
    setTimeout(() => {
      shareBtn.textContent = '复制邀请链接';
    }, 1600);
  } catch {
    shareBtn.textContent = window.location.href;
  }
});

function bindThrowControl(element) {
  element.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    if (isThrowInteract()) startThrowCharge();
    else tryInteract();
  });
  element.addEventListener('pointerup', () => {
    if (throwCharge) finishThrowCharge();
  });
  element.addEventListener('pointercancel', () => {
    if (throwCharge) finishThrowCharge();
  });
}

bindThrowControl(interactBtn);
bindThrowControl(interactPrompt);

sledPad?.querySelectorAll('[data-sled]').forEach((button) => {
  const code = button.dataset.sled;
  const press = (event) => {
    event.preventDefault();
    keys.add(code);
    button.classList.add('held');
  };
  const release = () => {
    keys.delete(code);
    button.classList.remove('held');
  };
  button.addEventListener('pointerdown', press);
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('pointerleave', release);
});
window.addEventListener('pointerup', () => {
  if (throwCharge) finishThrowCharge();
});
questToggle?.addEventListener('click', () => {
  questPanel.classList.toggle('open');
  questToggle.textContent = questPanel.classList.contains('open') ? '收起' : '任务';
});

window.addEventListener('keydown', (event) => {
  keys.add(event.code);
  music.resume();
  if (event.code === 'KeyE' && !event.repeat) {
    if (isThrowInteract()) startThrowCharge();
    else tryInteract();
  }
});
window.addEventListener('pointerdown', () => {
  music.resume();
});
window.addEventListener('keyup', (event) => {
  keys.delete(event.code);
  if (event.code === 'KeyE' && throwCharge) finishThrowCharge();
});

canvas.addEventListener('pointerdown', (event) => {
  look.dragging = true;
  look.lastX = event.clientX;
  look.lastY = event.clientY;
  music.resume();
});
canvas.addEventListener('dblclick', (event) => {
  event.preventDefault();
  if (!entered || isOutdoors(local.z) || local.ridingHorse || local.sitting) return;
  const cat = npcs.nearestCat(local.x, local.z, 1.55);
  if (!cat) return;
  currentInteract = { type: 'pet-cat', id: cat.id, label: '双击或按 E 摸摸小猫' };
  tryInteract();
});
window.addEventListener('pointerup', () => {
  look.dragging = false;
});
window.addEventListener('pointermove', (event) => {
  if (!look.dragging || !entered) return;
  look.yaw -= (event.clientX - look.lastX) * 0.005;
  look.pitch = THREE.MathUtils.clamp(look.pitch + (event.clientY - look.lastY) * 0.003, -0.2, 0.7);
  look.lastX = event.clientX;
  look.lastY = event.clientY;
});

function setStick(event) {
  const rect = stick.getBoundingClientRect();
  const x = event.clientX - (rect.left + rect.width / 2);
  const y = event.clientY - (rect.top + rect.height / 2);
  const max = Math.max(24, rect.width * 0.3);
  const mag = Math.hypot(x, y) || 1;
  const scale = Math.min(1, max / mag);
  const base = (rect.width - stickKnob.offsetWidth) / 2;
  stickVec.x = (x * scale) / max;
  stickVec.y = (-y * scale) / max;
  stickKnob.style.left = `${base + x * scale}px`;
  stickKnob.style.top = `${base + y * scale}px`;
}

let stickPointer = null;

function releaseStick(event) {
  if (stickPointer !== null && event && event.pointerId !== stickPointer) return;
  stickPointer = null;
  stickVec.x = 0;
  stickVec.y = 0;
  const base = (stick.clientWidth - stickKnob.offsetWidth) / 2;
  stickKnob.style.left = `${base}px`;
  stickKnob.style.top = `${base}px`;
}

stick.addEventListener('pointerdown', (event) => {
  stickPointer = event.pointerId;
  stick.setPointerCapture(event.pointerId);
  setStick(event);
});
stick.addEventListener('pointermove', (event) => {
  if (stickPointer === event.pointerId) setStick(event);
});
stick.addEventListener('pointerup', releaseStick);
stick.addEventListener('pointercancel', releaseStick);

function fitViewport() {
  syncTouchUi();
  const landscapeMobile = window.innerWidth > window.innerHeight && window.innerHeight <= 540;
  camera.fov = landscapeMobile ? 68 : 60;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener('resize', fitViewport);
window.addEventListener('orientationchange', fitViewport);
fitViewport();

scene.add(carryMarker);
tick();
