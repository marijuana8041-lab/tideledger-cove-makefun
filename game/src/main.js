// Tideledger Cove — game state and the fishing loop.
// Cast (charge + spot + light decide the water) -> read the nibble -> hook on
// the plunge -> fight the tension -> creel, ledger, shop, next cast.

import { PHASES, WEATHER, SPOTS, RARITIES, SPECIES, GEAR, BAIT, GOAL_COINS, CASTS_PER_DAY, pickSpecies, rollWeight, fishValue } from './fish.js';
import { drawScene, W, H, WATER_Y } from './render.js';
import { sfx, setSoundEnabled, soundEnabled } from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed') || 0) || (Date.now() % 2147483647);
function rng() {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const $ = (id) => document.getElementById(id);

const canvas = $('pond');
const ctx = canvas.getContext('2d');

// ---------------- persistent profile ----------------
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem('tideledger.' + key); return v === null ? fallback : JSON.parse(v); }
    catch { return fallback; }
  },
  set(key, value) { try { localStorage.setItem('tideledger.' + key, JSON.stringify(value)); } catch { /* private mode */ } },
};

const game = {
  state: 'idle', // idle | charging | flying | waiting | bite | fight | leap | card | over
  day: 1,
  castsLeft: CASTS_PER_DAY,
  phaseIdx: 0,
  weather: WEATHER[0],
  spotIdx: 0,
  coins: 30,
  gear: { rod: 0, line: 0, lure: 0 },
  baitCasts: 0,
  creel: [],          // unsold catches {speciesId, kg, value}
  log: [],            // today's entries {..., sold, phase, spot}
  dayCaught: 0,
  dayEarned: 0,
  bestDay: store.get('bestDay', 0),
  journal: store.get('journal', {}), // speciesId -> {count, bestKg}
  master: store.get('master', false),
  power: 0,
  powerDir: 1,
  aimX: 0.62,
  holding: false,
  bobber: null,       // {x, y, dip, fromX, fromY, toX, t}
  castDepth: 0,
  castMeters: 0,
  species: null,
  kg: 0,
  waitT: 0,
  biteAt: 0,
  nibbleAt: [],
  biteT: 0,
  fight: null,
  leap: null,
  particles: [],
  bannerT: 0,
  shadows: [],
  time: 0,
  lastReelClick: 0,
};

function phase() { return PHASES[game.phaseIdx % PHASES.length]; }
function spot() { return SPOTS[game.spotIdx]; }
function creelValue() { return game.creel.reduce((s, c) => s + c.value, 0); }
function luckNow() {
  let luck = GEAR.lure.tiers[game.gear.lure].luck * game.weather.rare;
  if (game.baitCasts > 0) luck *= BAIT.luck;
  return luck;
}

// Ambient shadows drifting through the cove, whatever you are doing.
for (let i = 0; i < 5; i++) {
  game.shadows.push({
    x: 300 + rng() * 560, y: 320 + rng() * 210, len: 44 + rng() * 54,
    species: SPECIES[Math.floor(rng() * 8)], dir: rng() > 0.5 ? 1 : -1,
    speed: 9 + rng() * 16, alpha: 0.28 + rng() * 0.2,
  });
}

function splash(x, y, n = 16, spread = 130) {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x, y, vx: (rng() - 0.5) * spread, vy: -(40 + rng() * 150),
      r: 1.6 + rng() * 3.2, life: 0.55 + rng() * 0.4, age: 0,
    });
  }
}

function banner(text, bad = false, seconds = 1.6) {
  const el = $('banner');
  el.textContent = text;
  el.className = bad ? 'bad' : '';
  game.bannerT = seconds;
}

