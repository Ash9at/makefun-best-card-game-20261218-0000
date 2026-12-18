'use strict';
/* ECLIPSE HAND - rules engine. Nine mechanics, all resolved here:
   1 rotating trump   2 suit chains   3 burn-to-draw
   4 guard            5 poison ticks  6 steal
   7 moon phases + phase resonance  8 perfect trick  9 overkill spill
   Plus the eclipse: every 5th trick the table inverts and low power wins. */

function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

const TRUMP_BONUS = 6;
const HAND_SIZE = 7;

function newSide(isPlayer, maxHp) {
  return { isPlayer, hp: maxHp, maxHp, guard: 0, poison: 0,
    hand: [], deck: [], lastSuit: -1, chain: 0, lastPhase: -1, phaseStreak: 0, winStreak: 0,
    burnsLeft: 3, tricksWon: 0 };
}

function relicValue(relics, fx) {
  let v = 0;
  for (const r of relics) if (r.fx === fx) v += r.v;
  return v;
}

/* A match against one rival. relics belong to the player and persist up the ladder. */
function newMatch(rivalIndex, relics, seed) {
  const rival = RIVALS[rivalIndex];
  const rng = makeRng(seed);
  const playerMax = 30 + relicValue(relics, 'maxhp');
  const m = {
    rivalIndex, rival, relics, rng,
    player: newSide(true, playerMax),
    foe: newSide(false, rival.hp),
    round: 0, trick: 0, trumpOffset: Math.floor(rng() * 5),
    trumpJump: 0, leader: 'player', event: null, log: [],
    over: null, lastTrick: null, trumpSkipUsed: false,
  };
  startRound(m);
  return m;
}

function eclipseEvery(m) {
  if (m.event && m.event.fx === 'longnight') return 3;
  if (m.rival.trait === 'umbra') return 4;
  return 5;
}
function isEclipseTrick(m, trickNo) {
  return trickNo > 0 && trickNo % eclipseEvery(m) === 0;
}
function trumpSuit(m) {
  const dir = (m.event && m.event.fx === 'turns') ? -1 : 1;
  const frozen = m.event && m.event.fx === 'frozen';
  const step = frozen ? 0 : dir * (m.trick - 1);
  return ((m.trumpOffset + step + m.trumpJump) % 5 + 5) % 5;
}

function buildDeck(m, side) {
  /* each side draws a 34-card deck from the full 600-card pool;
     the foe's deck leans toward its bias suit */
  let pool = CARD_POOL;
  if (!side.isPlayer) {
    const favoured = CARD_POOL.filter(c => c.suit === m.rival.bias);
    const rest = CARD_POOL.filter(c => c.suit !== m.rival.bias);
    pool = shuffled(m.rng, favoured).slice(0, 16).concat(shuffled(m.rng, rest).slice(0, 18));
    return shuffled(m.rng, pool);
  }
  return shuffled(m.rng, pool).slice(0, 34);
}

function drawCards(m, side, n) {
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) side.deck = buildDeck(m, side);
    if (side.hand.length < 10) side.hand.push(side.deck.pop());
  }
}

function startRound(m) {
  m.round++;
  m.trick = 1;
  m.trumpJump = 0;
  m.trumpSkipUsed = false;
  m.event = EVENTS[Math.floor(m.rng() * EVENTS.length)];
  for (const side of [m.player, m.foe]) {
    side.hand = [];
    side.deck = buildDeck(m, side);
    side.lastSuit = -1; side.chain = 0; side.lastPhase = -1; side.phaseStreak = 0; side.winStreak = 0;
    side.burnsLeft = 3 + (side.isPlayer ? relicValue(m.relics, 'burns') : 0);
    side.guard = 0;
  }
  m.player.guard = relicValue(m.relics, 'startguard');
  if (m.rival.trait === 'bulwark') m.foe.guard = 5;
  const handN = HAND_SIZE + relicValue(m.relics, 'hand');
  drawCards(m, m.player, handN);
  drawCards(m, m.foe, HAND_SIZE);
  applyEvent(m);
  const heal = relicValue(m.relics, 'roundheal');
  if (heal) healSide(m.player, heal);
  if (m.rival.trait === 'tideheart' && trumpSuit(m) === 2) healSide(m.foe, 1);
  m.leader = (m.round % 2 === 1) ? 'player' : 'foe';
  m.log.push('Round ' + m.round + ' — ' + m.event.name + ': ' + m.event.text);
}

