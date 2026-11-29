// The two fighters and everything that makes them different: silhouette size,
// walk and jump speed, colours, and the full move tables. Ember fights with a
// spear: long reach, heavy damage, slow recovery. Tide fights with twin fans:
// short reach, light damage, back in guard almost at once. A move's numbers
// are seconds and pixels: startup (wind-up, cannot hit yet), active (can hit),
// recovery (defenceless afterwards), reach (past the body's front edge),
// damage, the stun it causes, the knockback it shoves with, the hitstop it
// freezes the game for, and the chip damage it still deals through a block.
import { MAX_HEALTH } from './config.js';

export const EMBER = {
  id: 'ember',
  name: 'EMBER',
  epithet: 'Keeper of the Last Light',
  walkSpeed: 245,
  jumpVelocity: 900,
  bodyWidth: 54,
  bodyHeight: 150,
  colours: {
    main: '#c62f3b',
    dark: '#7c1d26',
    light: '#f0764f',
    accent: '#ffd23f',
    skin: '#eab086',
    hair: '#2b1410',
  },
  moves: {
    light: {
      name: 'Spear Jab', startup: 0.13, active: 0.07, recovery: 0.22,
      reach: 128, damage: 6, hitstun: 0.17, blockstun: 0.10,
      knockback: 175, hitstop: 0.05, chip: 0, shake: 3,
    },
    heavy: {
      name: 'Sunset Thrust', startup: 0.26, active: 0.09, recovery: 0.42,
      reach: 174, damage: 12, hitstun: 0.28, blockstun: 0.16,
      knockback: 330, hitstop: 0.09, chip: 2, shake: 7,
    },
  },
};

export const TIDE = {
  id: 'tide',
  name: 'TIDE',
  epithet: 'Dancer of the Twin Fans',
  walkSpeed: 295,
  jumpVelocity: 940,
  bodyWidth: 50,
  bodyHeight: 140,
  colours: {
    main: '#2470c9',
    dark: '#174a80',
    light: '#63b3ed',
    accent: '#a5f3fc',
    skin: '#f2c49b',
    hair: '#101d2b',
  },
  moves: {
    light: {
      name: 'Fan Flick', startup: 0.08, active: 0.06, recovery: 0.15,
      reach: 76, damage: 4, hitstun: 0.13, blockstun: 0.08,
      knockback: 120, hitstop: 0.035, chip: 0, shake: 2,
    },
    heavy: {
      name: 'Twin Gale', startup: 0.18, active: 0.08, recovery: 0.30,
      reach: 96, damage: 9, hitstun: 0.22, blockstun: 0.13,
      knockback: 245, hitstop: 0.06, chip: 1, shake: 5,
    },
  },
};

/** Total seconds a move takes from press to free again. */
export function moveDuration(move) {
  return move.startup + move.active + move.recovery;
}

/**
 * A fighter's live state. x is the body's centre, y is the feet (the floor
 * when grounded), facing is 1 (right) or -1 (left). state is one of 'free'
 * (can act), 'attack', 'hitstun', 'blockstun' or 'ko'; stateTime counts the
 * seconds spent in it. While attacking, attack holds { key, move, hasHit }.
 */
export function createFighter(definition, x, facing) {
  return {
    def: definition,
    x,
    y: 0, // set to the floor by the world on reset
    vx: 0, // knockback shove, decayed by the world
    vy: 0,
    facing,
    health: MAX_HEALTH,
    roundsWon: 0,
    state: 'free',
    stateTime: 0,
    attack: null,
    blocking: false,
    moving: false,
    flash: 0, // seconds of white hit-flash left to draw
  };
}

/** Reset one fighter for a new round, keeping the match's rounds won. */
export function resetFighter(fighter, x, facing) {
  fighter.x = x;
  fighter.y = 0;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.health = MAX_HEALTH;
  fighter.state = 'free';
  fighter.stateTime = 0;
  fighter.attack = null;
  fighter.blocking = false;
  fighter.moving = false;
  fighter.flash = 0;
}
