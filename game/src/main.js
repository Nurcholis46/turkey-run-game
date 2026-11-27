// Boot and the one loop. Input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints the result. Screens: title,
// play, paused, caught, escaped. World events drive the sound effects, the
// SPOTTED banner and the screen-reader announcements.
//
// ?seed=N fixes the corn and knife pattern. ?shot=title|play|kitchen|caught
// stages that screenshot scene instead of running the loop, paints it twice
// and sets window.__shotReady when the frame is ready to capture.

import { BEST_KEY, CORN, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_CAUGHT, EVENT_CORN, EVENT_ESCAPED, EVENT_GATE_OPEN,
  EVENT_HIT, EVENT_KNIFE_LAND, EVENT_SPOTTED, EVENT_STAGE,
} from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import {
  createRenderer, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const helpers = { ovenHot: world.ovenHot, ovenRect: world.ovenRect };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be unavailable (private windows): best lasts this visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, helpers, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toField);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.gobble();
    announce(`Running! Eat ${CORN.needed} corn to open the gate. ${LIVES} lives.`);
  }

  function finishGame(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
    const score = Math.floor(world.state.score);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    if (escaped) audio.escaped();
    else audio.caught();
    announce(escaped ? `You escaped! Score ${score}. Best ${best}.` : `Caught! Score ${score}. Best ${best}.`);
  }

  function react(events) {
    if (events & EVENT_SPOTTED) {
      renderer.showBanner('SPOTTED!');
      audio.spotted();
      announce('The farmer spotted you!');
    }
    if (events & EVENT_CORN) {
      audio.corn();
      announce(`Corn! ${world.state.cornEaten} of ${CORN.needed}.`);
    }
    if (events & EVENT_KNIFE_LAND) audio.knife();
    if (events & EVENT_STAGE) announce('The chase gets hotter!');
    if (events & EVENT_GATE_OPEN) {
      renderer.showBanner('GATE OPEN!');
      audio.gate();
      announce('The escape gate is open! Run to the gate!');
    }
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.state.lives === 1 ? 'Hit! 1 life left.' : `Hit! ${world.state.lives} lives left.`);
    }
    if (events & EVENT_ESCAPED) finishGame(true);
    else if (events & EVENT_CAUGHT) finishGame(false);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Running!');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const frameSeconds = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      accumulator += frameSeconds;
      while (accumulator >= STEP) {
        world.step(STEP, { x: 0, y: 0, dash: false }, true);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      accumulator += frameSeconds;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const turkey = world.state.turkey;
        react(world.step(STEP, input.steer(turkey.x, turkey.y), false));
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, helpers, frameSeconds);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Space or click to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