function applyEvent(m) {
  const fx = m.event.fx;
  if (fx === 'mercy') { healSide(m.player, 4); healSide(m.foe, 4); }
  else if (fx === 'openhands') { drawCards(m, m.player, 2); drawCards(m, m.foe, 2); }
  else if (fx === 'iron') { m.player.guard += 6; m.foe.guard += 6; }
  else if (fx === 'venomrain') { m.player.poison += 2; m.foe.poison += 2; }
  else if (fx === 'dealer') { drawCards(m, m.player, 2); drawCards(m, m.foe, 1); }
  else if (fx === 'dawn') {
    if (m.player.hp < m.foe.hp) healSide(m.player, 6);
    else if (m.foe.hp < m.player.hp) healSide(m.foe, 6);
  }
}

function healSide(side, n) { side.hp = Math.min(side.maxHp, side.hp + n); }
function damageSide(side, n) {
  const blocked = Math.min(side.guard, n);
  side.guard -= blocked;
  side.hp -= (n - blocked);
  return n - blocked;
}
function stealLife(m, from, to, n) {
  if (m.event && m.event.fx === 'quiet') return 0;
  const taken = Math.min(n, Math.max(0, from.hp));
  from.hp -= taken;
  healSide(to, taken);
  return taken;
}

/* Effective power of a card in the current trick context.
   ctx: {eclipse, trump, foeCard} - foeCard may be null when leading. */
function cardPower(m, side, card, ctx) {
  let p = card.rank;
  const fx = card.special ? card.special.fx : null;
  if (fx === 'mirror' && ctx.foeCard) p = ctx.foeCard.rank + 1;
  if (fx === 'kingslayer' && ctx.foeCard && ctx.foeCard.rank >= 10) p += 8;
  if (fx === 'umbra' && ctx.eclipse) p = 20;
  const isTrump = card.suit === ctx.trump || fx === 'trump';
  if (isTrump) {
    let bonus = TRUMP_BONUS;
    if (side.isPlayer) bonus += relicValue(m.relics, 'trump');
    if (!side.isPlayer && m.rival.trait === 'trumpblood') bonus += 3;
    p += ctx.eclipse ? bonus : bonus; /* in eclipse trump is a curse: it raises you */
  }
  /* suit chain: same suit as your previous card */
  if (side.lastSuit === card.suit && side.chain > 0 && !(ctx.nullifyChain && !side.isPlayer) && !(ctx.nullifyChainFoe && side.isPlayer)) {
    let chainPow = side.chain * 2;
    if (card.finish === 0) chainPow *= 2;              /* Plain finish */
    if (fx === 'chain3') chainPow = side.chain * 6;    /* Starfall Herald */
    if (m.event && m.event.fx === 'lightning') chainPow *= 2;
    if (side.isPlayer) chainPow += relicValue(m.relics, 'chain') * side.chain;
    if (!side.isPlayer && m.rival.trait === 'chainlord') chainPow += side.chain;
    p += ctx.eclipse ? -chainPow : chainPow;           /* chains help you go low in eclipse */
  }
  if (side.isPlayer) {
    if (card.rank <= 4) p += ctx.eclipse ? -relicValue(m.relics, 'lowbonus') : relicValue(m.relics, 'lowbonus');
    if (card.suit === 1) p += ctx.eclipse ? -relicValue(m.relics, 'starpow') : relicValue(m.relics, 'starpow');
    if (card.suit === 3) p += ctx.eclipse ? -relicValue(m.relics, 'thornpow') : relicValue(m.relics, 'thornpow');
    if (m.trick === 1) p += ctx.eclipse ? -relicValue(m.relics, 'firstpow') : relicValue(m.relics, 'firstpow');
    if (ctx.eclipse) p -= relicValue(m.relics, 'eclipsepow');
  } else {
    if (ctx.eclipse && m.rival.trait === 'eclipseborn') p -= 4;
    if (ctx.eclipse && m.rival.trait === 'umbra') p -= 3;
  }
  /* moon phases + phase resonance (mechanic 7) */
  if (card.phase === 0 && isTrump) p += ctx.eclipse ? 2 : 2;      /* Waxing trump +2 (curse in eclipse) */
  if (card.phase === 2 && ctx.eclipse) p -= 3;                    /* Waning: go low in eclipse */
  if (side.lastPhase === card.phase && side.phaseStreak > 0)
    p += ctx.eclipse ? -3 : 3;                                    /* phase resonance */
  if (m.event && m.event.fx === 'bloom' && card.suit === 3) p += ctx.eclipse ? -3 : 3;
  if (m.event && m.event.fx === 'starfall' && card.suit === 1) p += ctx.eclipse ? -3 : 3;
  return p;
}

