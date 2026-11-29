// Boot and the one loop. The world advances in fixed 1/60 s steps (several
// in a slow frame, none in a fast one) and the renderer paints what is
// there. Two players share the keyboard through input.js; Enter, Space or
// a click restarts a finished match, and the first key or click unlocks
// the synthesised sound.
//
// ?shot=cover|heavy|block|winner stages that scene from shots.js instead
// of running the loop, paints it twice and sets window.__shotReady.
import { STEP } from './config.js';
import { createWorld, PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';
import { createEffects } from './effects.js';
import { createAudio } from './audio.js';
import { createInput, P1_KEYS, P2_KEYS } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const effects = createEffects();
const audio = createAudio();
const world = createWorld({ effects, audio: shot ? null : audio });
const renderer = createRenderer(canvas);

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, effects);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(window);
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  window.addEventListener('mousedown', () => audio.unlock(), { once: true });

  let accumulator = 0;
  let last = performance.now();
  let announcedPhase = '';

  // Screen readers hear the round change hands, as the banners show it.
  function announce() {
    const s = world.state;
    if (s.phase === announcedPhase) return;
    announcedPhase = s.phase;
    if (s.phase === PHASE_INTRO) status.textContent = `Round ${s.round}. Get ready.`;
    else if (s.phase === PHASE_FIGHT) status.textContent = 'Fight!';
    else if (s.phase === PHASE_ROUND_END) {
      status.textContent = s.roundWinner ? `${s.roundWinner.def.name} wins the round.` : 'Draw.';
    } else if (s.phase === PHASE_MATCH_END && s.matchWinner) {
      status.textContent = `${s.matchWinner.def.name} wins the match. Press Enter to fight again.`;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      const confirm = input.confirm();
      world.update(STEP, [input.snapshot(P1_KEYS), input.snapshot(P2_KEYS)], confirm);
      accumulator -= STEP;
    }
    announce();
    renderer.draw(world.state, effects);
  }

  status.textContent = 'Ember and Tide. Round 1. Get ready.';
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
