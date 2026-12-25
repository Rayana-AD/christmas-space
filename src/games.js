import * as THREE from 'three';
import {
  ALL_GIFTS,
  BELL_COLORS,
  BELL_HANG_RANGE,
  BELL_HOOKS,
  BELL_PICKUPS,
  HIDDEN_GIFTS,
  PORTAL_IN,
  PORTAL_OUT,
  RITUAL_LEFT,
  RITUAL_RIGHT,
  SEATS,
  SLED_START,
  SOFA_SPOT,
  SOFA_THROW_RANGE,
  TREE_SPOT,
  dist2,
  distToSofa,
  isOutdoors,
  terrainHeight
} from './layout.js';
import { createBell, createGift, mesh, std } from './props.js';
import { createMagicCircle } from './fx.js';
import { createAlpineCourse } from './outdoor.js';

export function createGameWorld(scene) {
  const bells = BELL_PICKUPS.map((spot) => {
    const bell = createBell();
    bell.traverse((child) => {
      if (child.material?.color) child.material = child.material.clone();
      if (child.material?.color) child.material.color.setHex(BELL_COLORS[spot.color]);
    });
    bell.position.set(spot.x, 0.12, spot.z);
    scene.add(bell);
    return { ...spot, mesh: bell };
  });

  const hooks = BELL_HOOKS.map((spot) => {
    const hook = new THREE.Group();
    const peg = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8), std('#d8b56a', { metalness: 0.35 }), 0, 0.08, 0.04);
    peg.rotation.x = Math.PI / 2;
    hook.add(peg);
    const ring = mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 14), std(BELL_COLORS[spot.color], { metalness: 0.4, emissive: BELL_COLORS[spot.color], emissiveIntensity: 0.35 }), 0, 0, 0);
    hook.add(ring);
    const hung = createBell();
    hung.traverse((child) => {
      if (child.material?.color) child.material = child.material.clone();
      if (child.material?.color) child.material.color.setHex(BELL_COLORS[spot.color]);
    });
    hung.position.y = -0.18;
    hung.visible = false;
    hook.add(hung);
    hook.position.set(spot.x, 1.38, spot.z);
    scene.add(hook);
    return { ...spot, mesh: hook, hung, ring };
  });

  const gifts = ALL_GIFTS.map((spot) => {
    const gift = createGift(spot.special ? '#b4232c' : '#8a6a4a', 0, 0, spot.special ? 0.78 : 0.62, spot.special);
    gift.position.set(spot.x, 0, spot.z);
    scene.add(gift);
    return { ...spot, mesh: gift };
  });

  const leftCircle = createMagicCircle(0xffb36b);
  leftCircle.position.set(RITUAL_LEFT.x, 0, RITUAL_LEFT.z);
  scene.add(leftCircle);
  const rightCircle = createMagicCircle(0x9ec4ff);
  rightCircle.position.set(RITUAL_RIGHT.x, 0, RITUAL_RIGHT.z);
  scene.add(rightCircle);

  const indoorPortal = createMagicCircle(0xc9a36a);
  indoorPortal.position.set(PORTAL_IN.x, 0, PORTAL_IN.z);
  const beam = mesh(
    new THREE.CylinderGeometry(0.18, 0.42, 2.6, 16, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xffe7a3,
      emissive: 0xffd27a,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide
    }),
    0,
    1.3,
    0
  );
  beam.castShadow = false;
  indoorPortal.add(beam);
  scene.add(indoorPortal);

  const alpine = createAlpineCourse(scene);

  return {
    bells,
    hooks,
    gifts,
    alpine,
    apply(state) {
      bells.forEach((bell) => {
        const pos = state.bells?.[bell.id] || bell;
        bell.mesh.position.set(pos.x, 0.12, pos.z);
        bell.mesh.visible = !state.bellsTaken[bell.id] && !state.bellsHung[bell.id];
        bell.mesh.scale.setScalar(1);
      });
      hooks.forEach((hook) => {
        hook.hung.visible = Boolean(state.hooksHung[hook.id]);
      });
      gifts.forEach((gift) => {
        const live = state.gifts[gift.id];
        gift.mesh.visible = Boolean(live) && live.visible && !live.carriedBy;
        gift.mesh.scale.setScalar(1);
      });
      alpine.stars.forEach((star) => {
        star.mesh.visible = !state.sledStars[star.id];
      });
      const sledY = terrainHeight(state.sled.x, state.sled.z);
      alpine.sled.position.set(state.sled.x, sledY, state.sled.z);
      alpine.sled.rotation.y = state.sled.yaw;
      alpine.sled.rotation.x = state.sled.pitch || 0;
      alpine.sled.rotation.z = THREE.MathUtils.clamp(-(state.sled.steer || 0) * 0.18 - (state.sled.yawRate || 0) * 0.35, -0.28, 0.28);
      leftCircle.userData.ring.material.emissiveIntensity = state.ritual.left ? 2.6 : 1.2;
      rightCircle.userData.ring.material.emissiveIntensity = state.ritual.right ? 2.6 : 1.2;
    },
    tick(time, state, local, remotes = new Map()) {
      const carriers = [];
      if (local?.id) carriers.push(local);
      remotes.forEach((remote) => carriers.push(remote));
      gifts.forEach((gift, index) => {
        const live = state?.gifts?.[gift.id];
        if (live?.carriedBy) {
          const carrier = carriers.find((player) => player.id === live.carriedBy);
          if (carrier) {
            gift.mesh.visible = true;
            gift.mesh.scale.setScalar(1.18);
            gift.mesh.position.set(carrier.x + Math.sin(carrier.rot || 0) * 0.46, 0.92, carrier.z + Math.cos(carrier.rot || 0) * 0.46);
            gift.mesh.rotation.y = carrier.rot || 0;
          }
          return;
        }
        if (live?.onSofa) {
          gift.mesh.visible = true;
          gift.mesh.scale.setScalar(0.9);
          gift.mesh.position.set(live.x, live.y || 0.73, live.z);
          gift.mesh.rotation.y = 0.2;
          return;
        }
        if (live) {
          gift.mesh.position.x += (live.x - gift.mesh.position.x) * 0.12;
          gift.mesh.position.z += (live.z - gift.mesh.position.z) * 0.12;
        }
        if (gift.mesh.visible) gift.mesh.position.y = Math.sin(time * 1.6 + index) * 0.02;
      });
      bells.forEach((bell) => {
        const carrierId = Object.keys(state?.carryingBell || {}).find((id) => state.carryingBell[id] === bell.id && state.carrying?.[id] === 'bell');
        if (!carrierId || state.bellsHung[bell.id]) return;
        const carrier = carriers.find((player) => player.id === carrierId);
        if (!carrier) return;
        bell.mesh.visible = true;
        bell.mesh.scale.setScalar(1.55);
        bell.mesh.position.set(carrier.x + Math.sin(carrier.rot || 0) * 0.46, 0.98, carrier.z + Math.cos(carrier.rot || 0) * 0.46);
      });
      alpine.stars.forEach((star, index) => {
        if (star.mesh.visible) {
          star.mesh.rotation.y = time * 0.7 + index;
          star.mesh.position.y = terrainHeight(star.x, star.z) + 1.05 + Math.sin(time * 2 + index) * 0.1;
          if (star.mesh.userData.halo) star.mesh.userData.halo.rotation.z = time * 0.8 + index;
          if (star.mesh.userData.swirl) star.mesh.userData.swirl.rotation.z = -time * 0.55 + index;
          if (star.mesh.userData.sprite) {
            const pulse = 2.25 + Math.sin(time * 2.4 + index) * 0.16;
            star.mesh.userData.sprite.scale.set(pulse, pulse, 1);
          }
        }
      });
      const carrying = local && state?.carrying?.[local.id] === 'bell'
        ? BELL_PICKUPS.find((item) => item.id === state.carryingBell[local.id])
        : null;
      hooks.forEach((hook) => {
        const match = carrying && hook.color === carrying.color && !state.hooksHung[hook.id];
        hook.ring.material.emissiveIntensity = match ? 1.4 + Math.sin(time * 6) * 0.6 : 0.35;
        hook.mesh.scale.setScalar(match ? 1.15 + Math.sin(time * 6) * 0.08 : 1);
      });
      alpine.tickMotion(0.016, state?.sled, Boolean(local?.sledding));
    }
  };
}