/* Decide a trick. Returns {winner:'player'|'foe'|'draw', pPow, fPow, eclipse} */
function judgeTrick(m, pCard, fCard) {
  let eclipse = isEclipseTrick(m, m.trick);
  const pFx = pCard.special && pCard.special.fx;
  const fFx = fCard.special && fCard.special.fx;
  if (pFx === 'flip' || fFx === 'flip') eclipse = !eclipse;
  const trump = trumpSuit(m);
  const pPow = cardPower(m, m.player, pCard,
    { eclipse, trump, foeCard: fCard, nullifyChainFoe: fFx === 'nullify' });
  const fPow = cardPower(m, m.foe, fCard,
    { eclipse, trump, foeCard: pCard, nullifyChain: pFx === 'nullify' });
  let winner;
  if (pPow === fPow) winner = 'draw';
  else if (eclipse || pFx === 'lowwins' || fFx === 'lowwins')
    winner = pPow < fPow ? 'player' : 'foe';
  else winner = pPow > fPow ? 'player' : 'foe';
  return { winner, pPow, fPow, eclipse, trump };
}

/* Play one full trick: player card + foe card (indices into hands).
   Mutates the match; returns a summary for the renderer. */
function playTrick(m, pIdx, fIdx) {
  const pCard = m.player.hand.splice(pIdx, 1)[0];
  const fCard = m.foe.hand.splice(fIdx, 1)[0];
  const notes = [];

  /* poison ticks at trick start */
  if (!(m.event && m.event.fx === 'still')) {
    for (const side of [m.player, m.foe]) {
      if (side.poison > 0) {
        let tick = side.poison;
        if (side.isPlayer) {
          tick += (m.rival.trait === 'plague' ? 1 : 0);
          tick -= relicValue(m.relics, 'antipoison');
        } else tick += relicValue(m.relics, 'poisonamp');
        tick = Math.max(0, tick);
        if (tick > 0) { side.hp -= tick; notes.push((side.isPlayer ? 'You take ' : 'Foe takes ') + tick + ' poison'); }
        side.poison = Math.max(0, side.poison - 1);
      }
    }
  }

  const verdict = judgeTrick(m, pCard, fCard);
  const margin = Math.abs(verdict.pPow - verdict.fPow);
  let damage = 0;

  /* on-play finish / special effects */
  applyOnPlay(m, m.player, m.foe, pCard, notes);
  applyOnPlay(m, m.foe, m.player, fCard, notes);

  if (verdict.winner !== 'draw') {
    const winSide = verdict.winner === 'player' ? m.player : m.foe;
    const loseSide = verdict.winner === 'player' ? m.foe : m.player;
    const winCard = verdict.winner === 'player' ? pCard : fCard;
    damage = 2 + Math.floor(margin / 2);
    if (m.event && m.event.fx === 'bloodmoon') damage += 2;
    if (m.event && m.event.fx === 'stakes') damage = 2 + margin;
    if (winCard.special && winCard.special.fx === 'execute') damage += 5;
    if (winSide.isPlayer && winCard.rank >= 10) damage += relicValue(m.relics, 'highdmg');
    const hpBeforeHit = Math.max(0, loseSide.hp) + loseSide.guard;
    const dealt = damageSide(loseSide, damage);
    notes.push((winSide.isPlayer ? 'You deal ' : 'Foe deals ') + dealt + ' damage');
    if (damage > hpBeforeHit) { /* overkill spill (mechanic 9) */
      const spill = Math.min(5, damage - hpBeforeHit);
      healSide(winSide, spill); notes.push('Overkill spill: heal ' + spill);
    }
    if (margin >= 10) { /* perfect trick (mechanic 8) */
      winSide.guard += 3; drawCards(m, winSide, 1);
      notes.push('PERFECT TRICK: +3 guard, draw 1');
    }
    if (winCard.phase === 1) { healSide(winSide, 1); notes.push('Full moon: heal 1'); }
    winSide.tricksWon++;
    winSide.winStreak++;
    loseSide.winStreak = 0;
    /* Gilt finish heals the winner */
    if (winCard.finish === 1) {
      let heal = 2;
      if (m.event && m.event.fx === 'golden') heal *= 2;
      if (winSide.isPlayer) {
        heal += relicValue(m.relics, 'giltheal');
        if (m.rival.trait === 'giltbane') heal = Math.ceil(heal / 2);
      }
      healSide(winSide, heal);
      notes.push((winSide.isPlayer ? 'Gilt: you heal ' : 'Gilt: foe heals ') + heal);
    }
    applyOnWin(m, winSide, loseSide, winCard, verdict, notes);
    if (winSide.isPlayer) {
      const gw = relicValue(m.relics, 'guardwin');
      if (gw) winSide.guard += gw;
      if (winSide.winStreak % 3 === 0 && relicValue(m.relics, 'drawwin') > 0) drawCards(m, winSide, 1);
      if (verdict.eclipse) {
        const eh = relicValue(m.relics, 'eclipseheal');
        if (eh) { healSide(winSide, eh); notes.push('Corona Ring heals ' + eh); }
        const es = relicValue(m.relics, 'eclipsesteal');
        if (es) notes.push('Corona Siphon steals ' + stealLife(m, loseSide, winSide, es));
      }
    }
    if (!winSide.isPlayer && m.rival.trait === 'thief')
      notes.push('Auctioneer steals ' + stealLife(m, loseSide, winSide, 1));
    if (verdict.eclipse && m.event && m.event.fx === 'surge')
      notes.push('Umbral Surge: steal ' + stealLife(m, loseSide, winSide, 3));
  } else {
    m.player.winStreak = 0; m.foe.winStreak = 0;
    notes.push('Drawn trick — the moon holds its breath');
  }

  /* chain bookkeeping */
  for (const [side, card] of [[m.player, pCard], [m.foe, fCard]]) {
    if (side.lastSuit === card.suit) side.chain++;
    else { side.lastSuit = card.suit; side.chain = 1; }
    if (side.lastPhase === card.phase) side.phaseStreak++;
    else { side.lastPhase = card.phase; side.phaseStreak = 1; }
  }

  m.lastTrick = { pCard, fCard, verdict, damage, notes, trickNo: m.trick };
  m.log.push('Trick ' + m.trick + (verdict.eclipse ? ' (ECLIPSE)' : '') + ': ' +
    pCard.name + ' ' + verdict.pPow + ' vs ' + fCard.name + ' ' + verdict.fPow +
    ' — ' + verdict.winner + '. ' + notes.join('; '));
  m.trick++;
  if (m.rival.trait === 'tideheart' && trumpSuit(m) === 2) healSide(m.foe, 1);
  checkMatchEnd(m);
  return m.lastTrick;
}

