'use strict';
/* ECLIPSE HAND - game flow, input, screenshot staging and self-test.
   Screens: title -> ladder -> table -> relic draft -> ... -> win / loss.
   ?shot=title|table|eclipse|collection stages a deterministic frame for screenshots.
   ?selftest=1 runs the rules checks and prints PASS/FAIL lines. */

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const baseSeed = parseInt(params.get('seed') || '20261218', 10);

const state = {
  screen: 'title', rivalIndex: 0, relics: [], match: null,
  phase: 'await-player', foeLedCard: null, foeLedIdx: -1,
  burnMode: false, selected: 0, prompt: '', draft: [], returnTo: 'title',
};

let audioCtx = null;
function blip(freq, dur, type) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* sound is optional */ }
}

function render() {
  let html = '';
  if (state.screen === 'title') html = renderTitleScreen(state);
  else if (state.screen === 'ladder') html = renderLadderScreen(state);
  else if (state.screen === 'collection') html = renderCollectionScreen(state);
  else if (state.screen === 'help') html = renderHelpScreen(state);
  else if (state.screen === 'table') html = renderTableScreen(state);
  else if (state.screen === 'draft') html = renderRelicDraftScreen(state);
  else if (state.screen === 'win') html = renderWinScreen(state);
  else if (state.screen === 'loss') html = renderLossScreen(state);
  stage.innerHTML = html;
  const eclipse = state.screen === 'table' && state.match && isEclipseTrick(state.match, state.match.trick);
  stage.classList.toggle('eclipse', !!eclipse);
}

function startMatch() {
  state.match = newMatch(state.rivalIndex, state.relics, baseSeed + state.rivalIndex * 7919 + Date.now() % 100000);
  state.screen = 'table';
  beginTrick();
}
function beginTrick() {
  const m = state.match;
  settleEmptyHands(m);
  if (m.over) return endMatch();
  state.burnMode = false;
  state.selected = 0;
  if (m.leader === 'foe') {
    state.foeLedIdx = foeChoose(m, null);
    state.foeLedCard = m.foe.hand[state.foeLedIdx];
    state.prompt = m.rival.name + ' leads — click a card to answer (keys 1–9).';
  } else {
    state.foeLedCard = null; state.foeLedIdx = -1;
    state.prompt = isEclipseTrick(m, m.trick)
      ? 'ECLIPSE trick: lowest power wins, trump is cursed. Play low!'
      : 'Your lead — click a card (keys 1–9), B to burn-to-draw.';
  }
  state.phase = 'await-player';
  render();
}
function playerPlay(idx) {
  const m = state.match;
  if (state.phase !== 'await-player' || idx < 0 || idx >= m.player.hand.length) return;
  if (state.burnMode) {
    const burned = burnCard(m, m.player, idx);
    if (burned) {
      blip(220, 0.18, 'sawtooth');
      state.prompt = 'Burned ' + burned.name + ', drew fresh cards. ' + m.player.burnsLeft + ' burns left.';
    }
    state.burnMode = false;
    render();
    return;
  }
  blip(660, 0.12, 'triangle');
  let fIdx;
  if (state.foeLedCard) fIdx = state.foeLedIdx;
  else fIdx = foeChoose(m, m.player.hand[idx]);
  playTrick(m, idx, fIdx);
  state.foeLedCard = null; state.foeLedIdx = -1;
  state.phase = 'show-trick';
  state.prompt = '';
  if (m.lastTrick.verdict.eclipse) blip(110, 0.5, 'sine');
  render();
  setTimeout(() => {
    settleEmptyHands(m);
    if (m.over) return endMatch();
    m.leader = m.leader === 'player' ? 'foe' : 'player';
    beginTrick();
  }, 1500);
}
function endMatch() {
  const m = state.match;
  if (m.over === 'win') {
    blip(880, 0.4, 'triangle');
    state.rivalIndex++;
    if (state.rivalIndex >= RIVALS.length) { state.screen = 'win'; render(); return; }
    const rng = makeRng(baseSeed + state.rivalIndex * 104729);
    const owned = new Set(state.relics.map(r => r.name));
    const available = RELICS.filter(r => !owned.has(r.name));
    state.draft = shuffled(rng, available).slice(0, 3);
    state.screen = 'draft';
  } else {
    blip(140, 0.6, 'sine');
    state.screen = 'loss';
  }
  render();
}