export function nearestInteractable(local, state) {
  const options = [];
  const outdoors = isOutdoors(local.z);
  const add = (option, dist) => options.push({ ...option, dist });

  if (!outdoors && dist2(local.x, local.z, PORTAL_IN.x, PORTAL_IN.z) < 2.5) {
    add({ type: 'portal-out', id: 'portal', label: '按 E 穿过魔法窗，去户外雪原' }, dist2(local.x, local.z, PORTAL_IN.x, PORTAL_IN.z) + 0.8);
  }
  if (outdoors && dist2(local.x, local.z, PORTAL_OUT.x, PORTAL_OUT.z) < 2.2) {
    add({ type: 'portal-in', id: 'portal', label: '按 E 回到温暖小屋' }, dist2(local.x, local.z, PORTAL_OUT.x, PORTAL_OUT.z) + 0.8);
  }

  if (!outdoors && state.carrying[local.id] === 'bell') {
    const bell = BELL_PICKUPS.find((item) => item.id === state.carryingBell[local.id]);
    const nearbyHooks = BELL_HOOKS
      .map((hook) => ({ hook, dist: dist2(local.x, local.z, hook.x, hook.z) }))
      .filter((item) => !state.hooksHung[item.hook.id] && item.dist < BELL_HANG_RANGE)
      .sort((a, b) => a.dist - b.dist);
    const matching = nearbyHooks.find((item) => bell && item.hook.color === bell.color);
    if (matching) {
      add({
        type: 'hang-bell',
        id: matching.hook.id,
        label: `按住 E 蓄力，松手把${bell.name}抛上同色挂钩`
      }, matching.dist);
    } else if (nearbyHooks[0]) {
      add({
        type: 'hang-bell',
        id: nearbyHooks[0].hook.id,
        label: '这只挂钩颜色不对，去找同色的'
      }, nearbyHooks[0].dist);
    } else {
      add({ type: 'drop-item', id: 'carry', label: '按 E 放下彩铃' }, 0);
    }
  } else if (!outdoors && state.carrying[local.id] === 'gift') {
    const giftId = state.carryingGift[local.id];
    const live = state.gifts?.[giftId];
    const sofaDist = distToSofa(local.x, local.z);
    if (live?.special && sofaDist < SOFA_THROW_RANGE) {
      add({ type: 'place-gift', id: giftId, label: '按住 E 蓄力，松手把特别礼物抛到沙发上' }, 0);
    } else {
      add({ type: 'drop-item', id: 'carry', label: live?.special ? '按 E 放下礼物，特别礼物要放到沙发上' : '按 E 放下礼物' }, 0);
    }
  } else if (!outdoors) {
    BELL_PICKUPS.forEach((bell) => {
      const pos = state.bells?.[bell.id] || bell;
      const dist = dist2(local.x, local.z, pos.x, pos.z);
      if (!state.bellsTaken[bell.id] && !state.bellsHung[bell.id] && dist < 1.5) {
        add({ type: 'pickup-bell', id: bell.id, label: `按 E 捡起${bell.name}` }, dist);
      }
    });
    ALL_GIFTS.forEach((gift) => {
      const live = state.gifts[gift.id];
      const dist = live ? dist2(local.x, local.z, live.x, live.z) : Infinity;
      if (live && !live.carriedBy && !live.onSofa && live.visible && dist < 1.5) {
        add({
          type: 'pickup-gift',
          id: gift.id,
          label: gift.special ? `按 E 捡起特别礼物·${gift.name}` : '按 E 捡起普通礼物'
        }, gift.special ? dist : dist + 0.12);
      }
    });
    if (dist2(local.x, local.z, RITUAL_LEFT.x, RITUAL_LEFT.z) < 1.05) {
      add({ type: 'ritual', id: 'left', label: '站在左侧法阵，等待同伴点亮圣诞树' }, dist2(local.x, local.z, RITUAL_LEFT.x, RITUAL_LEFT.z) + 0.6);
    }
    if (dist2(local.x, local.z, RITUAL_RIGHT.x, RITUAL_RIGHT.z) < 1.05) {
      add({ type: 'ritual', id: 'right', label: '站在右侧法阵，等待同伴点亮圣诞树' }, dist2(local.x, local.z, RITUAL_RIGHT.x, RITUAL_RIGHT.z) + 0.6);
    }
    if (!state.carrying[local.id] && !local.sitting) {
      SEATS.forEach((seat) => {
        const dist = dist2(local.x, local.z, seat.x, seat.z);
        const sofaClose = seat.kind === 'sofa' && distToSofa(local.x, local.z) < 1.25 && local.z > 1.02;
        if (dist < seat.range || sofaClose) {
          add({
            type: 'sit',
            id: seat.id,
            label: seat.kind === 'sofa' ? '按 E 坐到沙发上' : '按 E 坐到圆凳上'
          }, sofaClose ? 0.04 : dist);
        }
      });
    }
  }

  if (outdoors && !local.sledding && dist2(local.x, local.z, state.sled.x, state.sled.z) < 1.6) {
    add({ type: 'mount-sled', id: 'sled', label: '按 E 坐上雪橇，可单人或双人' }, dist2(local.x, local.z, state.sled.x, state.sled.z));
  }
  if (local.sledding) {
    add({ type: 'dismount-sled', id: 'sled', label: '按 E 离开雪橇' }, 0);
  }
  if (local.sitting) {
    add({ type: 'stand', id: local.sitting, label: '按 E 站起来' }, 0);
  }

  options.sort((a, b) => a.dist - b.dist);
  return options[0] || null;
}