function applyOnPlay(m, side, other, card, notes) {
  const who = side.isPlayer ? 'You' : 'Foe';
  if (card.finish === 2) { /* Void finish poisons */
    let stacks = 1;
    if (side.isPlayer) stacks += relicValue(m.relics, 'voidstack');
    if (!side.isPlayer && m.rival.trait === 'venom') stacks += 1;
    other.poison += stacks;
    notes.push(who + ' poison ' + (side.isPlayer ? 'foe' : 'you') + ' +' + stacks);
  }
  if (!card.special) return;
  const fx = card.special.fx;
  if (fx === 'heal6') { healSide(side, 6); notes.push(card.name + ': ' + who.toLowerCase() + ' heal 6'); }
  else if (fx === 'poison3') { other.poison += 3; notes.push(card.name + ': poison +3'); }
  else if (fx === 'guard6') { side.guard += 6; notes.push(card.name + ': +6 guard'); }
  else if (fx === 'peekguard') { side.guard += 4; drawCards(m, side, 1); notes.push(card.name + ': +4 guard, draw 1'); }
  else if (fx === 'draw2') { drawCards(m, side, 2); notes.push(card.name + ': draw 2'); }
  else if (fx === 'drown' && other.hand.length) {
    const i = Math.floor(m.rng() * other.hand.length);
    notes.push(card.name + ': discards ' + other.hand.splice(i, 1)[0].name);
  } else if (fx === 'burnfoe' && other.hand.length) {
    let bi = 0;
    other.hand.forEach((c, i) => { if (c.rank > other.hand[bi].rank) bi = i; });
    notes.push(card.name + ': burns ' + other.hand.splice(bi, 1)[0].name);
  } else if (fx === 'swaptrump') { m.trumpJump += 2; notes.push(card.name + ': trump jumps'); }
}

