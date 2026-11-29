// Everything the player sees, drawn on one canvas: the sunset stage (sky,
// sun, sea, headlands, the pier deck), the two fighters (posed from their
// live state: walk bob, crouch-block, spear thrust and fan sweep scaled by
// the move's own reach, hit-flash, the fallen pose), the spark effects, and
// the UI — health bars with names and round pips, the round clock, the move
// a fighter is throwing, banners, and the controls along the bottom.
// The stage stays warm and dark behind the fighters so their colours read.
import { FLOOR_Y, MAX_HEALTH, ROUNDS_TO_WIN, VIEW_WIDTH } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

const INK = '#ffe9d6';

// Fixed star field (a tiny LCG, so the sky never flickers between frames).
const STARS = [];
{
  let seed = 1234567;
  for (let i = 0; i < 42; i += 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const x = seed % VIEW_WIDTH;
    seed = (seed * 1103515245 + 12345) % 2147483648;
    STARS.push({ x, y: seed % 190, r: (seed % 10) / 6 + 0.4 });
  }
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** How far a weapon is extended: pulled back in startup, full in active, easing home in recovery. */
export function attackExtension(fighter) {
  if (!fighter.attack) return 0;
  const move = fighter.attack.move;
  const t = fighter.stateTime;
  if (t < move.startup) return -0.22 * (t / move.startup);
  if (t < move.startup + move.active) return 1;
  const done = (t - move.startup - move.active) / move.recovery;
  return Math.max(0, 1 - done * 1.15);
}

function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#2b1035');
  sky.addColorStop(0.42, '#7a2545');
  sky.addColorStop(0.74, '#e2603f');
  sky.addColorStop(1, '#f7a54b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, FLOOR_Y);

  ctx.fillStyle = '#ffffff';
  for (const star of STARS) {
    ctx.globalAlpha = 0.5 * (1 - star.y / 220);
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Low sun over the water, with a soft halo.
  const sunX = 872;
  const sunY = 408;
  const halo = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,190,90,0.55)');
  halo.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffdf9e';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
  ctx.fill();

  // Slow clouds, dark against the sky.
  ctx.fillStyle = 'rgba(56,20,54,0.55)';
  for (const cloud of [{ x: 180, y: 108, s: 1 }, { x: 620, y: 168, s: 0.7 }, { x: 1050, y: 84, s: 1.25 }]) {
    const cx = ((cloud.x + time * 7 * cloud.s) % (VIEW_WIDTH + 320)) - 160;
    ctx.beginPath();
    ctx.ellipse(cx, cloud.y, 86 * cloud.s, 17 * cloud.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * cloud.s, cloud.y + 5 * cloud.s, 54 * cloud.s, 13 * cloud.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * cloud.s, cloud.y + 6 * cloud.s, 48 * cloud.s, 11 * cloud.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // The sea band, with the sun's reflection shimmering on it.
  const sea = ctx.createLinearGradient(0, 452, 0, FLOOR_Y);
  sea.addColorStop(0, '#93392a');
  sea.addColorStop(1, '#5e2438');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 452, VIEW_WIDTH, FLOOR_Y - 452);
  ctx.fillStyle = '#ffb35c';
  for (let i = 0; i < 8; i += 1) {
    const w = 58 + Math.sin(time * 2.1 + i * 1.7) * 22;
    ctx.globalAlpha = 0.16 + (i % 3) * 0.05;
    ctx.fillRect(sunX - w / 2 + Math.sin(time * 1.3 + i) * 9, 466 + i * 16, w, 3);
  }
  ctx.globalAlpha = 1;

  // Distant headlands, left and right.
  ctx.fillStyle = '#33142f';
  ctx.beginPath();
  ctx.moveTo(0, 452);
  ctx.quadraticCurveTo(150, 402, 330, 452);
  ctx.lineTo(330, FLOOR_Y);
  ctx.lineTo(0, FLOOR_Y);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(VIEW_WIDTH, 452);
  ctx.quadraticCurveTo(1150, 416, 1030, 452);
  ctx.lineTo(1030, FLOOR_Y);
  ctx.lineTo(VIEW_WIDTH, FLOOR_Y);
  ctx.closePath();
  ctx.fill();

  // The pier deck the duel is fought on: dark planks, a lit top edge.
  ctx.fillStyle = '#241222';
  ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, 720 - FLOOR_Y);
  ctx.fillStyle = '#7a4256';
  ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 40; x < VIEW_WIDTH; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 8);
    ctx.lineTo(x, 720);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,180,120,0.10)';
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y + 44);
  ctx.lineTo(VIEW_WIDTH, FLOOR_Y + 44);
  ctx.stroke();
}