export function guideFor(local, state, playerCount) {
  if (local.sledding) {
    if ((state.sled?.riders?.length || 0) <= 1) {
      return '单人雪橇：W 加速，S 刹车，A 左转，D 右转。可以同时按，比如按住 W+A 就是边加速边左转。杉树要绕开，雪堆可以冲过去。';
    }
    return local.sledSeat === 0
      ? '你在前座：A/D 转向。顺着弯道走，杉树要绕开，雪堆可以冲过去。'
      : '你在后座：W 加速，S 刹车，帮同伴稳住雪橇。';
  }
  if (isOutdoors(local.z)) {
    return '雪橇就在出门后右手边。赛道有连续弯道：杉树不能穿过，雪堆可以冲过去。一个人也能出发。';
  }
  if (state.carrying[local.id] === 'bell') {
    const bell = BELL_PICKUPS.find((item) => item.id === state.carryingBell[local.id]);
    return `你拿着${bell?.name || '彩铃'}。靠近同色挂钩后，按住互动键蓄力，松手抛上去。`;
  }
  if (state.carrying[local.id] === 'gift') {
    const live = state.gifts?.[state.carryingGift[local.id]];
    return live?.special
      ? '你拿着特别礼物。走到沙发附近，按住互动键蓄力，松手抛到沙发上。'
      : '你拿着普通礼物。它会跟着你走，按 E 可以放下。';
  }
  const specialLeft = HIDDEN_GIFTS.filter((gift) => !state.gifts[gift.id]?.found).length;
  if (specialLeft > 0) {
    return `还要把 ${specialLeft} 份特别礼物放到沙发上。普通礼物只是干扰，特别礼物带金色星星，藏在桌下、椅旁等地方。`;
  }
  if (local.sitting) {
    return '坐着休息一会儿。按互动键或走动就能站起来。';
  }
  if (!state.treeLit) {
    return playerCount < 2
      ? '点亮圣诞树需要两个人：分别站上左右法阵，一起施展魔法。'
      : '请两位朋友分别站上树前左右法阵，一起点亮圣诞树。';
  }
  return '空手靠近沙发或圆凳可以坐下。墙边彩色台阶可以走上去。窗边魔法阵能去户外滑雪橇。';
}

