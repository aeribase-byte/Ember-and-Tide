// The four screenshot scenes behind ?shot=cover|heavy|block|winner. Each one
// sets up a real match and then plays the actual rules forward in fixed
// steps, feeding the world the same input snapshots a keyboard would — so
// what is captured is the game itself, mid-hit, sparks and all, never a
// posed fake. Every scene steps until the moment it exists to show.
import { STEP } from './config.js';
import { PHASE_ROUND_END } from './world.js';

const IDLE = { move: 0, block: false, jump: false, light: false, heavy: false };
const MAX_STEPS = 900;

function input(partial) {
  return { ...IDLE, ...partial };
}

function stepUntil(world, inputs, done, max = MAX_STEPS) {
  for (let i = 0; i < max && !done(); i += 1) world.update(STEP, inputs);
}

/** A fresh match, already past the intro, with the clock set for the scene. */
function liveMatch(world, timer) {
  world.startMatch();
  world.skipIntro();
  world.state.timer = timer;
  return world.state;
}

/** Ember's spear lands on Tide mid-duel: the cover. */
function stageCover(world) {
  const state = liveMatch(world, 47);
  const [ember, tide] = state.fighters;
  state.round = 2;
  ember.roundsWon = 1;
  ember.x = 430;
  ember.health = 82;
  tide.x = 600;
  tide.health = 64;
  world.update(STEP, [input({ light: true }), IDLE]);
  stepUntil(world, [IDLE, IDLE], () => tide.health < 64);
  // Through the hitstop and a few frames past it: the spark is still flying
  // but the white hit-flash has ebbed, so Tide reads blue, not bleached.
  for (let i = 0; i < 6; i += 1) world.update(STEP, [IDLE, IDLE]);
}

/** Ember's heavy thrust connects across a gap Tide's fans could never cross. */
function stageHeavy(world) {
  const state = liveMatch(world, 38);
  const [ember, tide] = state.fighters;
  ember.x = 380;
  ember.health = 90;
  tide.x = 585;
  tide.health = 58;
  world.update(STEP, [input({ heavy: true }), IDLE]);
  stepUntil(world, [IDLE, IDLE], () => tide.health < 58);
  // Past the long heavy hitstop, flash ebbing, the spear still run through.
  for (let i = 0; i < 9; i += 1) world.update(STEP, [IDLE, IDLE]);
}

/** Tide reads the jab and blocks it: guard arc up, blue block spark flying. */
function stageBlock(world) {
  const state = liveMatch(world, 44);
  const [ember, tide] = state.fighters;
  ember.x = 470;
  ember.health = 90;
  tide.x = 640;
  tide.health = 71;
  const guard = input({ block: true });
  world.update(STEP, [input({ light: true }), guard]);
  stepUntil(world, [IDLE, guard], () => tide.state === 'blockstun');
  world.update(STEP, [IDLE, guard]); // let the block spark spread off the guard
}

/** The last jab lands: Tide is down and the round banner names the winner. */
function stageWinner(world) {
  const state = liveMatch(world, 29);
  const [ember, tide] = state.fighters;
  ember.x = 430;
  ember.health = 77;
  tide.x = 600;
  tide.health = 5;
  world.update(STEP, [input({ light: true }), IDLE]);
  stepUntil(world, [IDLE, IDLE], () => state.phase === PHASE_ROUND_END);
  stepUntil(world, [IDLE, IDLE], () => state.phaseTime >= 0.95);
}

/** Set the world to the named scene (any other name is the cover). */
export function stageShot(name, world) {
  if (name === 'heavy') stageHeavy(world);
  else if (name === 'block') stageBlock(world);
  else if (name === 'winner') stageWinner(world);
  else stageCover(world);
}
