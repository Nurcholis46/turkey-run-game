// The farmer's brain. Four moods: patrol the waypoints, chase the turkey when
// it is in sight, search the spot where it was last seen, and stand stunned
// after a grab that only caught feathers. Hay bales block sight, so breaking
// line of sight behind one is how a turkey shakes the chase.

import { FARMER, FIELD, HAY_BALES, PATROL_POINTS } from './config.js';

export const MOOD_PATROL = 'patrol';
export const MOOD_CHASE = 'chase';
export const MOOD_SEARCH = 'search';
export const MOOD_STUNNED = 'stunned';

function segmentHitsRect(x1, y1, x2, y2, rect) {
  // Sample the sight line: hay bales are chunky, so a few probes are enough.
  const steps = 14;
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    if (x > rect.x && x < rect.x + rect.width && y > rect.y && y < rect.y + rect.height) return true;
  }
  return false;
}

/** True when the farmer can see the turkey: close enough, no hay in between. */
export function canSee(farmer, turkey) {
  const dx = turkey.x - farmer.x;
  const dy = turkey.y - farmer.y;
  if (dx * dx + dy * dy > FARMER.sightRange * FARMER.sightRange) return false;
  for (const bale of HAY_BALES) {
    if (segmentHitsRect(farmer.x, farmer.y, turkey.x, turkey.y, bale)) return false;
  }
  return true;
}

export function createFarmer() {
  const farmer = {
    x: 640,
    y: 140,
    radius: FARMER.radius,
    mood: MOOD_PATROL,
    waypoint: 0,
    lastSeenX: 640,
    lastSeenY: 140,
    unseenFor: 0,
    searchFor: 0,
    stunnedFor: 0,
    facing: 1,
    stride: 0,
  };

  function reset() {
    farmer.x = 640;
    farmer.y = 140;
    farmer.mood = MOOD_PATROL;
    farmer.waypoint = 0;
    farmer.lastSeenX = farmer.x;
    farmer.lastSeenY = farmer.y;
    farmer.unseenFor = 0;
    farmer.searchFor = 0;
    farmer.stunnedFor = 0;
    farmer.facing = 1;
    farmer.stride = 0;
  }

  function moveToward(tx, ty, speed, dt, slide) {
    const dx = tx - farmer.x;
    const dy = ty - farmer.y;
    const length = Math.hypot(dx, dy);
    if (length < 4) return true;
    const stepX = (dx / length) * speed * dt;
    const stepY = (dy / length) * speed * dt;
    slide(farmer, stepX, stepY);
    if (dx !== 0) farmer.facing = dx > 0 ? 1 : -1;
    farmer.stride += speed * dt * 0.06;
    return length < 26;
  }

  /**
   * Advance the farmer one step. `slide` moves an actor while respecting the
   * arena walls and hay bales (owned by world.js). Returns true on the step
   * the chase begins, so the caller can shout SPOTTED and play the sting.
   */
  function step(dt, turkey, stage, slide) {
    if (farmer.mood === MOOD_STUNNED) {
      farmer.stunnedFor -= dt;
      if (farmer.stunnedFor <= 0) {
        farmer.mood = MOOD_SEARCH;
        farmer.searchFor = FARMER.searchTime;
        farmer.lastSeenX = turkey.x;
        farmer.lastSeenY = turkey.y;
      }
      return false;
    }

    const seen = canSee(farmer, turkey);
    let justSpotted = false;
    if (seen) {
      if (farmer.mood !== MOOD_CHASE) justSpotted = true;
      farmer.mood = MOOD_CHASE;
      farmer.unseenFor = 0;
      farmer.lastSeenX = turkey.x;
      farmer.lastSeenY = turkey.y;
    } else if (farmer.mood === MOOD_CHASE) {
      farmer.unseenFor += dt;
      if (farmer.unseenFor >= FARMER.loseSightAfter) {
        farmer.mood = MOOD_SEARCH;
        farmer.searchFor = FARMER.searchTime;
      }
    }

    const chaseSpeed = FARMER.chaseSpeed + FARMER.speedPerStage * stage;
    if (farmer.mood === MOOD_CHASE) {
      moveToward(turkey.x, turkey.y, chaseSpeed, dt, slide);
    } else if (farmer.mood === MOOD_SEARCH) {
      farmer.searchFor -= dt;
      const arrived = moveToward(farmer.lastSeenX, farmer.lastSeenY, FARMER.searchSpeed, dt, slide);
      if (arrived) farmer.facing = Math.sin(farmer.searchFor * 5) > 0 ? 1 : -1;
      if (farmer.searchFor <= 0) farmer.mood = MOOD_PATROL;
    } else {
      const point = PATROL_POINTS[farmer.waypoint % PATROL_POINTS.length];
      if (moveToward(point.x, point.y, FARMER.patrolSpeed, dt, slide)) {
        farmer.waypoint += 1;
      }
    }
    farmer.x = Math.min(FIELD.width - FIELD.wall - farmer.radius, Math.max(FIELD.wall + farmer.radius, farmer.x));
    farmer.y = Math.min(FIELD.height - FIELD.wall - farmer.radius, Math.max(FIELD.wall + farmer.radius, farmer.y));
    return justSpotted;
  }

  function stun() {
    farmer.mood = MOOD_STUNNED;
    farmer.stunnedFor = FARMER.stunAfterCatch;
  }

  return { state: farmer, reset, step, stun };
}
