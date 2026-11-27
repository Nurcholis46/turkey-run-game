// The rules of the escape, with no drawing in them: the turkey, the farmer,
// falling carving knives, hot ovens, corn, the locked gate, score, lives and
// stages. step() advances one fixed step and reports what happened as event
// flags, so main.js can react (sound, announcements) without the world
// knowing about screens.

import {
  CORN, FARMER, FIELD, GATE, HAY_BALES, KNIFE, LIVES, OVENS, OVEN, STAGES,
  SURVIVAL_POINTS_PER_SECOND, TURKEY,
} from './config.js';
import { createFarmer } from './farmer.js';
import { range } from './random.js';

export const EVENT_CORN = 1;
export const EVENT_HIT = 2;
export const EVENT_SPOTTED = 4;
export const EVENT_GATE_OPEN = 8;
export const EVENT_CAUGHT = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_STAGE = 64;
export const EVENT_KNIFE_LAND = 128;

const KNIFE_POOL = 10;
const PARTICLE_POOL = 90;

function circleHitsRect(x, y, radius, rect) {
  const nearestX = Math.min(rect.x + rect.width, Math.max(rect.x, x));
  const nearestY = Math.min(rect.y + rect.height, Math.max(rect.y, y));
  const dx = x - nearestX;
  const dy = y - nearestY;
  return dx * dx + dy * dy < radius * radius;
}