// ---------------- HUD and panels ----------------
function refreshHud() {
  $('dayline').textContent =
    `Day ${game.day} · ${phase().label} · ${game.weather.label} · ${game.castsLeft} casts left` +
    (game.baitCasts > 0 ? ` · Glow bait x${game.baitCasts}` : '');
  $('stat-coins').textContent = game.coins;
  $('stat-caught').textContent = game.dayCaught;
  $('stat-creel').textContent = creelValue();
  $('stat-best').textContent = Math.max(game.bestDay, game.dayEarned);
  $('stat-goal').textContent = game.master ? 'Cove Master!' : `${game.coins + creelValue()} / ${GOAL_COINS}`;
  document.querySelectorAll('.spot').forEach((btn, i) => {
    btn.classList.toggle('active', i === game.spotIdx);
    btn.disabled = game.state !== 'idle';
  });
  const labels = {
    idle: 'Hold to charge cast',
    charging: 'Release to cast!',
    flying: 'Away it goes…',
    waiting: 'Wait for the plunge…',
    bite: 'HOOK IT! (tap)',
    fight: 'Hold to reel · release on the surge',
    leap: 'It\'s coming up!',
    card: 'Into the creel',
    over: 'Day complete',
  };
  $('btn-action').textContent = labels[game.state] || labels.idle;
  $('btn-action').disabled = ['flying', 'leap', 'over'].includes(game.state);
  const hints = {
    idle: 'Hold <kbd>Space</kbd> or the button, release to cast. Longer cast = deeper water. Keys 1–3 pick the spot.',
    charging: 'The pale band is sweet water for this spot. Release inside it — or gamble on the deep.',
    waiting: 'Small dips are tastes. Do not strike yet — wait for the bobber to plunge.',
    bite: 'Now! The first instant is PERFECT and tires the fish.',
    fight: 'Keep tension in the green. When it surges, let go. Slack too long and it shakes free.',
  };
  if (hints[game.state]) $('hint').innerHTML = hints[game.state];
  $('ledger-foot').innerHTML =
    `Rod <strong>${GEAR.rod.tiers[game.gear.rod].name}</strong> · ` +
    `Line <strong>${GEAR.line.tiers[game.gear.line].name}</strong> · ` +
    `Lure <strong>${GEAR.lure.tiers[game.gear.lure].name}</strong><br>` +
    `Today earned <strong>${game.dayEarned} coins</strong> · Journal ` +
    `<strong>${Object.keys(game.journal).length} / ${SPECIES.length} species</strong>`;
}

function speciesById(id) { return SPECIES.find((s) => s.id === id); }

function renderLog() {
  const el = $('tab-log');
  if (!game.log.length) {
    el.innerHTML = `<h3>Today's catch log</h3><p class="empty">The page is blank and the water is patient. Your first catch will be inked here — species, weight, where and when, and what the day was worth.</p>`;
    return;
  }
  const rows = [...game.log].reverse().map((c) => {
    const s = speciesById(c.speciesId);
    return `<div class="log-row${c.sold ? ' sold' : ''}">
      <span class="dot" style="background:${s.body}"></span>
      <span><span class="name">${s.name}</span><br>
      <span class="meta">${c.kg.toFixed(2)} kg · ${c.phase} · ${c.spot}${c.perfect ? ' · PERFECT hook' : ''}</span></span>
      <span class="val">${c.value} coins</span></div>`;
  }).join('');
  el.innerHTML = `<h3>Today's catch log</h3>${rows}
    <p class="empty">Creel holds ${game.creel.length} fish worth ${creelValue()} coins — sell them in the tackle shop.</p>`;
}

function renderShop() {
  const el = $('tab-shop');
  const total = creelValue();
  let html = `<h3>Tackle shop</h3>
    <button class="sell-all" id="btn-sell" ${total ? '' : 'disabled'}>
      Sell the creel — ${total} coins</button>`;
  for (const key of ['rod', 'line', 'lure']) {
    const gear = GEAR[key];
    const tier = game.gear[key];
    const next = gear.tiers[tier + 1];
    const pips = gear.tiers.map((_, i) => (i <= tier ? '●' : '○')).join('');
    html += `<div class="shop-item"><div class="info">
      <strong>${gear.label}: ${gear.tiers[tier].name}</strong>
      <span>${gear.tiers[tier].blurb}${next ? ` → ${next.name}: ${next.blurb}` : ' · finest in the cove'}</span>
      <div class="pips">${pips}</div></div>
      ${next ? `<button data-buy="${key}" ${game.coins >= next.price ? '' : 'disabled'}>${next.price} coins</button>`
             : '<button disabled>Max</button>'}
    </div>`;
  }
  html += `<div class="shop-item"><div class="info">
    <strong>${BAIT.name}</strong>
    <span>Rare-fish odds x${BAIT.luck} for ${BAIT.casts} casts${game.baitCasts ? ` · active: ${game.baitCasts} left` : ''}</span></div>
    <button data-buy="bait" ${game.coins >= BAIT.price ? '' : 'disabled'}>${BAIT.price} coins</button></div>
    <p class="empty">Gear changes the cast itself: a longer rod reaches deeper water, a stronger line forgives a surge, a luckier lure calls rarer fish.</p>`;
  el.innerHTML = html;
  const sell = $('btn-sell');
  if (sell) sell.addEventListener('click', sellCreel);
  el.querySelectorAll('[data-buy]').forEach((btn) =>
    btn.addEventListener('click', () => buy(btn.dataset.buy)));
}

