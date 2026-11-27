// Player input: held keys (arrows / WASD) give an 8-way steering vector,
// Shift or Space dashes, and holding the pointer (mouse or touch) steers the
// turkey toward the pointer instead. One-shot presses (start / restart,
// pause, mute) are queued as flags so a press between frames is never lost.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const DASH = new Set(['ShiftLeft', 'ShiftRight', 'Space']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas, toField) {
  const held = { up: false, down: false, left: false, right: false, dash: false };
  let actions = 0;
  let pointerActive = false;
  let pointerX = 0;
  let pointerY = 0;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) held.up = true;
    else if (DOWN.has(event.code)) held.down = true;
    else if (LEFT.has(event.code)) held.left = true;
    else if (RIGHT.has(event.code)) held.right = true;
    else if (DASH.has(event.code)) {
      held.dash = true;
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) held.up = false;
    else if (DOWN.has(event.code)) held.down = false;
    else if (LEFT.has(event.code)) held.left = false;
    else if (RIGHT.has(event.code)) held.right = false;
    else if (DASH.has(event.code)) held.dash = false;
  });
  window.addEventListener('blur', () => {
    held.up = held.down = held.left = held.right = held.dash = false;
    pointerActive = false;
  });

  function trackPointer(event) {
    const point = toField(event.clientX, event.clientY);
    pointerX = point.x;
    pointerY = point.y;
  }
  canvas.addEventListener('pointerdown', (event) => {
    pointerActive = true;
    trackPointer(event);
    actions |= ACTION_CONFIRM;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (pointerActive) trackPointer(event);
  });
  function releasePointer() {
    pointerActive = false;
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);

  return {
    /**
     * Steering for this step: { x, y } is a unit-ish vector (diagonals are
     * normalised), dash says whether the dash key is held. The pointer wins
     * over keys while it is held, so touch players just drag the turkey.
     */
    steer(turkeyX, turkeyY) {
      if (pointerActive) {
        const dx = pointerX - turkeyX;
        const dy = pointerY - turkeyY;
        const length = Math.hypot(dx, dy);
        if (length > 14) return { x: dx / length, y: dy / length, dash: held.dash };
        return { x: 0, y: 0, dash: held.dash };
      }
      let x = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      let y = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y, dash: held.dash };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
