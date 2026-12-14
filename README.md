# tideledger-cove-makefun

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/marijuana8041-lab/tideledger-cove-makefun/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/marijuana8041-lab/tideledger-cove-makefun/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Tideledger Cove** — an original fishing game that plays offline in a desktop
browser from its own files. Three spots (Reed Shallows, Stone Arch, Moonpool
Deep), a day whose light changes with every cast, twelve invented species, and
a paper ledger that keeps the whole day: catch log, creel, tackle shop and
species journal. Reach 500 coins in hand to become Cove Master.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no dependencies: `game/index.html`, its
stylesheet and the ES modules under `game/src/` are the whole game.
`?shot=fight|bite|catch|shop&seed=1` stages the four screenshot scenes.

## How to play

- **1 / 2 / 3** — pick the spot. Shallows are safe, the Arch is honest
  mid-water, the Moonpool is deep, rare and strong.
- **Hold Space / mouse / the big button, release** — charge and cast. A longer
  cast reaches deeper water and better fish; the meter names the water you
  will land in.
- **Read the nibble** — small dips are a fish tasting the bait; striking then
  scares it off. When the bobber plunges and BITE flashes, tap fast: the
  first instant is a PERFECT hook and tires the fish.
- **Hold to reel, release to ease** — keep line tension in the green. When the
  fish gathers and surges, let go or the line strains and snaps; stay slack
  too long and it shakes free.
- **Sell and upgrade** — catches land in the creel; sell them in the tackle
  shop for a longer rod, a stronger line, a luckier lure or glow bait. Gear
  changes the cast itself, not just a number.
- **L / B / J** — catch log, shop, journal. **M** sound, **H** help.
  Touch works: the big button is cast, hook and reel in one.

The light moves dawn → noon → dusk → night with every cast and each species
keeps its own hours; weather (calm, breeze, warm rain, low mist) changes bite
speed and rare-fish odds each day. Twelve casts make a day, and the day-end
ledger page totals what the day was worth. Best day and journal persist in
`localStorage`.

## The game

- `game/src/fish.js` — species, spots, light phases, weather, tackle, and the
  weighted catch table that makes spot + depth + hour matter
- `game/src/render.js` — canvas painting: one cove in four lights, spot
  dressing, patterned fish, the angler, meters
- `game/src/audio.js` — plip, bite ding, reel clicks, catch arpeggio, all
  synthesised in WebAudio; no audio files
- `game/src/main.js` — the loop: cast, nibble, hook window, tension fight,
  creel and ledger panels, shop, journal, day cycle
- `game/style.css` — the paper-and-ink ledger chrome around the water
- `main.ts` + `vendor/makefun-game.ts` — hands `game/` and `screenshots/` to
  the grader with the dossier, as the kit prescribes

## Screenshots

1. `1-fight.jpg` — night at the Moonpool: a Lanternfish on the line, tension
   in the green, the catch log beside the water
2. `2-bite.jpg` — dawn in the shallows: the bobber plunges, hook window open
3. `3-catch.jpg` — dusk at the Stone Arch: an Arch Pike leaps, PERFECT hook
4. `4-shop.jpg` — noon: the tackle shop, creel ready to sell

MIT licensed. Built for the make.fun "Make the best fishing game" bounty.
