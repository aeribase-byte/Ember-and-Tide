# Ember-and-Tide

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/aeribase-byte/Ember-and-Tide/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/aeribase-byte/Ember-and-Tide/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember & Tide: Sunset Duel** — an original two-player fighting game for one keyboard, drawn and sounded entirely in code. On a pier at sunset, **Ember**, keeper of the last light, fights with a spear: long reach, heavy damage, slow recovery. **Tide**, dancer of the twin fans, fights up close: short reach, light damage, and hands that are back in guard almost at once. Read the matchup, mind your spacing, and take the round.

Each fighter has 100 health and light and heavy attacks with their own reach, damage, stun and recovery. Blocking is real: hold block facing your opponent to turn a blow aside for at most a little chip damage (chip can never take your last point). Landed hits freeze the game for a few frames, burst into sparks and shake the stage; blocked hits spark blue against the guard arc. Rounds last 60 seconds — a knockout or the higher health on time out decides them — and the first fighter to take 2 rounds wins the match.

**How to play**

- Player 1 (Ember): **A/D** move, **W** jump, **S** block, **F** light attack (Spear Jab), **G** heavy attack (Sunset Thrust)
- Player 2 (Tide): **←/→** move, **↑** jump, **↓** block, **K** light attack (Fan Flick), **L** heavy attack (Twin Gale)
- After a match, press **Enter** or click to fight again.

The game is plain static files under `game/` — no build step, no network, no audio files: every sound (swing, hit, block, the KO fall, the round bell) is synthesised with WebAudio at the moment it is needed.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Any static file server pointed at `game/` works just as well. To hand the entry in the way the grader does: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`, which copies `game/` and `screenshots/` to the output directory and writes its `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=vb0fxeck&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
