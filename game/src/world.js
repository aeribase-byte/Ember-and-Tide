// The match itself: phases (intro, fight, round end, match end), the round
// clock, physics, facing, body push-apart, and handing landed attacks to
// combat.js. The world is stepped in fixed STEP slices by main.js (and by
// shots.js, which scripts the same inputs a keyboard would produce).
// While effects report hitstop, the world does not advance at all: the
// freeze is the impact.
import {
  FLOOR_Y, GRAVITY, INTRO_SECONDS, PUSH_FRICTION, ROUND_END_SECONDS,
  ROUND_SECONDS, ROUNDS_TO_WIN, STAGE_MAX_X, STAGE_MIN_X,
} from './config.js';
import { EMBER, TIDE, createFighter, moveDuration, resetFighter } from './fighters.js';
import { resolveHit } from './combat.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const EMBER_HOME_X = 400;
const TIDE_HOME_X = 880;
const IDLE_INPUT = { move: 0, block: false, jump: false, light: false, heavy: false };

export function createWorld({ effects, audio } = {}) {
  const ember = createFighter(EMBER, EMBER_HOME_X, 1);
  const tide = createFighter(TIDE, TIDE_HOME_X, -1);

  const state = {
    fighters: [ember, tide],
    phase: PHASE_INTRO,
    phaseTime: 0,
    round: 1,
    timer: ROUND_SECONDS,
    roundWinner: null, // the fighter who took the round, or null for a draw
    roundFinish: null, // 'ko' | 'time' | 'draw'
    matchWinner: null,
    time: 0, // seconds since the world was created; drives idle animation
  };

  function placeForRound() {
    resetFighter(ember, EMBER_HOME_X, 1);
    ember.y = FLOOR_Y;
    resetFighter(tide, TIDE_HOME_X, -1);
    tide.y = FLOOR_Y;
    state.timer = ROUND_SECONDS;
    state.roundWinner = null;
    state.roundFinish = null;
  }

  function startMatch() {
    ember.roundsWon = 0;
    tide.roundsWon = 0;
    state.round = 1;
    state.matchWinner = null;
    placeForRound();
    state.phase = PHASE_INTRO;
    state.phaseTime = 0;
  }

  function endRound(winner, finish) {
    state.roundWinner = winner;
    state.roundFinish = finish;
    if (winner) winner.roundsWon += 1;
    state.phase = PHASE_ROUND_END;
    state.phaseTime = 0;
    if (finish === 'ko' && audio) audio.ko();
  }

  /** Gravity, knockback slide and the stage walls, for one fighter. */
  function applyPhysics(fighter, dt) {
    if (fighter.y < FLOOR_Y || fighter.vy < 0) {
      fighter.y += fighter.vy * dt;
      fighter.vy += GRAVITY * dt;
      if (fighter.y >= FLOOR_Y) {
        if (fighter.vy > 620 && effects) effects.landPuff(fighter.x, FLOOR_Y);
        fighter.y = FLOOR_Y;
        fighter.vy = 0;
      }
    }
    if (fighter.vx !== 0) {
      fighter.x += fighter.vx * dt;
      const decay = PUSH_FRICTION * dt;
      fighter.vx = Math.abs(fighter.vx) <= decay ? 0 : fighter.vx - Math.sign(fighter.vx) * decay;
    }
    fighter.x = Math.min(STAGE_MAX_X, Math.max(STAGE_MIN_X, fighter.x));
    if (fighter.flash > 0) fighter.flash = Math.max(0, fighter.flash - dt);
  }

  /** One fighter's turn to act on its input, during the fight phase. */
  function act(fighter, opponent, input, dt) {
    fighter.stateTime += dt;
    fighter.blocking = false;
    const grounded = fighter.y >= FLOOR_Y;

    if (fighter.state === 'hitstun' || fighter.state === 'blockstun') {
      if (fighter.stateTime >= (fighter.stunFor ?? 0)) {
        fighter.state = 'free';
        fighter.stateTime = 0;
      }
      return;
    }
    if (fighter.state === 'attack') {
      if (fighter.stateTime >= moveDuration(fighter.attack.move)) {
        fighter.state = 'free';
        fighter.stateTime = 0;
        fighter.attack = null;
      }
      return;
    }
    if (fighter.state !== 'free') return;

    // Always face the opponent while free; walking backwards is allowed.
    if (opponent.x !== fighter.x) fighter.facing = opponent.x > fighter.x ? 1 : -1;

    if (input.block && grounded) {
      fighter.blocking = true;
      fighter.moving = false;
      return;
    }
    fighter.moving = input.move !== 0;
    if (fighter.moving) fighter.x += input.move * fighter.def.walkSpeed * dt;
    if (input.jump && grounded) {
      fighter.vy = -fighter.def.jumpVelocity;
      fighter.y = FLOOR_Y - 1;
    }
    if (grounded && (input.light || input.heavy)) {
      const key = input.heavy ? 'heavy' : 'light';
      fighter.attack = { key, move: fighter.def.moves[key], hasHit: false };
      fighter.state = 'attack';
      fighter.stateTime = 0;
      fighter.moving = false;
      if (audio) audio.swing(key === 'heavy');
    }
  }

  /** Two bodies may not share the same stretch of pier. */
  function pushApart() {
    const [a, b] = state.fighters;
    if (Math.abs(a.y - b.y) > 90) return;
    const minGap = (a.def.bodyWidth + b.def.bodyWidth) / 2;
    const gap = b.x - a.x;
    if (Math.abs(gap) >= minGap) return;
    const push = (minGap - Math.abs(gap)) / 2 * (gap < 0 ? -1 : 1);
    a.x -= push;
    b.x += push;
    a.x = Math.min(STAGE_MAX_X, Math.max(STAGE_MIN_X, a.x));
    b.x = Math.min(STAGE_MAX_X, Math.max(STAGE_MIN_X, b.x));
  }

  function stepFight(dt, inputs) {
    state.timer = Math.max(0, state.timer - dt);
    act(ember, tide, inputs[0], dt);
    act(tide, ember, inputs[1], dt);
    applyPhysics(ember, dt);
    applyPhysics(tide, dt);
    pushApart();

    for (const [attacker, defender] of [[ember, tide], [tide, ember]]) {
      if (attacker.state !== 'attack' || attacker.attack.hasHit) continue;
      const result = resolveHit(attacker, defender, effects, audio);
      if (result === 'ko') {
        endRound(attacker, 'ko');
        return;
      }
    }
    if (state.timer <= 0 && state.phase === PHASE_FIGHT) {
      if (ember.health === tide.health) endRound(null, 'draw');
      else endRound(ember.health > tide.health ? ember : tide, 'time');
    }
  }

  placeForRound();

  return {
    state,
    startMatch,
    /** Skip the intro (screenshot staging); the round is live at once. */
    skipIntro() {
      state.phase = PHASE_FIGHT;
      state.phaseTime = 0;
    },
    /**
     * Advance one fixed step. inputs are the two players' snapshots
     * ({ move, block, jump, light, heavy }); confirm restarts a finished
     * match. During hitstop nothing advances but the particles.
     */
    update(dt, inputs = [IDLE_INPUT, IDLE_INPUT], confirm = false) {
      state.time += dt;
      if (effects) effects.update(dt);
      if (effects && effects.frozen) return;

      if (state.phase === PHASE_INTRO) {
        state.phaseTime += dt;
        if (state.phaseTime >= INTRO_SECONDS) {
          state.phase = PHASE_FIGHT;
          state.phaseTime = 0;
          if (audio) audio.bell();
        }
        return;
      }
      if (state.phase === PHASE_FIGHT) {
        state.phaseTime += dt;
        stepFight(dt, inputs);
        return;
      }
      if (state.phase === PHASE_ROUND_END) {
        state.phaseTime += dt;
        applyPhysics(ember, dt);
        applyPhysics(tide, dt);
        if (state.phaseTime >= ROUND_END_SECONDS) {
          if (state.roundWinner && state.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
            state.matchWinner = state.roundWinner;
            state.phase = PHASE_MATCH_END;
            state.phaseTime = 0;
          } else {
            state.round += 1;
            placeForRound();
            state.phase = PHASE_INTRO;
            state.phaseTime = 0;
          }
        }
        return;
      }
      if (state.phase === PHASE_MATCH_END) {
        state.phaseTime += dt;
        applyPhysics(ember, dt);
        applyPhysics(tide, dt);
        if (confirm) startMatch();
      }
    },
  };
}
