// One keyboard, two players. This module only listens: it tracks which keys
// are held and which were newly pressed since the last simulation step, and
// turns a player's key map into a plain input snapshot the world consumes.
// Player one: A/D move, W jump, S block, F light, G heavy.
// Player two: arrow keys move/jump, Down blocks, K light, L heavy.
// Enter or a mouse click is the shared "confirm" (start / restart).

export const P1_KEYS = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG' };
export const P2_KEYS = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'KeyK', heavy: 'KeyL' };

const CONFIRM_KEYS = ['Enter', 'NumpadEnter', 'Space'];

export function createInput(target) {
  const held = new Set();
  const pressed = new Set(); // edge-triggered: filled on keydown, drained by snapshot()
  let clicked = false;

  function onKeyDown(event) {
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onClick() {
    clicked = true;
  }
  function onBlur() {
    held.clear();
  }

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('mousedown', onClick);
  target.addEventListener('blur', onBlur);

  /** Drain one edge press of `code`: true once per physical press. */
  function takePress(code) {
    if (!pressed.has(code)) return false;
    pressed.delete(code);
    return true;
  }

  return {
    /** The world's view of one player this step. Jump and attacks are edges. */
    snapshot(keys) {
      return {
        move: (held.has(keys.right) ? 1 : 0) - (held.has(keys.left) ? 1 : 0),
        block: held.has(keys.block),
        jump: takePress(keys.jump),
        light: takePress(keys.light),
        heavy: takePress(keys.heavy),
      };
    },
    /** Enter, Space or a click since the last check; used to (re)start. */
    confirm() {
      const key = CONFIRM_KEYS.some((code) => pressed.has(code));
      for (const code of CONFIRM_KEYS) pressed.delete(code);
      const was = clicked || key;
      clicked = false;
      return was;
    },
    dispose() {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      target.removeEventListener('mousedown', onClick);
      target.removeEventListener('blur', onBlur);
    },
  };
}