stage.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const idx = parseInt(el.dataset.idx || '-1', 10);
  if (action === 'play') {
    if (state.rivalIndex >= RIVALS.length) { state.rivalIndex = 0; state.relics = []; }
    startMatch();
  } else if (action === 'retry') startMatch();
  else if (action === 'title') { state.screen = 'title'; render(); }
  else if (action === 'ladder' || action === 'collection' || action === 'help') {
    state.returnTo = state.screen === 'table' ? 'table' : 'title';
    state.screen = action; render();
  } else if (action === 'back') { state.screen = state.returnTo; render(); }
  else if (action === 'card') playerPlay(idx);
  else if (action === 'burn') {
    state.burnMode = !state.burnMode;
    state.prompt = state.burnMode ? 'Burn mode: click a card to burn it and draw 2.' : '';
    render();
  } else if (action === 'trumpskip') doTrumpSkip();
  else if (action === 'relic') {
    state.relics.push(state.draft[idx]);
    blip(990, 0.3, 'triangle');
    startMatch();
  }
});
stage.addEventListener('contextmenu', (ev) => {
  const el = ev.target.closest('[data-action="card"]');
  if (!el) return;
  ev.preventDefault();
  state.burnMode = true;
  playerPlay(parseInt(el.dataset.idx, 10));
});
function doTrumpSkip() {
  const m = state.match;
  if (!m || relicValue(state.relics, 'trumpskip') <= 0 || m.trumpSkipUsed) return;
  m.trumpSkipUsed = true;
  m.trumpJump += 1;
  state.prompt = 'The Turning Key clicks — trump jumps to ' + SUITS[trumpSuit(m)].name + '.';
  blip(520, 0.2, 'square');
  render();
}
document.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (state.screen === 'table') {
    if (k >= '1' && k <= '9') playerPlay(parseInt(k, 10) - 1);
    else if (k === 'b') { state.burnMode = !state.burnMode; render(); }
    else if (k === 't') doTrumpSkip();
    else if (k === 'arrowright') { state.selected = Math.min(state.match.player.hand.length - 1, state.selected + 1); render(); }
    else if (k === 'arrowleft') { state.selected = Math.max(0, state.selected - 1); render(); }
    else if (k === 'enter') playerPlay(state.selected);
  } else if (state.screen === 'draft' && k >= '1' && k <= '3') {
    state.relics.push(state.draft[parseInt(k, 10) - 1]);
    startMatch();
  } else if (k === 'c') { state.returnTo = state.screen; state.screen = 'collection'; render(); }
  else if (k === 'l') { state.returnTo = state.screen; state.screen = 'ladder'; render(); }
  else if (k === 'h') { state.returnTo = state.screen; state.screen = 'help'; render(); }
  else if (k === 'enter' && state.screen === 'title') startMatch();
});

/* ---------- deterministic staging for screenshots ---------- */
function stageShot(kind) {
  state.relics = [RELICS[1], RELICS[2], RELICS[6]];
  if (kind === 'title') { state.screen = 'title'; render(); return; }
  if (kind === 'collection') { state.screen = 'collection'; render(); return; }
  if (kind === 'ladder') { state.rivalIndex = 4; state.screen = 'ladder'; render(); return; }
  if (kind === 'win') { state.rivalIndex = 24; state.screen = 'win'; render(); return; }
  if (kind === 'loss') { state.rivalIndex = 7; state.screen = 'loss'; render(); return; }
  /* table / eclipse: play a few autopilot tricks into a lively mid-game frame */
  state.rivalIndex = 6; /* Madame Corvina, eclipseborn */
  const m = newMatch(6, state.relics, baseSeed);
  state.match = m;
  state.screen = 'table';
  const targetTrick = kind === 'eclipse' ? 5 : 3;
  let guard = 0;
  while (m.trick < targetTrick && !m.over && guard++ < 20) {
    const pIdx = autoChoose(m, m.player, null);
    const fIdx = foeChoose(m, m.player.hand[pIdx]);
    playTrick(m, pIdx, fIdx);
    settleEmptyHands(m);
    m.leader = m.leader === 'player' ? 'foe' : 'player';
  }
  /* make the frame readable: some guard/poison on show, full-ish hands */
  while (m.player.hand.length < 7) drawCards(m, m.player, 1);
  while (m.foe.hand.length < 7) drawCards(m, m.foe, 1);
  m.player.guard = Math.max(m.player.guard, 4);
  m.foe.poison = Math.max(m.foe.poison, 2);
  state.phase = kind === 'eclipse' ? 'await-player' : 'show-trick';
  state.foeLedCard = null;
  state.prompt = kind === 'eclipse'
    ? 'ECLIPSE trick: lowest power wins, trump is cursed. Play low!'
    : 'Your lead — click a card (keys 1–9), B to burn-to-draw.';
  render();
}

