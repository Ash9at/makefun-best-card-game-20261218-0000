'use strict';
/* ECLIPSE HAND - rendering. Every screen is an HTML string built from game state:
   title, rival ladder, the table (both hands, moon dial, life), eclipse table,
   600-card collection, relic draft, help, win screen and loss screen. */

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function suitStyle(card) {
  const s = SUITS[card.suit];
  return '--suit:' + s.color + ';--suit-deep:' + s.deep;
}
function finishLabel(card) {
  const ph = PHASES[card.phase];
  const phaseBit = '<br><span class="phase-bit">' + ph.glyph + ' ' + ph.name + ': ' + esc(ph.text) + '</span>';
  if (card.special) return '<b>✦ SPECIAL</b><br>' + esc(card.special.text) + phaseBit;
  const f = FINISHES[card.finish];
  return '<b>' + f.mark + ' ' + f.name.toUpperCase() + '</b><br>' + esc(f.text) + phaseBit;
}
function cardArtHtml(card) {
  const suit = SUITS[card.suit];
  const pips = suit.glyph.repeat(Math.min(6, Math.ceil(card.rank / 2)));
  return '<div class="cart"><span class="cart-moon">' + PHASES[card.phase].glyph + '</span>' +
    '<span class="cart-glyph">' + suit.glyph + '</span>' +
    '<span class="cart-pips">' + pips + '</span></div>';
}
function cardHtml(card, sizeClass, opts) {
  opts = opts || {};
  const suit = SUITS[card.suit];
  const cls = ['card', sizeClass || 'size-hand'];
  if (card.special) cls.push('special');
  if (opts.trump) cls.push('trump-card');
  if (opts.playable) cls.push('playable');
  if (opts.selected) cls.push('selected');
  if (opts.burnTarget) cls.push('burn-target');
  const attrs = opts.action ? ' data-action="' + opts.action + '" data-idx="' + opts.idx + '"' : '';
  return '<div class="' + cls.join(' ') + '" style="' + suitStyle(card) + '"' + attrs +
    ' title="' + esc(card.name) + ' — ' + suit.name + ' ' + card.rank + '">' +
    (opts.power !== undefined ? '<div class="pow-badge">' + opts.power + '</div>' : '') +
    (opts.trump ? '<div class="trump-tag">TRUMP</div>' : '') +
    '<div class="crank"><span>' + card.rank + '</span><span class="cglyph">' + suit.glyph + '</span></div>' +
    cardArtHtml(card) +
    '<div class="cname">' + esc(card.name) + '</div>' +
    '<div class="cfinish">' + finishLabel(card) + '</div>' +
    (opts.keyHint ? '<div class="key-hint">[' + opts.keyHint + ']</div>' : '') +
    '</div>';
}
const RIVAL_SHORT = ['Mira','Fenwick','Vesper','Rook','Auctioneer','Anselm','Corvina','Inquisitor','Ashgrove','Nocturne','Regent','UMBRA','Pippa','Bram','Sable','Gilt Twins','Tidewell','Caspar','Cartographer','Ashveil','Trumpeter','2nd Regent','Vespera','PENUMBRA'];
function portraitHtml(rival, w, h, glyphSize, showName) {
  const bg = 'linear-gradient(160deg, hsl(' + rival.hue + ',55%,38%), hsl(' + rival.hue + ',65%,16%))';
  return '<div class="portrait" style="width:' + w + 'px;height:' + h + 'px;background:' + bg + '">' +
    '<div class="pglyph" style="font-size:' + glyphSize + 'px">' + rival.glyph + '</div>' +
    (showName ? '<div class="pname">' + esc(RIVAL_SHORT[RIVALS.indexOf(rival)] || rival.name) + '</div>' : '') + '</div>';
}
function countChipsHtml() {
  return '<div class="count-chips">' +
    '<span class="chip"><b>600</b> illustrated cards · 5 suits × 12 ranks × 3 finishes × 3 moon phases + 60 named specials</span>' +
    '<span class="chip"><b>24</b> rivals</span>' +
    '<span class="chip"><b>48</b> relics</span>' +
    '<span class="chip"><b>36</b> round events</span>' +
    '<span class="chip"><b>9</b> mechanics</span></div>';
}