function renderJournal() {
  const el = $('tab-journal');
  const rows = SPECIES.map((s) => {
    const j = game.journal[s.id];
    if (!j) {
      return `<div class="journal-row unknown"><span class="dot" style="background:#cbbd97"></span>
        <span>??? — ${RARITIES[s.rarity].label.toLowerCase()}, ${s.spots.map((id) => SPOTS.find((sp) => sp.id === id).label).join(' / ')}</span>
        <span class="meta">not yet</span></div>`;
    }
    return `<div class="journal-row"><span class="dot" style="background:${s.body}"></span>
      <span><strong>${s.name}</strong> <span style="color:${RARITIES[s.rarity].color}">· ${RARITIES[s.rarity].label}</span></span>
      <span class="meta">x${j.count} · best ${j.bestKg.toFixed(2)} kg</span></div>`;
  }).join('');
  el.innerHTML = `<h3>Species journal</h3>${rows}
    <p class="empty">Light matters: some fish only feed at dawn, some only after dark.</p>`;
}

function refreshPanels() { renderLog(); renderShop(); renderJournal(); refreshHud(); }

function showTab(name) {
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
  for (const n of ['log', 'shop', 'journal']) $('tab-' + n).classList.toggle('hidden', n !== name);
}

// ---------------- economy ----------------
function sellCreel() {
  const total = creelValue();
  if (!total) return;
  game.coins += total;
  game.dayEarned += total;
  game.creel = [];
  for (const c of game.log) c.sold = true;
  sfx.coin();
  banner(`Sold for ${total} coins`);
  checkMaster();
  refreshPanels();
}

function buy(key) {
  if (key === 'bait') {
    if (game.coins < BAIT.price) { sfx.denied(); return; }
    game.coins -= BAIT.price;
    game.baitCasts += BAIT.casts;
  } else {
    const next = GEAR[key].tiers[game.gear[key] + 1];
    if (!next || game.coins < next.price) { sfx.denied(); return; }
    game.coins -= next.price;
    game.gear[key] += 1;
  }
  sfx.buy();
  refreshPanels();
}

function checkMaster() {
  if (!game.master && game.coins >= GOAL_COINS) {
    game.master = true;
    store.set('master', true);
    banner('COVE MASTER — 500 coins in hand!', false, 3.2);
    sfx.caught(4);
  }
}

// ---------------- the fishing loop ----------------
function startCharge() {
  if (game.state !== 'idle') return;
  game.state = 'charging';
  game.power = 0;
  game.powerDir = 1;
  refreshHud();
}

function releaseCast() {
  if (game.state !== 'charging') return;
  const rod = GEAR.rod.tiers[game.gear.rod];
  const reach = clamp(game.power * rod.cast, 0.04, 1.25);
  const toX = clamp(330 + reach * 470, 345, 884);
  game.castDepth = clamp((toX - 330) / 540 + spot().depthBias, 0.02, 1);
  game.castMeters = Math.round(6 + reach * 26);
  game.species = pickSpecies(rng, game.castDepth, phase().id, spot().id, luckNow());
  game.kg = rollWeight(rng, game.species);
  if (game.baitCasts > 0) game.baitCasts -= 1;
  game.castsLeft -= 1;
  game.bobber = { x: 305, y: 128, dip: 0, fromX: 305, fromY: 128, toX, t: 0 };
  game.state = 'flying';
  sfx.cast();
  refreshHud();
}

function landBobber() {
  const b = game.bobber;
  b.x = b.toX;
  b.y = WATER_Y + 4;
  splash(b.x, WATER_Y + 6, 12, 90);
  sfx.plip();
  game.state = 'waiting';
  game.waitT = 0;
  const depthSlow = 1 + game.castDepth * 0.9;
  game.biteAt = (2.2 + rng() * 4.6) * depthSlow * game.weather.bite;
  game.nibbleAt = [];
  const nibbles = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < nibbles; i++) game.nibbleAt.push(game.biteAt * (0.3 + 0.55 * rng()));
  game.nibbleAt.sort((a, b2) => a - b2);
  // The interested fish: a shadow that circles in under the bobber.
  game.shadow = {
    x: b.x + 190, y: WATER_Y + 92 + game.castDepth * 130,
    len: 46 + game.kg * 13, species: game.species, dir: -1, alpha: 0.55,
  };
  refreshHud();
}