function applyOnWin(m, winSide, loseSide, winCard, verdict, notes) {
  if (!winCard.special) return;
  const fx = winCard.special.fx;
  const amp = winSide.isPlayer ? relicValue(m.relics, 'stealamp') : 0;
  if (fx === 'steal4') notes.push(winCard.name + ': steal ' + stealLife(m, loseSide, winSide, 4 + amp));
  else if (fx === 'steal6') notes.push(winCard.name + ': steal ' + stealLife(m, loseSide, winSide, 6 + amp));
  else if (fx === 'umbra' && verdict.eclipse) notes.push(winCard.name + ': steal ' + stealLife(m, loseSide, winSide, 3 + amp));
  else if (fx === 'blood') { loseSide.poison += 2; healSide(winSide, 2); notes.push(winCard.name + ': poison +2, heal 2'); }
}

/* Burn-to-draw: discard a hand card, draw 2 (3 with Ember Gloves). */
function burnCard(m, side, idx) {
  if (side.burnsLeft <= 0 || idx < 0 || idx >= side.hand.length) return null;
  const burned = side.hand.splice(idx, 1)[0];
  side.burnsLeft--;
  const n = 2 + (side.isPlayer ? relicValue(m.relics, 'burndraw') : 0);
  drawCards(m, side, n);
  return burned;
}

function checkMatchEnd(m) {
  if (m.player.hp <= 0 && m.foe.hp <= 0) m.over = m.player.hp >= m.foe.hp ? 'win' : 'loss';
  else if (m.foe.hp <= 0) m.over = 'win';
  else if (m.player.hp <= 0) m.over = 'loss';
  else if (m.player.hand.length === 0 && m.foe.hand.length === 0) {
    if (m.round >= 6) m.over = m.player.hp >= m.foe.hp ? 'win' : 'loss';
    else startRound(m);
  }
}