export function createWorld(random) {
  const turkey = {
    x: 160, y: 620, radius: TURKEY.radius, vx: 0, vy: 0,
    facing: 1, waddle: 0, stamina: 1, invulnerable: 0, heatFor: 0, inHeat: false,
  };
  const farmer = createFarmer();
  const knives = [];
  for (let i = 0; i < KNIFE_POOL; i += 1) {
    knives.push({ active: false, phase: 'warn', x: 0, y: 0, timer: 0 });
  }
  const corns = [];
  for (let i = 0; i < CORN.onField; i += 1) corns.push({ active: false, x: 0, y: 0, bob: 0 });
  const particles = [];
  for (let i = 0; i < PARTICLE_POOL; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, kind: 'feather' });
  }

  const state = {
    turkey, farmer: farmer.state, knives, corns, particles,
    score: 0, lives: LIVES, cornEaten: 0, stage: 0, elapsed: 0,
    distance: 0, knifeTimer: KNIFE.interval, gateOpen: false, over: false, escaped: false,
  };

  function ovenRect(index) {
    return { x: OVENS[index].x, y: OVENS[index].y, width: OVEN.width, height: OVEN.height };
  }

  function ovenHot(index) {
    return index < 2 || state.stage >= 1;
  }

  function solids() {
    const list = HAY_BALES.slice();
    for (let i = 0; i < OVENS.length; i += 1) list.push(ovenRect(i));
    return list;
  }

  /** Move an actor, sliding along walls and solid bales/ovens instead of sticking. */
  function slide(actor, dx, dy) {
    const solidsList = solids();
    let nx = actor.x + dx;
    let blockedX = false;
    for (const rect of solidsList) {
      if (circleHitsRect(nx, actor.y, actor.radius, rect)) { blockedX = true; break; }
    }
    if (!blockedX) actor.x = nx;
    let ny = actor.y + dy;
    let blockedY = false;
    for (const rect of solidsList) {
      if (circleHitsRect(actor.x, ny, actor.radius, rect)) { blockedY = true; break; }
    }
    if (!blockedY) actor.y = ny;
    actor.x = Math.min(FIELD.width - FIELD.wall - actor.radius, Math.max(FIELD.wall + actor.radius, actor.x));
    actor.y = Math.min(FIELD.height - FIELD.wall - actor.radius, Math.max(FIELD.wall + actor.radius, actor.y));
  }

  function spawnCorn(corn) {
    for (let tries = 0; tries < 24; tries += 1) {
      const x = range(random, FIELD.wall + 50, FIELD.width - FIELD.wall - 50);
      const y = range(random, FIELD.wall + 60, FIELD.height - FIELD.wall - 50);
      let clear = true;
      for (const rect of solids()) {
        if (circleHitsRect(x, y, CORN.radius + 10, rect)) { clear = false; break; }
      }
      if (clear && Math.hypot(x - turkey.x, y - turkey.y) > 110) {
        corn.x = x;
        corn.y = y;
        corn.active = true;
        corn.bob = random() * Math.PI * 2;
        return;
      }
    }
    corn.x = FIELD.width / 2;
    corn.y = FIELD.height / 2;
    corn.active = true;
  }

  function burst(x, y, kind, count) {
    let made = 0;
    for (const p of particles) {
      if (made >= count) break;
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = range(random, -130, 130);
      p.vy = range(random, -160, -20);
      p.life = range(random, 0.45, 0.95);
      p.kind = kind;
      made += 1;
    }
  }

  function reset() {
    turkey.x = 160;
    turkey.y = 620;
    turkey.vx = 0;
    turkey.vy = 0;
    turkey.facing = 1;
    turkey.stamina = 1;
    turkey.invulnerable = 0;
    turkey.heatFor = 0;
    turkey.inHeat = false;
    farmer.reset();
    for (const knife of knives) knife.active = false;
    for (const p of particles) p.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.cornEaten = 0;
    state.stage = 0;
    state.elapsed = 0;
    state.distance = 0;
    state.knifeTimer = KNIFE.interval;
    state.gateOpen = false;
    state.over = false;
    state.escaped = false;
    for (const corn of corns) spawnCorn(corn);
  }

  function hurt(events) {
    if (turkey.invulnerable > 0 || state.over) return events;
    state.lives -= 1;
    turkey.invulnerable = TURKEY.invulnerable;
    turkey.heatFor = 0;
    burst(turkey.x, turkey.y, 'feather', 10);
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.over = true;
      state.escaped = false;
      events |= EVENT_CAUGHT;
    }
    return events;
  }

  function dropKnife() {
    for (const knife of knives) {
      if (knife.active) continue;
      knife.active = true;
      knife.phase = 'warn';
      knife.timer = KNIFE.warnTime;
      knife.x = Math.min(FIELD.width - FIELD.wall - 20, Math.max(FIELD.wall + 20, turkey.x + turkey.vx * KNIFE.lead));
      knife.y = Math.min(FIELD.height - FIELD.wall - 20, Math.max(FIELD.wall + 20, turkey.y + turkey.vy * KNIFE.lead));
      return;
    }
  }

  /**
   * One fixed step. `steer` is { x, y, dash } from input.js. With `harmless`
   * set (the title-screen backdrop) the yard ambles along but nothing can
   * hurt the turkey and nothing scores.
   */
  function step(dt, steer, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;

    const stageNow = STAGES.reduce((best, s, i) => (state.cornEaten >= s.atCorn ? i : best), 0);
    if (stageNow !== state.stage) {
      state.stage = stageNow;
      events |= EVENT_STAGE;
    }

    // --- turkey movement, with dash stamina and oven-heat slowdown ---
    turkey.inHeat = false;
    for (let i = 0; i < OVENS.length; i += 1) {
      if (!ovenHot(i)) continue;
      const rect = ovenRect(i);
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2;
      if (Math.hypot(turkey.x - cx, turkey.y - cy) < OVEN.heatRadius) turkey.inHeat = true;
    }
    const dashing = steer.dash && turkey.stamina > 0.02 && (steer.x !== 0 || steer.y !== 0);
    let speed = dashing ? TURKEY.dashSpeed : TURKEY.walkSpeed;
    if (turkey.inHeat) speed *= OVEN.heatSlow;
    if (dashing) turkey.stamina = Math.max(0, turkey.stamina - TURKEY.dashDrain * dt);
    else turkey.stamina = Math.min(1, turkey.stamina + TURKEY.staminaRegen * dt);
    turkey.vx = steer.x * speed;
    turkey.vy = steer.y * speed;
    slide(turkey, turkey.vx * dt, turkey.vy * dt);
    if (steer.x !== 0) turkey.facing = steer.x > 0 ? 1 : -1;
    if (steer.x !== 0 || steer.y !== 0) {
      turkey.waddle += dt * (dashing ? 17 : 11);
      state.distance += speed * dt;
    }
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    if (!harmless) state.score += SURVIVAL_POINTS_PER_SECOND * dt;

    if (turkey.inHeat && !harmless) {
      turkey.heatFor += dt;
      if (turkey.heatFor >= OVEN.heatBurnAfter) events = hurt(events);
    } else {
      turkey.heatFor = Math.max(0, turkey.heatFor - dt * 2);
    }

    // --- farmer ---
    if (farmer.step(dt, turkey, state.stage, slide)) events |= EVENT_SPOTTED;
    const farmerState = farmer.state;
    if (!harmless && turkey.invulnerable === 0
      && Math.hypot(turkey.x - farmerState.x, turkey.y - farmerState.y) < FARMER.catchRange) {
      const awayX = turkey.x - farmerState.x;
      const awayY = turkey.y - farmerState.y;
      const length = Math.hypot(awayX, awayY) || 1;
      slide(turkey, (awayX / length) * TURKEY.knockback * 0.35, (awayY / length) * TURKEY.knockback * 0.35);
      farmer.stun();
      events = hurt(events);
    }

    // --- knives ---
    if (!harmless) {
      state.knifeTimer -= dt;
      if (state.knifeTimer <= 0) {
        dropKnife();
        const interval = Math.max(KNIFE.minInterval, KNIFE.interval - KNIFE.intervalPerStage * state.stage);
        state.knifeTimer += interval * range(random, 0.8, 1.25);
      }
    }
    for (const knife of knives) {
      if (!knife.active) continue;
      knife.timer -= dt;
      if (knife.phase === 'warn' && knife.timer <= 0) {
        knife.phase = 'fall';
        knife.timer = KNIFE.fallTime;
      } else if (knife.phase === 'fall' && knife.timer <= 0) {
        knife.phase = 'stuck';
        knife.timer = KNIFE.stickTime;
        events |= EVENT_KNIFE_LAND;
        burst(knife.x, knife.y, 'spark', 5);
        if (!harmless && Math.hypot(turkey.x - knife.x, turkey.y - knife.y) < KNIFE.radius + turkey.radius - 6) {
          events = hurt(events);
        }
      } else if (knife.phase === 'stuck' && knife.timer <= 0) {
        knife.active = false;
      }
    }

    // --- corn and the gate ---
    for (const corn of corns) {
      if (!corn.active) continue;
      corn.bob += dt * 3;
      if (!harmless && Math.hypot(turkey.x - corn.x, turkey.y - corn.y) < CORN.radius + turkey.radius) {
        state.cornEaten += 1;
        state.score += CORN.points;
        turkey.stamina = Math.min(1, turkey.stamina + CORN.staminaBonus);
        burst(corn.x, corn.y, 'crumb', 7);
        events |= EVENT_CORN;
        spawnCorn(corn);
        if (state.cornEaten >= CORN.needed && !state.gateOpen) {
          state.gateOpen = true;
          events |= EVENT_GATE_OPEN;
        }
      }
    }
    if (!harmless && state.gateOpen && circleHitsRect(turkey.x, turkey.y, turkey.radius, GATE)) {
      state.over = true;
      state.escaped = true;
      state.score += 500;
      events |= EVENT_ESCAPED;
    }

    // --- particles ---
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }

    return events;
  }

  reset();
  return { state, reset, step, ovenHot, ovenRect };
}