function renderTitleScreen(state) {
  const strip = RIVALS.map(r => portraitHtml(r, 40, 56, 21, true)).join('');
  return '<div class="moon" style="width:340px;height:340px;right:70px;top:56px"></div>' +
    '<div class="title-wrap">' +
    '<div class="game-title">ECLIPSE<br><span class="hand">HAND</span></div>' +
    '<div class="hook">Every trick, <b>the moon turns and trump rotates</b> to the next suit.<br>' +
    'Every 5th trick is an <b>eclipse</b>: the whole table inverts — <b>low cards win</b> and trump becomes a curse.</div>' +
    countChipsHtml() +
    '<div class="title-btns">' +
    '<button class="btn" data-action="play">▶ &nbsp;Sit at the table</button>' +
    '<button class="btn ghost" data-action="collection">600-card collection</button>' +
    '<button class="btn ghost" data-action="ladder">24 rivals</button>' +
    '<button class="btn ghost" data-action="help">How to play</button></div>' +
    '<div class="keys-hint">Mouse or keys 1–9 to play a card · B burn-to-draw · T turning key · C collection · L ladder · H help</div>' +
    '<div class="rival-strip"><div class="strip-label">THE 24 RIVALS</div>' + strip + '</div>' +
    '</div>';
}

function renderLadderScreen(state) {
  const cards = RIVALS.map((r, i) => {
    const beaten = i < state.rivalIndex;
    const next = i === state.rivalIndex;
    return '<div class="rival-card' + (beaten ? ' beaten' : '') + (next ? ' next' : '') + '">' +
      (beaten ? '<div class="stamp">BEATEN ✓</div>' : next ? '<div class="stamp">NEXT ▶</div>' : '') +
      portraitHtml(r, 76, 76, 42, false) +
      '<div class="rname">' + (i + 1) + '. ' + esc(r.name) + '</div>' +
      '<div class="rtitle">' + esc(r.title) + '</div>' +
      '<div class="rtrait">' + esc(r.traitText) + '</div>' +
      '<div class="rhp">♥ ' + r.hp + ' life · favours ' + SUITS[r.bias].glyph + ' ' + SUITS[r.bias].name + '</div></div>';
  }).join('');
  return '<div class="screen"><h2>THE <span class="accent">24 RIVALS</span></h2>' +
    '<div class="sub">Climb the ladder past UMBRA to PENUMBRA, the Second Eclipse. Beat a rival, draft 1 of 48 relics, sit down again.</div>' +
    '<div class="ladder-grid">' + cards + '</div>' +
    '<div style="margin-top:20px"><button class="btn ghost" data-action="back">← Back</button></div></div>';
}

function renderCollectionScreen(state) {
  const tiles = CARD_POOL.map(c => {
    const suit = SUITS[c.suit];
    const mark = (c.special ? '✦ special' : FINISHES[c.finish].name) + ' ' + PHASES[c.phase].glyph;
    return '<div class="tile' + (c.special ? ' special' : '') + '" style="' + suitStyle(c) +
      '" title="' + esc(c.name) + '"><span>' + c.rank + '</span>' +
      '<span class="tg">' + suit.glyph + '</span><span class="tm">' + mark + '</span></div>';
  }).join('');
  const rivals = RIVALS.map(r => portraitHtml(r, 34, 34, 16, true)).join('');
  return '<div class="screen" style="padding:16px 40px">' +
    '<h2 style="font-size:32px">THE <span class="accent">600-CARD</span> COLLECTION</h2>' +
    '<div class="sub">5 suits (☾ Moon ★ Star ≋ Tide ✿ Thorn ◉ Eye) × 12 ranks × 3 finishes × 3 moon phases ' +
    '(☽ Waxing trump +2 · ○ Full win heal 1 · ☾ Waning eclipse −3) = 540, plus 60 gold-rimmed named specials. ' +
    'Every tile below is a real card in the pool.</div>' +
    '<div class="collection-grid">' + tiles + '</div>' +
    '<div style="display:flex;gap:8px;align-items:center;margin-top:14px">' +
    '<span style="color:var(--dim);font-size:14px">24 RIVALS →</span>' + rivals +
    '<button class="btn ghost" data-action="back" style="margin-left:auto">← Back</button></div></div>';
}