/* If one hand empties first (draws/discards unbalance hands), leftover cards
   strike for 2 each and the round closes. */
function settleEmptyHands(m) {
  if (m.over) return;
  if (m.player.hand.length && m.foe.hand.length) return;
  if (m.player.hand.length) {
    const n = m.player.hand.length; m.player.hand = [];
    damageSide(m.foe, n * 2);
    m.log.push('Your leftover ' + n + ' cards strike for ' + n * 2);
  }
  if (m.foe.hand.length) {
    const n = m.foe.hand.length; m.foe.hand = [];
    damageSide(m.player, n * 2);
    m.log.push('Foe leftover ' + n + ' cards strike for ' + n * 2);
  }
  checkMatchEnd(m);
}

/* Foe AI: scores every reply with the real judge; skill blends best play with noise.
   When the foe leads, it values trump timing and eclipse lows. */
function foeChoose(m, pCardOrNull) {
  const hand = m.foe.hand;
  if (!hand.length) return -1;
  const skill = m.rival.trait === 'mirrorai' ? 0.97 : m.rival.skill;
  const scored = hand.map((card, i) => {
    let score;
    if (pCardOrNull) {
      const v = judgeTrick(m, pCardOrNull, card);
      const margin = v.fPow - v.pPow;
      score = v.winner === 'foe' ? 30 + Math.min(10, Math.abs(margin))
        : v.winner === 'draw' ? 5 : -20 - Math.min(10, Math.abs(margin));
      if (v.winner === 'foe' && card.finish === 1) score += 4;
      score -= card.rank * 0.35; /* keep high cards when possible */
    } else {
      const eclipse = isEclipseTrick(m, m.trick);
      const pow = cardPower(m, m.foe, card, { eclipse, trump: trumpSuit(m), foeCard: null });
      score = eclipse ? -pow : pow;
      if (card.suit === m.foe.lastSuit) score += 3;
      score -= card.rank * 0.15;
    }
    if (card.finish === 2) score += 2;
    if (card.special) score += 2.5;
    return { i, score: score + (1 - skill) * m.rng() * 26 };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].i;
}

/* Player-side autopilot for self-tests: greedy best reply / lead. */
function autoChoose(m, side, foeCardOrNull) {
  const hand = side.hand;
  let best = 0, bestScore = -1e9;
  hand.forEach((card, i) => {
    let score;
    if (foeCardOrNull) {
      const v = side.isPlayer ? judgeTrick(m, card, foeCardOrNull) : judgeTrick(m, foeCardOrNull, card);
      const mine = side.isPlayer ? 'player' : 'foe';
      score = v.winner === mine ? 30 : v.winner === 'draw' ? 5 : -20;
      score -= card.rank * 0.3;
    } else {
      const eclipse = isEclipseTrick(m, m.trick);
      const pow = cardPower(m, side, card, { eclipse, trump: trumpSuit(m), foeCard: null });
      score = eclipse ? -pow : pow;
    }
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

/* Simulate a whole match with both sides on autopilot; used by self-test. */
function simulateMatch(rivalIndex, relics, seed) {
  const m = newMatch(rivalIndex, relics, seed);
  let guard = 0;
  while (!m.over && guard++ < 400) {
    if (m.player.hand.length === 0 || m.foe.hand.length === 0) {
      settleEmptyHands(m);
      continue;
    }
    let pIdx, fIdx;
    if (m.leader === 'player') {
      pIdx = autoChoose(m, m.player, null);
      fIdx = foeChoose(m, m.player.hand[pIdx]);
    } else {
      fIdx = foeChoose(m, null);
      pIdx = autoChoose(m, m.player, m.foe.hand[fIdx]);
    }
    playTrick(m, pIdx, fIdx);
    m.leader = m.leader === 'player' ? 'foe' : 'player';
  }
  return m;
}