function pressAction() {
  if (game.state === 'idle') startCharge();
  else if (game.state === 'waiting') {
    // Striking at a taste: the fish bolts and the cast is spent.
    banner('Too soon — it was only tasting', true);
    sfx.escape();
    splash(game.bobber.x, WATER_Y + 6, 18, 150);
    endCast();
  } else if (game.state === 'bite') hookFish();
}

function releaseAction() {
  if (game.state === 'charging') releaseCast();
}

function hookFish() {
  const perfect = game.biteT < 0.34;
  game.perfect = perfect;
  const strength = game.species.strength * (0.7 + game.kg / Math.max(1, game.species.weight[1]) * 0.7);
  game.fight = {
    distance: game.castMeters,
    startDistance: game.castMeters,
    tension: 42,
    strain: 0,
    slackT: 0,
    strength: strength * (perfect ? 0.82 : 1),
    surgePhase: 'calm', // calm | warn | surge
    surgeT: 1.4 + rng() * 1.6,
    fishX: game.bobber.x,
    fishY: WATER_Y + 90 + game.castDepth * 140,
  };
  game.state = 'fight';
  banner(perfect ? 'PERFECT HOOK!' : 'Hooked!', false, 1.1);
  sfx.hook();
  splash(game.bobber.x, WATER_Y + 6, 22, 190);
  refreshHud();
}

function endCast() {
  game.bobber = null;
  game.shadow = null;
  game.fight = null;
  game.phaseIdx += 1; // the light moves with every cast
  if (game.castsLeft <= 0) {
    game.state = 'over';
    setTimeout(showDayEnd, SHOT ? 60000 : 900);
  } else {
    game.state = 'idle';
  }
  refreshPanels();
}

function loseFish(reason) {
  banner(reason, true, 2);
  if (reason.includes('snapped')) sfx.snap(); else sfx.escape();
  if (game.fight) splash(game.fight.fishX, WATER_Y + 8, 24, 200);
  endCast();
}

function landFish() {
  const s = game.species;
  game.leap = { t: 0, x: game.fight.fishX, species: s, len: 64 + game.kg * 15 };
  game.state = 'leap';
  sfx.splash();
  refreshHud();
}

function showCatchCard() {
  const s = game.species;
  const value = fishValue(s, game.kg);
  const entry = {
    speciesId: s.id, kg: game.kg, value, sold: false,
    phase: phase().label, spot: spot().label, perfect: !!game.perfect,
  };
  game.creel.push(entry);
  game.log.push(entry);
  game.dayCaught += 1;
  const j = game.journal[s.id] || { count: 0, bestKg: 0 };
  const isNew = j.count === 0;
  const isBest = game.kg > j.bestKg;
  j.count += 1;
  j.bestKg = Math.max(j.bestKg, game.kg);
  game.journal[s.id] = j;
  store.set('journal', game.journal);
  game.state = 'card';
  const card = $('catch-card');
  card.innerHTML = `
    <div class="rarity" style="color:${RARITIES[s.rarity].color}">${RARITIES[s.rarity].label}${isNew ? ' · new to the journal!' : ''}${isBest && !isNew ? ' · personal best!' : ''}</div>
    <h2>${s.name}</h2>
    <div class="weight">${game.kg.toFixed(2)} kg · ${spot().label} · ${phase().label}${game.perfect ? ' · PERFECT hook' : ''}</div>
    <p class="flavor">“${s.flavor}”</p>
    <div class="worth">Worth <strong>${value} coins</strong> in the creel</div>
    <button id="btn-card-ok" type="button">Keep fishing</button>`;
  card.classList.remove('hidden');
  $('btn-card-ok').addEventListener('click', dismissCard);
  sfx.caught(s.rarity);
  refreshPanels();
}

function dismissCard() {
  if (game.state !== 'card') return;
  $('catch-card').classList.add('hidden');
  endCast();
}