function renderHelpScreen(state) {
  return '<div class="screen"><h2>HOW THE <span class="accent">MOON</span> PLAYS</h2>' +
    '<div class="help-cols">' +
    '<div><h3>☾ Rotating trump</h3>Each trick the moon turns: trump moves to the next of the 5 suits. Trump cards get +6 power. The dial always shows the current trump and what comes next.</div>' +
    '<div><h3>● The eclipse</h3>Every 5th trick the table inverts: <b>low power wins</b>, trump +6 becomes a curse, and chains pull you downward. Save your 1s and 2s for the black sun.</div>' +
    '<div><h3>⛓ Suit chains</h3>Play the same suit as your last card to build a chain: +2 power per link. Plain-finish cards double it.</div>' +
    '<div><h3>♨ Burn-to-draw</h3>Press B (or right-click a card) to burn it and draw 2 fresh cards. 3 burns per round.</div>' +
    '<div><h3>⛨ Guard · ☠ Poison · ◐ Steal</h3>Guard absorbs damage. Void cards poison: stacks tick at every trick start. Specials and relics steal life straight through guard.</div>' +
    '<div><h3>☽ Moon phases · resonance</h3>Every card is Waxing (trump +2), Full (win: heal 1) or Waning (eclipse −3 power). Play the same phase twice in a row for phase resonance: +3 power, or −3 in an eclipse.</div>' +
    '<div><h3>✦ Perfect trick · overkill spill</h3>Win by a margin of 10+ for a PERFECT TRICK: +3 guard and draw 1. Damage beyond the foe’s life spills back as healing (up to 5).</div>' +
    '<div><h3>♥ Winning</h3>Win tricks to deal damage (2 + half the margin). Empty the rival’s life before yours runs out, draft 1 of 48 relics, climb all 24 rivals. One of 36 round events twists every round.</div>' +
    '</div><div style="margin-top:26px"><button class="btn" data-action="play">▶ Sit at the table</button> ' +
    '<button class="btn ghost" data-action="back">← Back</button></div></div>';
}

function statusIcons(side) {
  const bits = [];
  if (side.guard > 0) bits.push('⛨ guard <b>' + side.guard + '</b>');
  if (side.poison > 0) bits.push('☠ poison <b>' + side.poison + '</b>');
  if (side.chain > 1) bits.push('⛓ chain <b>×' + side.chain + '</b> ' + SUITS[side.lastSuit].glyph);
  return bits.length ? '<span class="status-icons">' + bits.join(' &nbsp;') + '</span>' : '';
}
function hpBar(side) {
  const pct = Math.max(0, Math.min(100, side.hp / side.maxHp * 100));
  return '<div class="hpbar"><div class="hpfill" style="width:' + pct + '%"></div></div>';
}