/** A war fan: a coloured wedge with dark ribs, pivoting at the hand. */
function drawFan(ctx, x, y, open, radius, colours, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = colours.light;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, radius, -open / 2, open / 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = colours.accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = colours.dark;
  ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i += 1) {
    const a = (open / 2) * (i / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWeapon(ctx, fighter, drop) {
  const c = fighter.def.colours;
  const ext = attackExtension(fighter);
  const move = fighter.attack ? fighter.attack.move : null;
  ctx.lineCap = 'round';

  if (fighter.def.id === 'ember') {
    // The spear: resting angled across the body; thrust level when attacking.
    let butt;
    let tip;
    let shaftY;
    if (fighter.attack) {
      shaftY = -106 + drop;
      butt = { x: -20 + ext * 12, y: shaftY + 5 };
      tip = { x: 26 + move.reach * Math.max(0, ext) + 30, y: shaftY };
    } else {
      butt = { x: -16, y: -82 + drop };
      tip = { x: 78, y: -130 + drop };
      shaftY = tip.y;
    }
    // Rear hand, then the shaft, then the front hand and the spearhead.
    ctx.strokeStyle = c.main;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(6, -120 + drop);
    ctx.lineTo(butt.x + 16, butt.y - 2);
    ctx.stroke();
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(butt.x, butt.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.strokeStyle = c.main;
    ctx.beginPath();
    ctx.moveTo(12, -122 + drop);
    ctx.lineTo(fighter.attack ? 14 + ext * 12 : 30, shaftY + 1);
    ctx.stroke();
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(tip.x + 16, tip.y);
    ctx.lineTo(tip.x, tip.y - 5.5);
    ctx.lineTo(tip.x, tip.y + 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.light;
    ctx.fillRect(tip.x - 3, tip.y + 5, 4, 9); // the tassel under the head
    return;
  }

  // Tide's twin fans: folded near the chest at rest, swept out on attack.
  const frontBase = { x: 15, y: -100 + drop };
  const backBase = { x: -11, y: -110 + drop };
  let front = frontBase;
  let back = backBase;
  let frontOpen = 0.55;
  let backOpen = 0.45;
  let radius = 23;
  if (fighter.attack) {
    const reachOut = Math.max(0, ext) * (move ? move.reach : 0);
    front = { x: frontBase.x + reachOut * 0.52, y: frontBase.y - 2 };
    frontOpen = 0.55 + Math.max(0, ext) * 0.95;
    radius = 27;
    if (fighter.attack.key === 'heavy') {
      back = { x: backBase.x + reachOut * 0.4 + 8, y: backBase.y + 12 };
      backOpen = 0.5 + Math.max(0, ext) * 0.9;
    }
  }
  ctx.strokeStyle = c.main;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-6, -118 + drop);
  ctx.lineTo(back.x, back.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, -120 + drop);
  ctx.lineTo(front.x, front.y);
  ctx.stroke();
  drawFan(ctx, back.x, back.y, backOpen, radius - 4, c, -0.5);
  drawFan(ctx, front.x, front.y, frontOpen, radius, c, -0.08);
}

function drawFighter(ctx, fighter, time) {
  const c = fighter.def.colours;
  const H = fighter.def.bodyHeight;
  ctx.save();
  ctx.translate(fighter.x, fighter.y);

  // Ground shadow, wider when the fighter is down.
  ctx.fillStyle = 'rgba(18,3,10,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 6, fighter.state === 'ko' ? 62 : 36, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(fighter.facing, 1);
  if (fighter.state === 'ko') ctx.rotate(-1.28); // fallen backwards onto the deck

  const airborne = fighter.y < FLOOR_Y - 1;
  const drop = fighter.blocking ? 9 : 0;
  const bob = fighter.state === 'ko' ? 0
    : fighter.moving && !airborne ? Math.sin(time * 15 + (fighter.def.id === 'tide' ? 2 : 0)) * 3
    : Math.sin(time * 2.2 + (fighter.def.id === 'tide' ? 1 : 0)) * 1.4;
  ctx.translate(0, bob);
  if (fighter.state === 'hitstun') ctx.rotate(-0.15);
  if (fighter.state === 'blockstun') ctx.rotate(-0.06);

  const hipY = -H * 0.47 + drop * 0.3;
  // Legs in a fighter's stance (tucked when airborne).
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, hipY);
  ctx.lineTo(airborne ? 13 : 17, airborne ? -14 : -2);
  ctx.moveTo(3, hipY);
  ctx.lineTo(airborne ? -13 : -16, airborne ? -7 : -2);
  ctx.stroke();

  // Tide's long hair falls behind her robe.
  if (fighter.def.id === 'tide') {
    ctx.fillStyle = c.hair;
    roundRectPath(ctx, -15, -H + 8 + drop, 11, 54, 5);
    ctx.fill();
  }

  // The robe: a trapezoid from shoulders to hem, a sash at the waist.
  const shoulderY = -H + 22 + drop;
  const hemY = -H * 0.38;
  ctx.fillStyle = c.main;
  ctx.beginPath();
  ctx.moveTo(-16, shoulderY);
  ctx.lineTo(16, shoulderY);
  ctx.lineTo(23, hemY);
  ctx.lineTo(-23, hemY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.light;
  ctx.beginPath();
  ctx.moveTo(-7, shoulderY);
  ctx.lineTo(7, shoulderY);
  ctx.lineTo(0, shoulderY + 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.accent;
  ctx.fillRect(-19, -H * 0.55 + drop * 0.5, 38, 6);

  drawWeapon(ctx, fighter, drop);

  // Head, hair, and each fighter's mark: Ember's topknot, Tide's ribbon.
  const headY = -H + 8 + drop;
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(3, headY, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(3, headY - 2, 11.4, Math.PI * 0.92, Math.PI * 2.02);
  ctx.closePath();
  ctx.fill();
  if (fighter.def.id === 'ember') {
    ctx.beginPath();
    ctx.arc(3, headY - 14, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.accent;
    ctx.fillRect(-1.5, headY - 11, 9, 3);
  } else {
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(11, headY - 9);
    ctx.lineTo(19, headY - 13);
    ctx.lineTo(17, headY - 4);
    ctx.closePath();
    ctx.fill();
  }

  // A blocking fighter raises a bright guard arc in front of the body.
  if (fighter.blocking || fighter.state === 'blockstun') {
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.arc(30, -H * 0.55 + drop, 44, -1.2, 1.2);
    ctx.lineTo(30, -H * 0.55 + drop);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(30, -H * 0.55 + drop, 44, -1.2, 1.2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // The white flash on the frame a blow lands: a brief wash, never a costume change.
  if (fighter.flash > 0) {
    ctx.globalAlpha = Math.min(0.5, (fighter.flash / 0.09) * 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-16, shoulderY);
    ctx.lineTo(16, shoulderY);
    ctx.lineTo(23, hemY);
    ctx.lineTo(-23, hemY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3, headY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawHealthBar(ctx, fighter, mirror, time) {
  const w = 500;
  const h = 22;
  const x = mirror ? VIEW_WIDTH - 36 - w : 36;
  const y = 30;
  const c = fighter.def.colours;

  ctx.textAlign = mirror ? 'right' : 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(fighter.def.name, mirror ? x + w : x, 21);
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.globalAlpha = 0.75;
  ctx.fillText(mirror ? 'PLAYER 2' : 'PLAYER 1', mirror ? x + w : x, 68);
  ctx.globalAlpha = 1;

  roundRectPath(ctx, x - 3, y - 3, w + 6, h + 6, 7);
  ctx.fillStyle = 'rgba(10,4,14,0.6)';
  ctx.fill();
  ctx.fillStyle = '#3d0f18';
  ctx.fillRect(x, y, w, h);
  const fill = Math.max(0, fighter.health / MAX_HEALTH) * w;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, c.light);
  grad.addColorStop(1, c.main);
  ctx.fillStyle = grad;
  if (fighter.health <= 25 && fighter.state !== 'ko') {
    ctx.globalAlpha = 0.72 + Math.sin(time * 9) * 0.28;
  }
  if (mirror) ctx.fillRect(x + w - fill, y, fill, h);
  else ctx.fillRect(x, y, fill, h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.fillRect(x, y, w, 5);

  // Round pips at the bar's inner end.
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    const px = mirror ? x + 12 + i * 20 : x + w - 12 - i * 20;
    ctx.beginPath();
    ctx.arc(px, y + h + 16, 6, 0, Math.PI * 2);
    if (fighter.roundsWon > i) {
      ctx.fillStyle = c.accent;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,233,214,0.6)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  // The move being thrown, named below the pips under the attacker's bar.
  if (fighter.state === 'attack' && fighter.attack) {
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillStyle = c.accent;
    ctx.textAlign = mirror ? 'left' : 'right';
    ctx.fillText(fighter.attack.move.name.toUpperCase(), mirror ? x : x + w, 90);
  }
}

function drawBanner(ctx, main, sub, colour = INK, scale = 1) {
  ctx.save();
  ctx.translate(VIEW_WIDTH / 2, 292);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '800 66px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(16,3,12,0.85)';
  ctx.strokeText(main, 0, 0);
  ctx.fillStyle = colour;
  ctx.fillText(main, 0, 0);
  if (sub) {
    ctx.font = '600 23px system-ui, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeText(sub, 0, 42);
    ctx.fillStyle = INK;
    ctx.fillText(sub, 0, 42);
  }
  ctx.restore();
}

function drawUI(ctx, state) {
  const [ember, tide] = state.fighters;
  drawHealthBar(ctx, ember, false, state.time);
  drawHealthBar(ctx, tide, true, state.time);

  // The round clock, centre top.
  roundRectPath(ctx, VIEW_WIDTH / 2 - 43, 16, 86, 54, 10);
  ctx.fillStyle = 'rgba(10,4,14,0.62)';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = '800 33px system-ui, sans-serif';
  ctx.fillStyle = state.phase === PHASE_FIGHT && state.timer <= 10 ? '#ff6b57' : INK;
  ctx.fillText(String(Math.ceil(state.timer)), VIEW_WIDTH / 2, 56);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = INK;
  ctx.fillText(`ROUND ${state.round}`, VIEW_WIDTH / 2, 88);
  ctx.globalAlpha = 1;

  if (state.phase === PHASE_INTRO) {
    if (state.phaseTime < 0.95) drawBanner(ctx, `ROUND ${state.round}`, 'First to 2 rounds takes the match');
    else drawBanner(ctx, 'FIGHT!', '', '#ffd23f', 1 + Math.max(0, 0.3 - (state.phaseTime - 0.95)) * 0.8);
  } else if (state.phase === PHASE_ROUND_END) {
    if (state.roundFinish === 'ko' && state.phaseTime < 0.55) {
      drawBanner(ctx, 'K.O.!', '', '#ff5340', 1.15);
    } else if (state.roundFinish === 'draw') {
      drawBanner(ctx, 'DRAW', 'Even health — no round awarded');
    } else if (state.roundWinner) {
      drawBanner(
        ctx,
        `${state.roundWinner.def.name} WINS`,
        state.roundFinish === 'time' ? 'Time — more health left standing' : 'By knockout',
        state.roundWinner.def.colours.accent,
      );
    }
  } else if (state.phase === PHASE_MATCH_END && state.matchWinner) {
    drawBanner(
      ctx,
      `${state.matchWinner.def.name} WINS THE MATCH`,
      'Press Enter or click to fight again',
      state.matchWinner.def.colours.accent,
    );
  }

  // Controls along the bottom edge, over the dark deck.
  ctx.fillStyle = 'rgba(12,4,16,0.55)';
  ctx.fillRect(0, 678, VIEW_WIDTH, 42);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,233,214,0.92)';
  ctx.textAlign = 'left';
  ctx.fillText('P1 · A/D move · W jump · S block · F light · G heavy', 20, 705);
  ctx.textAlign = 'right';
  ctx.fillText('P2 · ←/→ move · ↑ jump · ↓ block · K light · L heavy', VIEW_WIDTH - 20, 705);
  ctx.textAlign = 'center';
  ctx.globalAlpha = 0.6;
  ctx.fillText('EMBER & TIDE — SUNSET DUEL', VIEW_WIDTH / 2, 705);
  ctx.globalAlpha = 1;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, effects) {
      const off = effects ? effects.offset() : { x: 0, y: 0 };
      ctx.save();
      ctx.translate(off.x, off.y);
      drawStage(ctx, state.time);
      // The fighter not attacking is drawn first, so the striker reads on top.
      const [a, b] = state.fighters;
      const order = a.state === 'attack' ? [b, a] : [a, b];
      for (const fighter of order) drawFighter(ctx, fighter, state.time);
      if (effects) effects.draw(ctx);
      ctx.restore();
      drawUI(ctx, state);
    },
  };
}