function showDayEnd() {
  if (game.dayEarned > game.bestDay) {
    game.bestDay = game.dayEarned;
    store.set('bestDay', game.bestDay);
  }
  const best = [...game.log].sort((a, b) => b.value - a.value)[0];
  $('dayend-body').innerHTML = `<table>
    <tr><td>Fish caught</td><td>${game.dayCaught}</td></tr>
    <tr><td>Coins earned today</td><td>${game.dayEarned}</td></tr>
    <tr><td>Still in the creel</td><td>${creelValue()} coins</td></tr>
    <tr><td>Best catch</td><td>${best ? `${speciesById(best.speciesId).name} · ${best.kg.toFixed(2)} kg · ${best.value} coins` : '—'}</td></tr>
    <tr><td>Coins in hand</td><td>${game.coins} / ${GOAL_COINS}${game.master ? ' · Cove Master!' : ''}</td></tr>
    <tr><td>Journal</td><td>${Object.keys(game.journal).length} / ${SPECIES.length} species</td></tr>
  </table>
  <p class="empty">Sell the creel and upgrade tackle before tomorrow's first cast — the shop stays open.</p>`;
  $('dayend').classList.remove('hidden');
  sfx.dayEnd();
}

function nextDay() {
  $('dayend').classList.add('hidden');
  game.day += 1;
  game.castsLeft = CASTS_PER_DAY;
  game.phaseIdx = 0;
  game.weather = WEATHER[Math.floor(rng() * WEATHER.length)];
  game.log = game.log.filter((c) => !c.sold);
  game.dayCaught = 0;
  game.dayEarned = 0;
  game.state = 'idle';
  banner(`Day ${game.day} — ${game.weather.label.toLowerCase()}`);
  refreshPanels();
}

// ---------------- per-frame update ----------------
function update(dt) {
  game.time += dt;
  if (game.bannerT > 0) {
    game.bannerT -= dt;
    if (game.bannerT <= 0) $('banner').className = 'hidden';
  }
  for (const sh of game.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    if (sh.x > W - 60) sh.dir = -1;
    if (sh.x < 270) sh.dir = 1;
    sh.y += Math.sin(game.time * 0.9 + sh.len) * 6 * dt;
  }
  game.particles = game.particles.filter((p) => {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
    return p.age < p.life;
  });

  if (game.state === 'charging') {
    game.power += game.powerDir * dt * 0.85;
    if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
    if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
  } else if (game.state === 'flying') {
    const b = game.bobber;
    b.t += dt / 0.72;
    const t = Math.min(1, b.t);
    b.x = b.fromX + (b.toX - b.fromX) * t;
    b.y = b.fromY + (WATER_Y + 4 - b.fromY) * t - Math.sin(t * Math.PI) * 118;
    if (b.t >= 1) landBobber();
  } else if (game.state === 'waiting') {
    game.waitT += dt;
    const b = game.bobber;
    b.dip = Math.sin(game.time * 2.4) * 2.2;
    if (game.shadow) {
      const targetX = b.x + Math.sin(game.time * 0.7) * 46;
      game.shadow.x += (targetX - game.shadow.x) * Math.min(1, dt * 0.55);
      game.shadow.dir = targetX >= game.shadow.x ? 1 : -1;
      game.shadow.y = WATER_Y + 84 + game.castDepth * 130 + Math.sin(game.time * 1.3) * 7;
    }
    while (game.nibbleAt.length && game.waitT >= game.nibbleAt[0]) {
      game.nibbleAt.shift();
      b.dip = 9;
      sfx.nibble();
      splash(b.x, WATER_Y + 5, 4, 50);
    }
    if (game.waitT >= game.biteAt) {
      game.state = 'bite';
      game.biteT = 0;
      b.dip = 17;
      banner('BITE!', false, 0.95);
      sfx.bite();
      splash(b.x, WATER_Y + 6, 16, 140);
      refreshHud();
    }
  } else if (game.state === 'bite') {
    game.biteT += dt;
    game.bobber.dip = 17 + Math.sin(game.time * 26) * 3;
    if (game.biteT > 0.95) {
      banner('It spat the hook', true);
      sfx.escape();
      endCast();
    }
  } else if (game.state === 'fight') {
    updateFight(dt);
  } else if (game.state === 'leap') {
    game.leap.t += dt / 0.95;
    if (game.leap.t >= 1) showCatchCard();
  }
}

