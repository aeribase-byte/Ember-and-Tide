// Juice, and nothing else: hitstop (the game freezes for a few frames when a
// blow lands), screen shake, and the spark particles for hits and blocks.
// The world asks this module whether time is frozen; particles keep moving
// through the freeze, which is what makes a hit feel heavy instead of laggy.
import { MAX_SHAKE } from './config.js';

const SPARK_COLOURS = ['#ffffff', '#ffd23f', '#f0764f'];
const BLOCK_COLOURS = ['#e0fbff', '#a5f3fc', '#63b3ed'];

export function createEffects() {
  const particles = [];
  let hitstopLeft = 0;
  let shakeLeft = 0;
  let shakeDuration = 1;
  let shakeMagnitude = 0;

  function burst(x, y, colours, count, speed, life, size) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.35 + Math.random() * 0.85);
      particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 40,
        life: life * (0.6 + Math.random() * 0.7),
        maxLife: life,
        size: size * (0.6 + Math.random() * 0.8),
        colour: colours[i % colours.length],
      });
    }
  }

  return {
    particles,

    /** Freeze the fighters for `seconds` (the longest freeze wins). */
    freeze(seconds) {
      hitstopLeft = Math.max(hitstopLeft, seconds);
    },
    get frozen() {
      return hitstopLeft > 0;
    },

    /** Shake the whole stage; magnitude in pixels, clamped to the ceiling. */
    shake(magnitude) {
      shakeMagnitude = Math.min(MAX_SHAKE, Math.max(shakeMagnitude, magnitude));
      shakeDuration = 0.22;
      shakeLeft = shakeDuration;
    },
    /** Current stage offset; random each frame while a shake runs down. */
    offset() {
      if (shakeLeft <= 0) return { x: 0, y: 0 };
      const strength = shakeMagnitude * (shakeLeft / shakeDuration);
      return {
        x: (Math.random() * 2 - 1) * strength,
        y: (Math.random() * 2 - 1) * strength * 0.6,
      };
    },

    /** A landed blow: a hot star of shards at the contact point. */
    hitSpark(x, y, big) {
      burst(x, y, SPARK_COLOURS, big ? 30 : 18, big ? 540 : 400, 0.36, big ? 5 : 3.5);
    },
    /** A blocked blow: a cool fan of shards, visibly different from a hit. */
    blockSpark(x, y) {
      burst(x, y, BLOCK_COLOURS, 16, 340, 0.28, 3.5);
    },
    /** A small ring where a fighter lands from a jump. */
    landPuff(x, y) {
      burst(x, y - 2, ['#d9c8b8', '#b8a58e'], 6, 110, 0.3, 3);
    },

    /** Advance particles and timers by real time (even during hitstop). */
    update(dt) {
      if (hitstopLeft > 0) hitstopLeft -= dt;
      if (shakeLeft > 0) {
        shakeLeft -= dt;
        if (shakeLeft <= 0) shakeMagnitude = 0;
      }
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += 620 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    },

    /** Draw every live particle as a short streak along its velocity. */
    draw(ctx) {
      for (const p of particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.colour;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  };
}
