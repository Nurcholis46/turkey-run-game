// Screenshot scenes behind ?shot=title|play|kitchen|caught. Each one plays
// the real rules forward from a fresh world with a small autopilot (seek the
// nearest corn, flee the farmer, sidestep knife warnings and oven heat), so
// every frame is a moment a real game passes through and the same seed
// always frames the same moment.

import { CORN, FIELD, GATE, KNIFE, OVENS, OVEN, STEP } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function steerToward(fromX, fromY, toX, toY, weight, acc) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const length = Math.hypot(dx, dy) || 1;
  acc.x += (dx / length) * weight;
  acc.y += (dy / length) * weight;
}

function autopilot(state, careless) {
  const turkey = state.turkey;
  const farmer = state.farmer;
  const acc = { x: 0, y: 0 };

  // Goal: nearest corn, or the gate once it is open.
  if (state.gateOpen) {
    steerToward(turkey.x, turkey.y, GATE.x + GATE.width / 2, GATE.y + GATE.height / 2, 1.4, acc);
  } else {
    let nearest = null;
    let bestDist = Infinity;
    for (const corn of state.corns) {
      if (!corn.active) continue;
      const dist = Math.hypot(corn.x - turkey.x, corn.y - turkey.y);
      if (dist < bestDist) { bestDist = dist; nearest = corn; }
    }
    if (nearest) steerToward(turkey.x, turkey.y, nearest.x, nearest.y, 1.0, acc);
  }

  // Flee the farmer (the careless pilot of the caught scene skips this).
  // Fleeing outranks corn-chasing, and the pilot also shies away from walls
  // so it never lets itself be cornered against the fence.
  const farmerDist = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
  if (!careless && farmerDist < 340) {
    steerToward(farmer.x, farmer.y, turkey.x, turkey.y, 3.0 * (1 - farmerDist / 340) + 0.5, acc);
  }
  if (!careless) {
    const margin = 150;
    if (turkey.x < FIELD.wall + margin) acc.x += 0.9;
    if (turkey.x > FIELD.width - FIELD.wall - margin) acc.x -= 0.9;
    if (turkey.y < FIELD.wall + margin) acc.y += 0.9;
    if (turkey.y > FIELD.height - FIELD.wall - margin) acc.y -= 0.9;
  }

  // Sidestep knife warnings and hot oven rings.
  for (const knife of state.knives) {
    if (knife.active && knife.phase !== 'stuck') {
      const dist = Math.hypot(turkey.x - knife.x, turkey.y - knife.y);
      if (dist < 110) steerToward(knife.x, knife.y, turkey.x, turkey.y, 2.4, acc);
    }
  }
  for (const oven of OVENS) {
    const cx = oven.x + OVEN.width / 2;
    const cy = oven.y + OVEN.height / 2;
    const dist = Math.hypot(turkey.x - cx, turkey.y - cy);
    if (dist < OVEN.heatRadius + 26) steerToward(cx, cy, turkey.x, turkey.y, 1.6, acc);
  }

  const length = Math.hypot(acc.x, acc.y);
  if (length < 0.05) return { x: 0, y: 0, dash: false };
  return { x: acc.x / length, y: acc.y / length, dash: !careless && farmerDist < 235 };
}

function playForward(world, seconds, careless) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilot(world.state, careless), false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it plus
 * the best score to show. Unknown names fall back to the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'play') {
    playForward(world, 15, false);
    return { screen: state.over ? (state.escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT) : SCREEN_PLAY, best: Math.floor(state.score) };
  }
  if (name === 'kitchen') {
    // Deep into the run: eight cobs eaten puts the yard in kitchen colours.
    state.cornEaten = 8;
    state.score = 900;
    playForward(world, 7, false);
    return { screen: state.over ? (state.escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT) : SCREEN_PLAY, best: Math.floor(state.score) };
  }
  if (name === 'caught') {
    // A real run first (careful pilot), then greed wins over caution.
    playForward(world, 24, false);
    if (!state.over) playForward(world, 150, true);
    if (!state.over) {
      // Still free after two and a half minutes: walk straight at the farmer.
      for (let i = 0; i < 30 / STEP && !state.over; i += 1) {
        const turkey = state.turkey;
        const farmer = state.farmer;
        const dx = farmer.x - turkey.x;
        const dy = farmer.y - turkey.y;
        const length = Math.hypot(dx, dy) || 1;
        world.step(STEP, { x: dx / length, y: dy / length, dash: false }, false);
      }
    }
    return { screen: SCREEN_CAUGHT, best: Math.floor(state.score) };
  }
  // Title: a harmless yard ambling behind the panel.
  for (let i = 0; i < 4 / STEP; i += 1) world.step(STEP, { x: 0, y: 0, dash: false }, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
