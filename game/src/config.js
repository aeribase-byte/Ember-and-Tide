// Shared numbers for Ember & Tide: the stage, the clock and the round rules.
// Every balance constant that is not specific to one fighter lives here, so a
// tuning pass touches this file (and fighters.js) and nothing else.

/** The canvas is a fixed 1280x720 stage; CSS stretches it to the window. */
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

/** Y of the pier deck's surface: a grounded fighter's feet rest here. */
export const FLOOR_Y = 596;

/** Fighters' centres may not cross these; the pier has ends. */
export const STAGE_MIN_X = 70;
export const STAGE_MAX_X = VIEW_WIDTH - 70;

/** Gravity in pixels per second squared, and the fixed simulation step. */
export const GRAVITY = 2100;
export const STEP = 1 / 60;

/** Both fighters start every round at full health. */
export const MAX_HEALTH = 100;

/** A round lasts this many seconds; the higher health wins on time out. */
export const ROUND_SECONDS = 60;

/** First fighter to take this many rounds takes the match. */
export const ROUNDS_TO_WIN = 2;

/** How long the round intro holds before FIGHT, and how long a KO is shown. */
export const INTRO_SECONDS = 1.5;
export const ROUND_END_SECONDS = 2.4;

/** Horizontal push velocity decays toward zero at this rate (px/s^2). */
export const PUSH_FRICTION = 2600;

/** Screen shake (pixels) and hitstop are scaled per move in fighters.js;
    these are the ceilings the effects module clamps to. */
export const MAX_SHAKE = 14;