function renderTableScreen(state) {
  const m = state.match;
  const trump = trumpSuit(m);
  const eclipseNow = isEclipseTrick(m, m.trick);
  const toEclipse = eclipseEvery(m) - (m.trick % eclipseEvery(m));
  const dialSuits = SUITS.map((s, i) =>
    '<div class="dial-suit' + (i === trump ? ' trump' : '') + '" title="' + s.name + '">' + s.glyph + '</div>').join('');
  const foeCards = m.foe.hand.map((c, i) =>
    cardHtml(c, 'size-foe', { trump: c.suit === trump })).join('');
  const playerCards = m.player.hand.map((c, i) =>
    cardHtml(c, 'size-hand', {
      trump: c.suit === trump, playable: state.phase === 'await-player',
      selected: state.selected === i, burnTarget: state.burnMode,
      action: 'card', idx: i, keyHint: i + 1,
    })).join('');

  let trickHtml;
  const lt = m.lastTrick;
  if (state.phase === 'show-trick' && lt) {
    trickHtml =
      '<div class="trick-slot"><div class="slot-label">YOUR CARD</div>' +
      cardHtml(lt.pCard, 'size-trick', { power: lt.verdict.pPow, trump: lt.pCard.suit === lt.verdict.trump }) + '</div>' +
      '<div class="versus"><div class="verdict">' +
      (lt.verdict.winner === 'player' ? 'You take the trick!' :
       lt.verdict.winner === 'foe' ? esc(m.rival.name) + ' takes it' : 'Drawn trick') +
      (lt.verdict.eclipse ? '<br>● ECLIPSE — low won' : '') +
      '<span class="notes">' + esc(lt.notes.join(' · ')) + '</span></div></div>' +
      '<div class="trick-slot"><div class="slot-label">' + esc(m.rival.name.toUpperCase()) + '</div>' +
      cardHtml(lt.fCard, 'size-trick', { power: lt.verdict.fPow, trump: lt.fCard.suit === lt.verdict.trump }) + '</div>';
  } else if (state.foeLedCard) {
    trickHtml =
      '<div class="trick-slot"><div class="slot-label">YOUR CARD</div>' +
      '<div class="card size-trick card-back">☾</div></div>' +
      '<div class="versus"><div class="verdict">' + esc(m.rival.name) + ' leads.<br>Answer it.</div></div>' +
      '<div class="trick-slot"><div class="slot-label">LED CARD</div>' +
      cardHtml(state.foeLedCard, 'size-trick', { trump: state.foeLedCard.suit === trump }) + '</div>';
  } else {
    trickHtml = '<div class="versus"><div class="verdict">' +
      (eclipseNow ? '● ECLIPSE TRICK — play LOW, avoid trump' :
        'Trick ' + m.trick + ' · trump is ' + SUITS[trump].glyph + ' ' + SUITS[trump].name +
        ' · eclipse in ' + toEclipse) + '</div></div>';
  }

  const logLines = m.log.slice(-7).map(l => '<div>' + esc(l) + '</div>').join('');
  const relicIcons = state.relics.length
    ? state.relics.map(r => '<span title="' + esc(r.name + ': ' + r.text) + '">' + r.icon + '</span>').join(' ')
    : 'none yet';
  const canSkip = relicValue(state.relics, 'trumpskip') > 0 && !m.trumpSkipUsed;

  return '<div class="moon" style="width:' + (eclipseNow ? 400 : 210) + 'px;height:' + (eclipseNow ? 400 : 210) +
    'px;left:50%;top:' + (eclipseNow ? 205 : 170) + 'px;transform:translateX(-50%);opacity:' + (eclipseNow ? 1 : .5) + '"></div>' +
    (eclipseNow ? '<div class="eclipse-banner">● ECLIPSE — LOW WINS ●</div>' : '') +
    '<div class="table-wrap">' +
    '<div class="topbar">' +
    '<div class="fighter">' + portraitHtml(m.rival, 62, 62, 34, false) +
    '<div><div class="fname">' + esc(m.rival.name) + ' <span class="hpnum">♥ ' + Math.max(0, m.foe.hp) + '/' + m.foe.maxHp + '</span></div>' +
    '<div class="ftitle">' + esc(m.rival.title) + ' · ' + esc(m.rival.traitText) + '</div>' +
    hpBar(m.foe) + statusIcons(m.foe) + '</div></div>' +
    '<div class="moon-dial"><div class="dial-moon">' + (eclipseNow ? '●' : '☾') + '</div>' +
    '<div class="dial-suits">' + dialSuits + '</div>' +
    '<div class="dial-label">R' + m.round + ' · Trick ' + m.trick + ' · trump <b>' +
    SUITS[trump].glyph + ' ' + SUITS[trump].name + '</b>' +
    (eclipseNow ? ' · <b>ECLIPSE</b>' : ' · eclipse in ' + toEclipse) + '</div></div>' +
    '<div class="event-chip"><span class="ename">✦ ' + esc(m.event.name) + '</span><br>' + esc(m.event.text) +
    '<br><span style="color:var(--dim)">Rival ' + (state.rivalIndex + 1) + ' of 24 · tricks won ' +
    m.player.tricksWon + '–' + m.foe.tricksWon + '</span></div>' +
    '</div>' +
    '<div class="hand-row foe-hand">' + foeCards + '</div>' +
    '<div class="trick-zone">' + trickHtml + '</div>' +
    '<div class="player-zone">' +
    '<div class="prompt-line">' + esc(state.prompt || '') + '</div>' +
    '<div class="hand-row">' + playerCards + '</div>' +
    '<div class="player-bar"><span>YOU <span class="hpnum">♥ ' + Math.max(0, m.player.hp) + '/' + m.player.maxHp + '</span></span>' +
    hpBar(m.player) + statusIcons(m.player) +
    '<button class="mini-btn' + (state.burnMode ? ' armed' : '') + '" data-action="burn" ' +
    (m.player.burnsLeft <= 0 ? 'disabled' : '') + '>♨ Burn-to-draw (' + m.player.burnsLeft + ')</button>' +
    (canSkip ? '<button class="mini-btn" data-action="trumpskip">⚿ Turn trump (T)</button>' : '') +
    '<span style="color:var(--dim)">relics: ' + relicIcons + '</span></div>' +
    '</div></div>' +
    '<div class="log-rail"><div class="log-head">TABLE LOG</div>' + logLines + '</div>';
}

