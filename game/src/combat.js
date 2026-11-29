// Hit resolution: where a strike is, where a body is, and what happens when
// they overlap. An attack can land only during its active window and only
// once per press. A defender who is holding block, on the ground, facing the
// attacker and not mid-attack blocks it: chip damage at most, a short
// blockstun, a cool blue spark — readable as a block, never a hit.
import { FLOOR_Y } from './config.js';

/** The box a fighter's body occupies: centre x, feet y, the def's size. */
export function bodyBox(fighter) {
  const half = fighter.def.bodyWidth / 2;
  return {
    left: fighter.x - half,
    right: fighter.x + half,
    top: fighter.y - fighter.def.bodyHeight,
    bottom: fighter.y,
  };
}

/**
 * The box an in-progress attack threatens right now, or null outside its
 * active window. The strike sits at chest height and reaches from the body's
 * front edge out to the move's reach, in the direction the attacker faces.
 */
export function attackBox(attacker) {
  const attack = attacker.attack;
  if (!attack || attacker.state !== 'attack') return null;
  const t = attacker.stateTime;
  if (t < attack.move.startup || t >= attack.move.startup + attack.move.active) return null;
  const front = attacker.x + attacker.facing * (attacker.def.bodyWidth / 2);
  const tip = front + attacker.facing * attack.move.reach;
  const midY = attacker.y - attacker.def.bodyHeight * 0.58;
  return {
    left: Math.min(front, tip),
    right: Math.max(front, tip),
    top: midY - 36,
    bottom: midY + 36,
    tipX: tip,
    midY,
  };
}

export function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/** Is this defender genuinely blocking this attacker right now? */
export function isBlocking(defender, attacker) {
  if (!defender.blocking || defender.state !== 'free') return false;
  if (defender.y < FLOOR_Y) return false; // no blocking in the air
  const toward = attacker.x >= defender.x ? 1 : -1;
  return toward === defender.facing;
}

/**
 * Land attacker's current attack on defender. Returns 'hit', 'blocked',
 * 'ko' (the blow ended the round) or null when it does not connect.
 * Side effects are the feel of the game: sparks, hitstop, shake, sound.
 */
export function resolveHit(attacker, defender, effects, audio) {
  const box = attackBox(attacker);
  if (!box || attacker.attack.hasHit) return null;
  const body = bodyBox(defender);
  if (!boxesOverlap(box, body)) return null;
  attacker.attack.hasHit = true;

  const move = attacker.attack.move;
  const contactX = (Math.max(box.left, body.left) + Math.min(box.right, body.right)) / 2;
  const heavy = move.damage >= 9;

  if (isBlocking(defender, attacker)) {
    // Chip damage can never take the last point of health.
    defender.health = Math.max(1, defender.health - move.chip);
    defender.state = 'blockstun';
    defender.stateTime = 0;
    defender.stunFor = move.blockstun;
    defender.vx = attacker.facing * move.knockback * 0.45;
    effects.blockSpark(contactX, box.midY);
    effects.freeze(0.03);
    effects.shake(1.5);
    if (audio) audio.block();
    return 'blocked';
  }

  defender.health = Math.max(0, defender.health - move.damage);
  defender.flash = 0.09;
  defender.vx = attacker.facing * move.knockback;
  effects.hitSpark(contactX, box.midY, heavy);
  effects.freeze(move.hitstop);
  effects.shake(move.shake);
  if (audio) audio.hit(heavy);

  if (defender.health <= 0) {
    defender.state = 'ko';
    defender.stateTime = 0;
    defender.vx = attacker.facing * move.knockback * 1.6;
    return 'ko';
  }
  defender.state = 'hitstun';
  defender.stateTime = 0;
  defender.stunFor = move.hitstun;
  return 'hit';
}