function updateFight(dt) {
  const f = game.fight;
  f.surgeT -= dt;
  if (f.surgePhase === 'calm' && f.surgeT <= 0) {
    f.surgePhase = 'warn';
    f.surgeT = 0.48;
  } else if (f.surgePhase === 'warn' && f.surgeT <= 0) {
    f.surgePhase = 'surge';
    f.surgeT = 0.85 + rng() * 0.4;
    sfx.surge();
    splash(f.fishX, WATER_Y + 8, 14, 170);
  } else if (f.surgePhase === 'surge' && f.surgeT <= 0) {
    f.surgePhase = 'calm';
    f.surgeT = 1.5 + rng() * 1.7;
  }
  const surging = f.surgePhase === 'surge';
  const lineTier = GEAR.line.tiers[game.gear.line];
  if (game.holding) {
    const reelRate = 3.4 - f.strength * 0.16;
    f.distance -= Math.max(0.7, reelRate) * dt * (surging ? 0.25 : 1);
    f.tension += (26 + f.strength * 4.6 + (surging ? 46 : 0)) * dt;
    if (game.time - game.lastReelClick > 0.09) {
      game.lastReelClick = game.time;
      sfx.reel();
    }
  } else {
    f.tension -= 44 * dt;
    f.distance += (surging ? 1.5 + f.strength * 0.22 : 0.22) * dt;
  }
  f.tension = clamp(f.tension, 0, 118);
  if (f.tension > 86) f.strain += (f.tension - 86) * dt * 1.15 / lineTier.strain;
  else f.strain = Math.max(0, f.strain - 9 * dt);
  if (f.tension < 9 && !game.holding) f.slackT += dt;
  else f.slackT = Math.max(0, f.slackT - dt * 2);
  f.distance = clamp(f.distance, 0, f.startDistance + 7);
  const frac = f.distance / Math.max(1, f.startDistance);
  f.fishX = 300 + frac * (game.bobber.toX - 300) + Math.sin(game.time * 3.1) * 9;
  f.fishY = WATER_Y + 66 + game.castDepth * 150 * frac + Math.sin(game.time * 4.3) * 8;
  if (surging && rng() < dt * 9) splash(f.fishX, WATER_Y + 8, 3, 90);
  if (f.strain >= 100) { loseFish('The line snapped!'); return; }
  if (f.slackT > 2.6) { loseFish('Too slack — it shook free'); return; }
  if (f.distance <= 0.4) landFish();
}