function renderRelicDraftScreen(state) {
  const cards = state.draft.map((r, i) =>
    '<div class="relic-card" data-action="relic" data-idx="' + i + '">' +
    '<div class="ricon">' + r.icon + '</div><div class="rname">' + esc(r.name) + '</div>' +
    '<div class="rtext">' + esc(r.text) + '</div>' +
    '<div style="margin-top:14px;color:var(--gold)">[' + (i + 1) + '] take it</div></div>').join('');
  return '<div class="moon" style="width:260px;height:260px;right:60px;top:40px;opacity:.8"></div>' +
    '<div class="screen" style="text-align:center">' +
    '<h2>' + esc(RIVALS[state.rivalIndex - 1].name) + ' <span class="accent">BEATEN</span></h2>' +
    '<div class="sub">Draft 1 relic of the 48 — it stays with you up the ladder. Next: ' +
    esc(RIVALS[state.rivalIndex].name) + ', ' + esc(RIVALS[state.rivalIndex].title) + '.</div>' +
    '<div class="relic-row">' + cards + '</div></div>';
}

function renderWinScreen(state) {
  const champion = state.rivalIndex >= RIVALS.length;
  return '<div class="moon" style="width:420px;height:420px;left:50%;top:60px;transform:translateX(-50%);opacity:.9"></div>' +
    '<div class="end-wrap" style="position:relative">' +
    '<div class="end-title win">' + (champion ? '☾ CHAMPION ☽' : 'YOU WIN') + '</div>' +
    '<div class="end-sub">' + (champion
      ? 'PENUMBRA, the Second Eclipse, folds its hand. The moon turns for you now — all 24 rivals beaten, ' +
        state.relics.length + ' relics carried to the top of the night table.'
      : 'The trick is yours and the table is quiet. The moon is already turning toward the next rival.') + '</div>' +
    countChipsHtml() +
    '<div class="end-stats"><span class="chip">rivals beaten <b>' + Math.min(state.rivalIndex, 12) + '/12</b></span>' +
    '<span class="chip">relics held <b>' + state.relics.length + '</b></span></div>' +
    '<div class="title-btns" style="justify-content:center">' +
    '<button class="btn" data-action="play">▶ ' + (champion ? 'Play again' : 'Next rival') + '</button>' +
    '<button class="btn ghost" data-action="collection">600-card collection</button>' +
    '<button class="btn ghost" data-action="title">Title</button></div></div>';
}

function renderLossScreen(state) {
  const rival = RIVALS[Math.min(state.rivalIndex, RIVALS.length - 1)];
  return '<div class="end-wrap">' +
    '<div class="end-title loss">● ECLIPSED</div>' +
    '<div class="end-sub">' + esc(rival.name) + ' takes the last trick and your life with it. ' +
    'The black sun keeps what it catches — but the moon always turns again.</div>' +
    '<div class="end-stats"><span class="chip">rivals beaten <b>' + state.rivalIndex + '/12</b></span>' +
    '<span class="chip">fell to <b>' + esc(rival.name) + '</b></span>' +
    '<span class="chip">relics held <b>' + state.relics.length + '</b></span></div>' +
    '<div class="title-btns" style="justify-content:center">' +
    '<button class="btn" data-action="retry">▶ Rematch ' + esc(RIVAL_SHORT[RIVALS.indexOf(rival)] || rival.name) + '</button>' +
    '<button class="btn ghost" data-action="ladder">24 rivals</button>' +
    '<button class="btn ghost" data-action="title">Title</button></div></div>';
}