export function warmthHint(local, state) {
  const live = HIDDEN_GIFTS
    .map((gift) => state.gifts?.[gift.id])
    .filter((gift) => gift && !gift.found);
  if (!live.length || isOutdoors(local.z)) return '';
  const nearest = live.reduce((best, gift) => {
    const d = dist2(local.x, local.z, gift.x, gift.z);
    return d < best.d ? { d, gift } : best;
  }, { d: Infinity, gift: null });
  if (nearest.d < 1.6) return '特别礼物：烫手，就在身边';
  if (nearest.d < 3.2) return '特别礼物：很暖，再走近一点';
  if (nearest.d < 5.2) return '特别礼物：温热，方向对了';
  return '特别礼物：还凉，去桌下或角落找找';
}

export function questLines(state) {
  const hung = Object.values(state.hooksHung || {}).filter(Boolean).length;
  const gifts = HIDDEN_GIFTS.filter((gift) => state.gifts?.[gift.id]?.found).length;
  const stars = Object.values(state.sledStars || {}).filter(Boolean).length;
  return [
    `同色挂彩铃  ${hung}/6${hung === 6 ? '  完成' : ''}`,
    `特别礼物放到沙发  ${gifts}/5${gifts === 5 ? '  完成' : ''}`,
    `双人点亮圣诞树  ${state.treeLit ? '已点亮' : `${Math.round((state.ritual?.progress || 0) * 100)}%`}`,
    `杉林雪橇  ${stars}/4${state.sled?.finished ? '  到达' : ''}  积分 ${state.score || 0}`
  ];
}

export function guideTarget(local, state) {
  if (isOutdoors(local.z)) return { x: state.sled.x, z: state.sled.z };
  if (state.carrying[local.id] === 'bell') {
    const bell = BELL_PICKUPS.find((item) => item.id === state.carryingBell[local.id]);
    const hook = BELL_HOOKS.find((item) => !state.hooksHung[item.id] && item.color === bell?.color);
    if (hook) return hook;
  }
  if (state.carrying[local.id] === 'gift' && state.gifts?.[state.carryingGift[local.id]]?.special) {
    return SOFA_SPOT;
  }
  const gift = HIDDEN_GIFTS.map((item) => state.gifts?.[item.id]).find((item) => item && !item.found && !item.carriedBy && item.visible);
  if (gift) return gift;
  if (!state.treeLit) return TREE_SPOT;
  return PORTAL_IN;
}

export function clearedFlags(state) {
  return {
    bells: Object.values(state.hooksHung || {}).filter(Boolean).length === 6,
    gifts: HIDDEN_GIFTS.every((gift) => state.gifts?.[gift.id]?.found),
    tree: Boolean(state.treeLit),
    sled: Boolean(state.sled?.finished)
  };
}