// ---------------- drawing the view ----------------
function currentView() {
  const view = {
    phase: phase(), weather: game.weather, spotId: spot().id, t: game.time,
    lean: 0, rodBend: 0.08, aimX: game.aimX,
    lineTo: null, lineSag: 30, lineHot: false,
    bobber: null, shadows: [...game.shadows], fightFish: null, leapFish: null,
    particles: game.particles.map((p) => ({ x: p.x, y: p.y, r: p.r, alpha: 1 - p.age / p.life })),
    meter: null, depthHint: null,
  };
  if (game.shadow && (game.state === 'waiting' || game.state === 'bite')) {
    view.shadows.push(game.shadow);
  }
  if (game.state === 'idle') {
    view.lineTo = { x: 322, y: WATER_Y - 6 };
    view.lineSag = 8;
    view.bobber = { x: 322, y: WATER_Y - 2, dip: 0 };
    view.depthHint = `${spot().label} — ${spot().blurb}`;
  } else if (game.state === 'charging') {
    view.lean = -0.5 - game.power * 0.7;
    view.rodBend = 0.15 + game.power * 0.55;
    view.lineTo = { x: 322, y: WATER_Y - 6 };
    view.bobber = { x: 322, y: WATER_Y - 2, dip: 0 };
    const rod = GEAR.rod.tiers[game.gear.rod];
    const depth = clamp((clamp(game.power * rod.cast, 0.04, 1.25) * 470) / 540 + spot().depthBias, 0.02, 1);
    view.meter = {
      label: 'CAST POWER', value: game.power,
      zones: [
        { from: 0, to: 0.42, color: '#3d9b8a' },
        { from: 0.42, to: 0.78, color: '#e8c33d' },
        { from: 0.78, to: 1, color: '#e2603f' },
      ],
      marker: depth < 0.33 ? 'shallow water' : depth < 0.66 ? 'mid water' : 'the deep',
      sub: `${spot().label} · ${phase().label} light — release to cast`,
    };
  } else if (game.state === 'flying') {
    view.lean = 0.75;
    view.rodBend = 0.3;
    view.lineTo = { x: game.bobber.x, y: game.bobber.y };
    view.lineSag = 4;
    view.bobber = game.bobber;
  } else if (game.state === 'waiting' || game.state === 'bite') {
    view.lean = 0.18;
    view.rodBend = game.state === 'bite' ? 0.62 : 0.2;
    view.lineTo = { x: game.bobber.x, y: game.bobber.y + game.bobber.dip };
    view.lineSag = 20;
    view.bobber = game.bobber;
    view.depthHint = `${game.castMeters} m out · ${game.castDepth < 0.33 ? 'shallow' : game.castDepth < 0.66 ? 'mid water' : 'deep water'}`;
    if (game.state === 'bite') {
      view.meter = {
        label: 'HOOK WINDOW', value: 1 - game.biteT / 0.95,
        zones: [{ from: 0.64, to: 1, color: '#e8c33d' }, { from: 0, to: 0.64, color: '#3d9b8a' }],
        marker: game.biteT < 0.34 ? 'PERFECT zone' : 'strike!',
        sub: 'Tap Space / click / the button — now!',
      };
    }
  } else if (game.state === 'fight') {
    const f = game.fight;
    view.lean = 0.35 + f.tension / 220;
    view.rodBend = 0.3 + f.tension / 130;
    view.lineTo = { x: f.fishX, y: f.fishY };
    view.lineSag = clamp(46 - f.tension * 0.5, 2, 46);
    view.lineHot = f.tension > 86;
    view.fightFish = {
      x: f.fishX, y: f.fishY, len: 58 + game.kg * 14, species: game.species,
      dir: f.surgePhase === 'surge' ? 1 : -1, surge: f.surgePhase !== 'calm',
    };
    view.meter = {
      label: 'LINE TENSION', value: f.tension / 118,
      zones: [
        { from: 0, to: 0.08, color: '#7d9bb8' },
        { from: 0.08, to: 0.73, color: '#57b06a' },
        { from: 0.73, to: 0.88, color: '#e8c33d' },
        { from: 0.88, to: 1, color: '#e2603f' },
      ],
      marker: `${Math.max(0, f.distance).toFixed(1)} m to the dock`,
      sub: f.surgePhase === 'warn' ? 'It is gathering itself — ease off…'
        : f.surgePhase === 'surge' ? 'SURGE! Let go or the line strains!'
        : f.strain > 4 ? `Line strain ${Math.round(f.strain)}% — ease off to recover`
        : f.slackT > 0.7 ? 'Too slack — reel, or it shakes free!'
        : 'Hold to reel. Keep the needle in the green.',
    };
  } else if (game.state === 'leap') {
    const t = Math.min(1, game.leap.t);
    const x = game.leap.x + (300 - game.leap.x) * t;
    const y = WATER_Y + 30 - Math.sin(t * Math.PI) * 190;
    view.leapFish = { x, y, len: game.leap.len, species: game.leap.species, angle: -0.9 + t * 1.5 };
    view.lineTo = { x, y };
    view.lineSag = 10;
    view.lean = 0.6;
    view.rodBend = 0.45;
  } else if (game.state === 'card') {
    view.lineTo = { x: 262, y: WATER_Y - 6 };
    view.bobber = { x: 262, y: WATER_Y - 2, dip: 0 };
  }
  return view;
}

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  drawScene(ctx, currentView());
  requestAnimationFrame(frame);
}

// ---------------- input ----------------
function modalOpen() {
  return !$('help').classList.contains('hidden') || !$('dayend').classList.contains('hidden');
}
function setHolding(on) {
  if (modalOpen()) return;
  if (on && !game.holding) { game.holding = true; pressAction(); }
  if (!on && game.holding) { game.holding = false; releaseAction(); }
  $('btn-action').classList.toggle('held', game.holding);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) setHolding(true); }
  else if (e.key >= '1' && e.key <= '3' && game.state === 'idle') {
    game.spotIdx = Number(e.key) - 1;
    refreshHud();
  }
  else if (e.key === 'l' || e.key === 'L') showTab('log');
  else if (e.key === 'b' || e.key === 'B') showTab('shop');
  else if (e.key === 'j' || e.key === 'J') showTab('journal');
  else if (e.key === 'm' || e.key === 'M') toggleSound();
  else if (e.key === 'h' || e.key === 'H') $('help').classList.toggle('hidden');
  else if (e.key === 'Escape') { $('help').classList.add('hidden'); }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') { e.preventDefault(); setHolding(false); }
});
for (const el of [$('btn-action'), canvas]) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); setHolding(true); });
  el.addEventListener('pointerup', (e) => { e.preventDefault(); setHolding(false); });
  el.addEventListener('pointercancel', () => setHolding(false));
  el.addEventListener('pointerleave', () => { if (el === canvas) setHolding(false); });
}
canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  game.aimX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
});
document.querySelectorAll('.spot').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (game.state !== 'idle') return;
    game.spotIdx = Number(btn.dataset.spot);
    refreshHud();
  });
});
document.querySelectorAll('.tab').forEach((tab) =>
  tab.addEventListener('click', () => showTab(tab.dataset.tab)));