/* ---------- self-test ---------- */
function runSelfTest() {
  const lines = [];
  const check = (name, ok, detail) => lines.push((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  const ids = new Set(CARD_POOL.map(c => c.uid));
  const combos = new Set(CARD_POOL.filter(c => !c.special).map(c => c.suit + '/' + c.rank + '/' + c.finish + '/' + c.phase));
  check('600 cards in pool', CARD_POOL.length === 600, String(CARD_POOL.length));
  check('600 unique card ids', ids.size === 600);
  check('540 suit/rank/finish/phase combos unique', combos.size === 540, String(combos.size));
  check('60 named specials', CARD_POOL.filter(c => c.special).length === 60 &&
    new Set(SPECIALS.map(s => s.name)).size === 20);
  check('5 suits x 12 ranks x 3 finishes x 3 phases', SUITS.length === 5 && RANK_NAMES.length === 13 && FINISHES.length === 3 && PHASES.length === 3);
  check('24 rivals', RIVALS.length === 24 && new Set(RIVALS.map(r => r.name)).size === 24);
  check('48 relics', RELICS.length === 48 && new Set(RELICS.map(r => r.name)).size === 48);
  check('36 round events', EVENTS.length === 36 && new Set(EVENTS.map(e => e.name)).size === 36);

  /* trump rotation + eclipse cadence */
  const m0 = newMatch(0, [], 42);
  m0.event = EVENTS.find(e => e.fx === 'mercy');
  const trumps = [];
  for (let t = 1; t <= 5; t++) { m0.trick = t; trumps.push(trumpSuit(m0)); }
  check('trump rotates every trick', new Set(trumps).size === 5, trumps.join(','));
  check('eclipse on trick 5 and 10 only', isEclipseTrick(m0, 5) && isEclipseTrick(m0, 10) &&
    !isEclipseTrick(m0, 4) && !isEclipseTrick(m0, 6));

  /* eclipse judging: low beats high, trump cursed */
  const low = { suit: 1, rank: 2, finish: 0, phase: 1, name: 'low', special: null };
  const high = { suit: 2, rank: 11, finish: 0, phase: 1, name: 'high', special: null };
  m0.trick = 5; m0.player.lastSuit = -1; m0.foe.lastSuit = -1; m0.player.chain = 0; m0.foe.chain = 0;
  check('eclipse: rank 2 beats rank 11', judgeTrick(m0, low, high).winner === 'player');
  m0.trick = 4;
  check('normal: rank 11 beats rank 2', judgeTrick(m0, low, high).winner === 'foe');
  const waning = { suit: 1, rank: 5, finish: 0, phase: 2, name: 'waning', special: null };
  const full = { suit: 1, rank: 5, finish: 0, phase: 1, name: 'full', special: null };
  m0.trick = 5;
  check('waning phase: -3 power in eclipse', cardPower(m0, m0.player, waning, { eclipse: true, trump: 0, foeCard: null }) ===
    cardPower(m0, m0.player, full, { eclipse: true, trump: 0, foeCard: null }) - 3);

  /* chains, burn, guard, poison, steal */
  const m1 = newMatch(2, [RELICS[3]], 7); /* Ember Gloves */
  const before = m1.player.hand.length;
  burnCard(m1, m1.player, 0);
  check('burn-to-draw nets +2 with Ember Gloves', m1.player.hand.length === before + 2,
    before + ' -> ' + m1.player.hand.length);
  const hpBefore = m1.player.hp;
  m1.player.guard = 5; damageSide(m1.player, 8);
  check('guard absorbs damage', m1.player.hp === hpBefore - 3 && m1.player.guard === 0);
  const foeHp = m1.foe.hp, myHp = m1.player.hp;
  m1.event = EVENTS.find(e => e.fx === 'mercy');
  stealLife(m1, m1.foe, m1.player, 3);
  check('steal moves life through guard', m1.foe.hp === foeHp - 3 && m1.player.hp === Math.min(m1.player.maxHp, myHp + 3));

  /* full autopilot matches settle for every rival */
  let settled = 0, wins = 0;
  for (let r = 0; r < RIVALS.length; r++) {
    const sim = simulateMatch(r, RELICS.slice(0, r), 1000 + r * 131);
    if (sim.over === 'win' || sim.over === 'loss') settled++;
    if (sim.over === 'win') wins++;
  }
  check('all 24 rival matches settle', settled === 24, settled + '/24, autopilot wins ' + wins);
  let simWins = 0;
  for (let s = 0; s < 30; s++) if (simulateMatch(5, [], 5000 + s).over === 'win') simWins++;
  check('mid-ladder match is contestable', simWins > 2 && simWins < 29, simWins + '/30 autopilot wins vs rival 6');

  const failed = lines.filter(l => l.startsWith('FAIL')).length;
  lines.push(failed === 0 ? 'SELFTEST ALL PASS (' + lines.length + ' checks)' : 'SELFTEST ' + failed + ' FAILURES');
  stage.innerHTML = '<div class="selftest" id="selftest-output">' + esc(lines.join('\n')) + '</div>';
  window.__selftest = lines;
}

if (params.get('selftest')) runSelfTest();
else if (params.get('shot')) stageShot(params.get('shot'));
else render();
