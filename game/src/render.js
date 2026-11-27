// Painting only: world state in, pixels out. The 1280x720 arena is scaled to
// fit the window and centred. Everything is flat canvas shapes in an autumn
// palette — turkey, farmer, ovens, hay, corn and the gate — plus the HUD and
// the title / pause / end panels. Text stays large so a shrunken screenshot
// still reads at a glance.

import { CORN, FIELD, FONT, GATE, HAY_BALES, LIVES, OVENS, OVEN, PALETTE, STAGES } from './config.js';
import { MOOD_CHASE, MOOD_SEARCH, MOOD_STUNNED } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let banner = '';
  let bannerFor = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * canvas.width;
    const py = ((clientY - rect.top) / rect.height) * canvas.height;
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function text(value, x, y, size, color, align, bold) {
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.arcTo(x + width, y, x + width, y + radius, radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
    ctx.lineTo(x + radius, y + height);
    ctx.arcTo(x, y + height, x, y + height - radius, radius);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.closePath();
  }

  function drawGround(stage) {
    const kitchen = stage >= 2;
    ctx.fillStyle = kitchen ? PALETTE.kitchenGround : PALETTE.farmGround;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = kitchen ? PALETTE.kitchenGroundDark : PALETTE.farmGroundDark;
    const tile = 80;
    for (let ty = 0; ty < FIELD.height / tile; ty += 1) {
      for (let tx = 0; tx < FIELD.width / tile; tx += 1) {
        if ((tx + ty) % 2 === 0) ctx.fillRect(tx * tile, ty * tile, tile, tile);
      }
    }
    // Fence around the yard.
    ctx.fillStyle = PALETTE.fenceDark;
    ctx.fillRect(0, 0, FIELD.width, FIELD.wall);
    ctx.fillRect(0, FIELD.height - FIELD.wall, FIELD.width, FIELD.wall);
    ctx.fillRect(0, 0, FIELD.wall, FIELD.height);
    ctx.fillRect(FIELD.width - FIELD.wall, 0, FIELD.wall, FIELD.height);
    ctx.fillStyle = PALETTE.fence;
    for (let x = 8; x < FIELD.width; x += 42) {
      ctx.fillRect(x, 4, 10, FIELD.wall - 8);
      ctx.fillRect(x, FIELD.height - FIELD.wall + 4, 10, FIELD.wall - 8);
    }
    for (let y = 8; y < FIELD.height; y += 42) {
      ctx.fillRect(4, y, FIELD.wall - 8, 10);
      ctx.fillRect(FIELD.width - FIELD.wall + 4, y, FIELD.wall - 8, 10);
    }
  }

  function drawHay() {
    for (const bale of HAY_BALES) {
      ctx.fillStyle = PALETTE.hayDark;
      roundRect(bale.x, bale.y + 5, bale.width, bale.height, 12);
      ctx.fill();
      ctx.fillStyle = PALETTE.hay;
      roundRect(bale.x, bale.y, bale.width, bale.height, 12);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 3;
      for (let i = 1; i <= 3; i += 1) {
        const x = bale.x + (bale.width / 4) * i;
        ctx.beginPath();
        ctx.moveTo(x, bale.y + 8);
        ctx.lineTo(x, bale.y + bale.height - 8);
        ctx.stroke();
      }
    }
  }

  function drawOvens(state, ovenHot, ovenRect, time) {
    for (let i = 0; i < OVENS.length; i += 1) {
      const rect = ovenRect(i);
      const hot = ovenHot(i);
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2;
      if (hot) {
        const pulse = 0.85 + 0.15 * Math.sin(time * 5 + i * 2);
        ctx.fillStyle = PALETTE.ovenHeat;
        ctx.beginPath();
        ctx.arc(cx, cy, OVEN.heatRadius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 110, 30, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 7]);
        ctx.beginPath();
        ctx.arc(cx, cy, OVEN.heatRadius * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = PALETTE.ovenBody;
      roundRect(rect.x, rect.y, rect.width, rect.height, 8);
      ctx.fill();
      ctx.fillStyle = hot ? PALETTE.ovenDoor : '#565d6b';
      roundRect(rect.x + 14, rect.y + 22, rect.width - 28, rect.height - 34, 6);
      ctx.fill();
      ctx.fillStyle = '#22262f';
      ctx.fillRect(rect.x + 12, rect.y + 10, rect.width - 24, 6);
      text('OVEN', cx, rect.y + rect.height - 4, 13, PALETTE.text, 'center', true);
    }
  }

  function drawGate(state, time) {
    ctx.fillStyle = state.gateOpen ? PALETTE.gateOpen : PALETTE.gateLocked;
    roundRect(GATE.x, GATE.y, GATE.width, GATE.height, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 3; i += 1) {
      ctx.fillRect(GATE.x + 10 + i * 18, GATE.y + 8, 7, GATE.height - 16);
    }
    if (state.gateOpen) {
      const bob = Math.sin(time * 6) * 4;
      ctx.fillStyle = PALETTE.text;
      ctx.beginPath();
      ctx.moveTo(GATE.x - 26, GATE.y + GATE.height / 2 + bob);
      ctx.lineTo(GATE.x - 52, GATE.y + GATE.height / 2 - 13 + bob);
      ctx.lineTo(GATE.x - 52, GATE.y + GATE.height / 2 + 13 + bob);
      ctx.closePath();
      ctx.fill();
    }
    text(state.gateOpen ? 'ESCAPE!' : 'GATE', GATE.x + GATE.width / 2, GATE.y - 8, 15, PALETTE.text, 'center', true);
  }

  function drawCorn(state) {
    for (const corn of state.corns) {
      if (!corn.active) continue;
      const y = corn.y + Math.sin(corn.bob) * 3;
      ctx.fillStyle = PALETTE.cornDark;
      ctx.beginPath();
      ctx.ellipse(corn.x, y + 3, 10, 15, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(corn.x, y, 9, 14, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7fb069';
      ctx.beginPath();
      ctx.moveTo(corn.x - 3, y + 12);
      ctx.lineTo(corn.x - 13, y + 20);
      ctx.lineTo(corn.x + 2, y + 16);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawKnives(state) {
    for (const knife of state.knives) {
      if (!knife.active) continue;
      if (knife.phase === 'warn') {
        const grow = 1 - knife.timer / 0.72;
        ctx.strokeStyle = PALETTE.danger;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(knife.x, knife.y, 8 + grow * 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 77, 61, 0.25)';
        ctx.beginPath();
        ctx.arc(knife.x, knife.y, 8 + grow * 16, 0, Math.PI * 2);
        ctx.fill();
        text('!', knife.x, knife.y + 6, 20, PALETTE.danger, 'center', true);
      } else {
        const drop = knife.phase === 'fall' ? (1 - knife.timer / 0.16) * 46 : 46;
        const y = knife.y - 46 + drop;
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(knife.x, knife.y + 4, 16, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.knifeHandle;
        ctx.fillRect(knife.x - 4, y - 26, 8, 16);
        ctx.fillStyle = PALETTE.knifeBlade;
        ctx.beginPath();
        ctx.moveTo(knife.x - 8, y - 10);
        ctx.lineTo(knife.x + 8, y - 10);
        ctx.lineTo(knife.x, y + 8);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawTurkey(turkey) {
    if (turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 12) % 2 === 0) return;
    const bob = Math.sin(turkey.waddle) * 2.2;
    const x = turkey.x;
    const y = turkey.y + bob;
    // Tail fan behind the body.
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = PALETTE.turkeyTail[i];
      ctx.beginPath();
      ctx.arc(x - turkey.facing * 12, y, 24 - i * 5, Math.PI * 0.55, Math.PI * 1.45);
      ctx.fill();
    }
    // Feet.
    ctx.fillStyle = PALETTE.turkeyBeak;
    const stepA = Math.sin(turkey.waddle * 2) * 5;
    ctx.fillRect(x - 10 + stepA, y + 15, 7, 8);
    ctx.fillRect(x + 3 - stepA, y + 15, 7, 8);
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(x, y, 22, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head, beak, wattle.
    const hx = x + turkey.facing * 17;
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(hx, y - 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(hx + turkey.facing * 7, y - 13);
    ctx.lineTo(hx + turkey.facing * 15, y - 10);
    ctx.lineTo(hx + turkey.facing * 7, y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ctx.beginPath();
    ctx.ellipse(hx + turkey.facing * 4, y - 4, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(hx + turkey.facing * 3, y - 14, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (turkey.inHeat) {
      text('HOT!', x, y - 34, 16, PALETTE.danger, 'center', true);
    }
  }

  function drawFarmer(farmer) {
    const x = farmer.x;
    const y = farmer.y;
    const legSwing = Math.sin(farmer.stride) * 6;
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(x - 11 + legSwing * 0.4, y + 8, 9, 16);
    ctx.fillRect(x + 2 - legSwing * 0.4, y + 8, 9, 16);
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(x - 15, y - 14, 30, 26, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(x - 10, y - 4, 20, 16);
    // Net in the leading hand.
    const nx = x + farmer.facing * 24;
    ctx.strokeStyle = PALETTE.knifeHandle;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + farmer.facing * 12, y - 4);
    ctx.lineTo(nx, y - 16);
    ctx.stroke();
    ctx.strokeStyle = '#e8e2d4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(nx + farmer.facing * 6, y - 18, 11, 0, Math.PI * 2);
    ctx.stroke();
    // Head and hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(x, y - 22, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.fillRect(x - 16, y - 32, 32, 6);
    ctx.fillRect(x - 10, y - 40, 20, 9);
    // Mood bubble.
    if (farmer.mood === MOOD_CHASE) text('!', x, y - 52, 30, PALETTE.danger, 'center', true);
    else if (farmer.mood === MOOD_SEARCH) text('?', x, y - 52, 26, PALETTE.text, 'center', true);
    else if (farmer.mood === MOOD_STUNNED) text('Zzz', x, y - 52, 18, PALETTE.text, 'center', true);
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.fillStyle = p.kind === 'feather' ? '#f3e5cf' : p.kind === 'spark' ? '#ffd23e' : '#ffe98a';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.kind === 'feather' ? 7 : 4, p.kind === 'feather' ? 4 : 3, p.life * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHud(state, best) {
    ctx.textBaseline = 'top';
    const score = Math.floor(state.score);
    text(`Score ${score}`, 38, 36, 30, PALETTE.text, 'left', true);
    text(`Corn ${state.cornEaten}/${CORN.needed}`, 38, 72, 24, PALETTE.corn, 'left', true);
    text(STAGES[state.stage].name, FIELD.width / 2, 36, 26, PALETTE.text, 'center', true);
    text(`Best ${best}`, FIELD.width / 2, 68, 20, PALETTE.muted, 'center', false);
    // Lives as little turkeys.
    text('Lives', FIELD.width - 38, 36, 24, PALETTE.text, 'right', true);
    for (let i = 0; i < LIVES; i += 1) {
      const lx = FIELD.width - 52 - i * 34;
      ctx.fillStyle = i < state.lives ? PALETTE.turkeyBody : 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(lx, 82, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < state.lives ? PALETTE.turkeyTail[1] : 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(lx - 8, 82, 9, Math.PI * 0.6, Math.PI * 1.4);
      ctx.fill();
    }
    // Escape progress bar.
    const barW = 380;
    const barX = (FIELD.width - barW) / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(barX, 96, barW, 16, 8);
    ctx.fill();
    ctx.fillStyle = state.gateOpen ? PALETTE.gateOpen : PALETTE.corn;
    const filled = Math.min(1, state.cornEaten / CORN.needed) * (barW - 6);
    if (filled > 4) {
      roundRect(barX + 3, 99, filled, 10, 5);
      ctx.fill();
    }
    text(state.gateOpen ? 'GATE OPEN — RUN!' : 'Escape meter', FIELD.width / 2, 116, 17, PALETTE.text, 'center', true);
    // Stamina.
    const turkey = state.turkey;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(38, 104, 170, 13, 6);
    ctx.fill();
    ctx.fillStyle = turkey.stamina > 0.25 ? PALETTE.good : PALETTE.danger;
    if (turkey.stamina > 0.02) {
      roundRect(41, 107, (turkey.stamina) * 164, 7, 4);
      ctx.fill();
    }
    text('Dash', 38, 120, 15, PALETTE.text, 'left', true);
    ctx.textBaseline = 'alphabetic';
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 660;
    const height = 150 + lines.length * 34 + 66;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    ctx.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 16);
    ctx.fill();
    ctx.strokeStyle = accent || PALETTE.panelEdge;
    ctx.lineWidth = 3;
    roundRect(x, y, width, height, 16);
    ctx.stroke();
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center', true);
    lines.forEach((line, i) => {
      text(line, FIELD.width / 2, y + 122 + i * 34, 23, PALETTE.muted, 'center', false);
    });
    text(prompt, FIELD.width / 2, y + height - 30, 25, PALETTE.corn, 'center', true);
  }

  function drawVignette(state) {
    const turkey = state.turkey;
    const farmer = state.farmer;
    const dist = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
    const danger = farmer.mood === MOOD_CHASE ? Math.max(0, 1 - dist / 520) : 0;
    const heat = turkey.inHeat ? 0.35 : 0;
    const alpha = Math.max(danger * 0.4, heat);
    if (alpha <= 0.01) return;
    const gradient = ctx.createRadialGradient(
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.32,
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.78,
    );
    gradient.addColorStop(0, 'rgba(255,40,20,0)');
    gradient.addColorStop(1, `rgba(255,40,20,${alpha.toFixed(3)})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function showBanner(message) {
    banner = message;
    bannerFor = 1.6;
  }

  function draw(state, screen, best, helpers, dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const time = state.elapsed;
    drawGround(state.stage);
    drawGate(state, time);
    drawOvens(state, helpers.ovenHot, helpers.ovenRect, time);
    drawHay();
    drawCorn(state);
    drawKnives(state);
    drawFarmer(state.farmer);
    drawTurkey(state.turkey);
    drawParticles(state);
    drawVignette(state);
    if (screen !== SCREEN_TITLE) drawHud(state, best);
    if (bannerFor > 0) {
      bannerFor = Math.max(0, bannerFor - (dt || 0));
      text(banner, FIELD.width / 2, 168, 44, PALETTE.danger, 'center', true);
    }
    if (screen === SCREEN_TITLE) {
      drawPanel('GOBBLE DASH', [
        'The Great Thanksgiving Escape',
        'You are the turkey. The farmer wants dinner!',
        'Move: Arrows / WASD / mouse / touch · Dash: Shift',
        'Eat 10 corn to open the gate. Dodge knives & ovens!',
        `Best score: ${best}`,
      ], 'Press Space or click to RUN!');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The farmer is catching his breath.'], 'Press P to keep running');
    } else if (screen === SCREEN_CAUGHT) {
      drawPanel('CAUGHT FOR DINNER!', [
        `Score: ${Math.floor(state.score)}   Best: ${best}`,
        `Corn eaten: ${state.cornEaten}/${CORN.needed} · Survived ${state.elapsed.toFixed(0)}s`,
        'So close! The gravy was already warming...',
      ], 'Press Space or click to try again', PALETTE.danger);
    } else if (screen === SCREEN_ESCAPED) {
      drawPanel('YOU ESCAPED!', [
        `Score: ${Math.floor(state.score)}   Best: ${best}`,
        `Corn eaten: ${state.cornEaten}/${CORN.needed} · Escaped in ${state.elapsed.toFixed(0)}s`,
        'No turkey on the table this year. Gobble gobble!',
      ], 'Press Space or click to play again', PALETTE.good);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField, showBanner };
}