$('btn-help').addEventListener('click', () => $('help').classList.remove('hidden'));
$('btn-close-help').addEventListener('click', () => $('help').classList.add('hidden'));
$('btn-next-day').addEventListener('click', nextDay);

function toggleSound() {
  setSoundEnabled(!soundEnabled());
  store.set('sound', soundEnabled());
  $('btn-sound').textContent = soundEnabled() ? 'Sound on' : 'Sound off';
}
$('btn-sound').addEventListener('click', toggleSound);
if (store.get('sound', true) === false) setSoundEnabled(false);
$('btn-sound').textContent = soundEnabled() ? 'Sound on' : 'Sound off';

// ---------------- screenshot staging (?shot=...) ----------------
// Real game states, staged deterministically so screenshots show the loop:
// the fight (cover), the bite, the catch card, and the shop.
function stageShot(name) {
  game.coins = 186;
  game.gear = { rod: 1, line: 1, lure: 1 };
  game.dayCaught = 5;
  game.dayEarned = 142;
  game.castsLeft = 7;
  const seedLog = [
    ['perch', 0.62, 'Dawn', 'Reed Shallows', true],
    ['pike', 2.1, 'Dawn', 'Stone Arch', false],
    ['bream', 1.45, 'Noon', 'Stone Arch', false],
    ['koi', 1.8, 'Noon', 'Reed Shallows', true],
    ['catfish', 2.6, 'Dusk', 'Stone Arch', false],
  ];
  game.log = seedLog.map(([id, kg, ph, sp, perfect]) => ({
    speciesId: id, kg, value: fishValue(speciesById(id), kg), sold: id !== 'catfish',
    phase: ph, spot: sp, perfect,
  }));
  game.creel = [game.log[game.log.length - 1]];
  game.journal = { dace: { count: 3, bestKg: 0.31 }, perch: { count: 4, bestKg: 0.78 },
    pike: { count: 2, bestKg: 2.1 }, bream: { count: 2, bestKg: 1.45 },
    koi: { count: 1, bestKg: 1.8 }, catfish: { count: 1, bestKg: 2.6 }, trout: { count: 1, bestKg: 0.9 } };

  if (name === 'fight') {
    game.phaseIdx = 3; game.spotIdx = 2; game.weather = WEATHER[3];
    game.species = speciesById('moonfish'); game.kg = 1.9;
    game.castDepth = 0.92; game.castMeters = 27;
    game.bobber = { x: 760, y: WATER_Y + 4, dip: 10, toX: 760 };
    game.fight = { distance: 13.5, startDistance: 27, tension: 68, strain: 12, slackT: 0,
      strength: 6, surgePhase: 'warn', surgeT: 999, fishX: 618, fishY: WATER_Y + 168 };
    game.state = 'fight';
    banner('Moonpool Lanternfish — hold on!', false, 999);
  } else if (name === 'bite') {
    game.phaseIdx = 0; game.spotIdx = 0; game.weather = WEATHER[0];
    game.species = speciesById('trout'); game.kg = 1.2;
    game.castDepth = 0.42; game.castMeters = 15;
    game.bobber = { x: 586, y: WATER_Y + 4, dip: 17, toX: 586 };
    game.shadow = { x: 548, y: WATER_Y + 118, len: 72, species: game.species, dir: 1, alpha: 0.8 };
    game.state = 'bite'; game.biteT = 0.12;
    banner('BITE!', false, 999);
  } else if (name === 'catch') {
    game.phaseIdx = 2; game.spotIdx = 1; game.weather = WEATHER[1];
    game.species = speciesById('pike'); game.kg = 3.05; game.perfect = true;
    game.castDepth = 0.55; game.castMeters = 19;
    game.bobber = { x: 640, y: WATER_Y + 4, dip: 0, toX: 640 };
    game.leap = { t: 0.42, x: 560, species: game.species, len: 110 };
    game.state = 'leap';
    banner('PERFECT HOOK — Arch Pike!', false, 999);
    setTimeout(() => { if (game.state === 'leap') showCatchCard(); }, 1400);
  } else if (name === 'shop') {
    game.phaseIdx = 1; game.spotIdx = 1; game.weather = WEATHER[0];
    game.state = 'idle';
    showTab('shop');
  }
  refreshPanels();
}

if (SHOT) stageShot(SHOT);
refreshPanels();
requestAnimationFrame(frame);
