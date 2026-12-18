'use strict';
/* ECLIPSE HAND - card pool, rivals, relics and round events.
   Every count the title declares is built here as real data:
   600 cards = 5 suits x 12 ranks x 3 finishes x 3 moon phases (540)
   + 60 named specials (20 names x 3 phases, phase changes the effect).
   24 rivals, 48 relics, 36 round events. */

const SUITS = [
  { id: 'moon',  name: 'Moon',  glyph: '☾', color: '#8fd0ff', deep: '#173a5e' },
  { id: 'star',  name: 'Star',  glyph: '★', color: '#ffd76a', deep: '#5e4a12' },
  { id: 'tide',  name: 'Tide',  glyph: '≋', color: '#5ef2c8', deep: '#0f4d3d' },
  { id: 'thorn', name: 'Thorn', glyph: '✿', color: '#ff8fb2', deep: '#5e1f38' },
  { id: 'eye',   name: 'Eye',   glyph: '◉', color: '#c39bff', deep: '#3d2466' },
];

const RANK_NAMES = ['','Spark','Drifter','Acolyte','Warden','Pilgrim','Duelist',
  'Augur','Revenant','Herald','Oracle','Sovereign','Eclipse'];
/* ranks run 1..12; the printed number is the card's power */

const FINISHES = [
  { id: 'plain', name: 'Plain', mark: '·', text: 'Chain bonus doubled',
    desc: 'Suit-chain power counts twice on this card.' },
  { id: 'gilt',  name: 'Gilt',  mark: '✦', text: 'Win: heal 2',
    desc: 'Winning the trick with this card restores 2 life.' },
  { id: 'void',  name: 'Void',  mark: '☠', text: 'Poison foe 1',
    desc: 'Playing this card poisons the foe (1 stack, ticks each trick).' },
];

/* 3 moon phases: every card carries one, each with a real effect.
   Waxing: +2 power while trump. Full: winning heals 1.
   Waning: -3 power on eclipse tricks (helps you go low). */
const PHASES = [
  { id: 'waxing', name: 'Waxing', glyph: '☽', text: 'Trump: +2 power' },
  { id: 'full',   name: 'Full',   glyph: '○', text: 'Win: heal 1' },
  { id: 'waning', name: 'Waning', glyph: '☾', text: 'Eclipse: -3 power' },
];

/* 20 named specials. fx codes are resolved in engine.js resolveSpecial(). */
const SPECIALS = [
  { name: 'The First Eclipse', suit: 0, rank: 12, fx: 'flip',     text: 'This trick inverts: low wins' },
  { name: 'Umbral Sovereign',  suit: 0, rank: 11, fx: 'trump',    text: 'Counts as trump suit' },
  { name: 'Corona Thief',      suit: 1, rank: 10, fx: 'steal4',   text: 'Win: steal 4 life' },
  { name: 'Pale Confessor',    suit: 4, rank: 9,  fx: 'heal6',    text: 'Heal 6 life' },
  { name: 'Widow of Tides',    suit: 2, rank: 11, fx: 'drown',    text: 'Foe discards a random card' },
  { name: 'Thornmother',       suit: 3, rank: 10, fx: 'poison3',  text: 'Poison foe 3 stacks' },
  { name: 'Mirror Saint',      suit: 4, rank: 8,  fx: 'mirror',   text: 'Rank becomes foe rank + 1' },
  { name: 'Ashen Librarian',   suit: 1, rank: 7,  fx: 'draw2',    text: 'Draw 2 cards' },
  { name: 'The Ninth Bell',    suit: 0, rank: 9,  fx: 'guard6',   text: 'Gain 6 guard' },
  { name: 'Gilded Executioner',suit: 1, rank: 12, fx: 'execute',  text: 'Win: +5 damage' },
  { name: 'Sable Cartographer',suit: 2, rank: 8,  fx: 'swaptrump',text: 'Trump jumps two suits' },
  { name: 'The Hollow Choir',  suit: 4, rank: 10, fx: 'nullify',  text: 'Foe finish & chain silenced' },
  { name: 'Cinder Pilgrim',    suit: 3, rank: 6,  fx: 'burnfoe',  text: 'Burn foe highest card' },
  { name: 'Lunar Regicide',    suit: 0, rank: 10, fx: 'kingslayer',text: '+8 power vs rank 10+' },
  { name: 'The Drowned Crown', suit: 2, rank: 12, fx: 'steal6',   text: 'Win: steal 6 life' },
  { name: 'Vesper Moth',       suit: 3, rank: 5,  fx: 'lowwins',  text: 'Your low card wins this trick' },
  { name: 'Starfall Herald',   suit: 1, rank: 11, fx: 'chain3',   text: 'Chain counts triple' },
  { name: 'The Patient Eye',   suit: 4, rank: 12, fx: 'peekguard',text: 'Gain 4 guard, draw 1' },
  { name: 'Bloodmoon Duelist', suit: 3, rank: 11, fx: 'blood',    text: 'Win: foe poisoned 2, heal 2' },
  { name: 'Final Umbra',       suit: 0, rank: 8,  fx: 'umbra',    text: 'Eclipse trick: power 20, steal 3' },
];

function buildCardPool() {
  const pool = [];
  for (let s = 0; s < SUITS.length; s++)
    for (let r = 1; r <= 12; r++)
      for (let f = 0; f < FINISHES.length; f++)
        for (let ph = 0; ph < PHASES.length; ph++)
          pool.push({ uid: 'c' + pool.length, suit: s, rank: r, finish: f, phase: ph,
            name: RANK_NAMES[r] + ' of ' + SUITS[s].name, special: null });
  for (const sp of SPECIALS)
    for (let ph = 0; ph < PHASES.length; ph++)
      pool.push({ uid: 'c' + pool.length, suit: sp.suit, rank: sp.rank, finish: -1, phase: ph,
        name: sp.name + ' · ' + PHASES[ph].name, special: sp });
  return pool;
}
const CARD_POOL = buildCardPool();

/* 24 rivals: trait codes are applied in engine.js. skill = AI lookahead quality 0..1 */
const RIVALS = [
  { name: 'Mira the Dealer',   title: 'Novice of the Night Table', glyph: '♟', hue: 210, hp: 24, skill: 0.15, bias: 0, trait: 'none',      traitText: 'No trait. A gentle first hand.' },
  { name: 'Old Fenwick',       title: 'The Tide Counter',          glyph: '♜', hue: 165, hp: 26, skill: 0.25, bias: 2, trait: 'tideheart', traitText: 'Heals 1 whenever Tide is trump.' },
  { name: 'Sister Vesper',     title: 'Thorn Confessor',           glyph: '♝', hue: 330, hp: 27, skill: 0.35, bias: 3, trait: 'venom',     traitText: 'Her Void cards poison +1 extra.' },
  { name: 'Captain Rook',      title: 'Guard of the Eclipse Gate', glyph: '♞', hue: 45,  hp: 30, skill: 0.40, bias: 1, trait: 'bulwark',   traitText: 'Starts every round with 5 guard.' },
  { name: 'The Pale Auctioneer',title:'Seller of Stolen Moons',    glyph: '♛', hue: 265, hp: 29, skill: 0.50, bias: 4, trait: 'thief',     traitText: 'Steals 1 life when she wins a trick.' },
  { name: 'Brother Anselm',    title: 'Chain Keeper',              glyph: '♚', hue: 120, hp: 31, skill: 0.55, bias: 2, trait: 'chainlord', traitText: 'His suit chains grant +1 extra power.' },
  { name: 'Madame Corvina',    title: 'Oracle of the Black Sun',   glyph: '☽', hue: 285, hp: 32, skill: 0.62, bias: 0, trait: 'eclipseborn',traitText: '+4 power on eclipse tricks.' },
  { name: 'The Gilt Inquisitor',title:'Auditor of Golden Debts',  glyph: '✦', hue: 38,  hp: 33, skill: 0.68, bias: 1, trait: 'giltbane',  traitText: 'Your Gilt healing is halved.' },
  { name: 'Widow Ashgrove',    title: 'Mother of Poisons',         glyph: '☠', hue: 95,  hp: 34, skill: 0.72, bias: 3, trait: 'plague',    traitText: 'Poison on you ticks +1 harder.' },
  { name: 'Prince Nocturne',   title: 'Heir of the Turning Moon',  glyph: '☾', hue: 225, hp: 36, skill: 0.80, bias: 0, trait: 'trumpblood',traitText: 'His trump bonus is +3 stronger.' },
  { name: 'The Mirror Regent', title: 'Who Plays Your Hand',       glyph: '◉', hue: 190, hp: 38, skill: 0.88, bias: 4, trait: 'mirrorai',  traitText: 'Reads your hand: near-perfect replies.' },
  { name: 'UMBRA, First Eclipse',title:'The Table Itself',        glyph: '●', hue: 0,   hp: 44, skill: 0.95, bias: 0, trait: 'umbra',     traitText: 'Eclipse every 4th trick. +3 eclipse power.' },
  { name: 'Pippa Quickhand',   title: 'Dealer of the Second Table',glyph: '♠', hue: 20,  hp: 25, skill: 0.30, bias: 1, trait: 'thief',     traitText: 'Steals 1 life when she wins a trick.' },
  { name: 'Bram the Bulwark',  title: 'Wall of the Harbor Gate',   glyph: '♣', hue: 140, hp: 34, skill: 0.45, bias: 2, trait: 'bulwark',   traitText: 'Starts every round with 5 guard.' },
  { name: 'Sable Vane',        title: 'Poisoner of the Low Court', glyph: '♥', hue: 320, hp: 28, skill: 0.52, bias: 3, trait: 'venom',     traitText: 'Her Void cards poison +1 extra.' },
  { name: 'The Gilt Twins',    title: 'Two Hands, One Ledger',     glyph: '♦', hue: 50,  hp: 32, skill: 0.58, bias: 1, trait: 'giltbane',  traitText: 'Your Gilt healing is halved.' },
  { name: 'Mother Tidewell',   title: 'Keeper of the Ninth Wave',  glyph: '≋', hue: 175, hp: 33, skill: 0.60, bias: 2, trait: 'tideheart', traitText: 'Heals 1 whenever Tide is trump.' },
  { name: 'Caspar Chainwright',title: 'Smith of Linked Suits',     glyph: '⛓', hue: 100, hp: 35, skill: 0.66, bias: 4, trait: 'chainlord', traitText: 'His suit chains grant +1 extra power.' },
  { name: 'The Pale Cartographer',title:'Mapper of Stolen Moons',  glyph: '✦', hue: 250, hp: 34, skill: 0.70, bias: 0, trait: 'eclipseborn',traitText: '+4 power on eclipse tricks.' },
  { name: 'Granny Ashveil',    title: 'Brewer of Slow Venoms',     glyph: '⚗', hue: 80,  hp: 36, skill: 0.74, bias: 3, trait: 'plague',    traitText: 'Poison on you ticks +1 harder.' },
  { name: 'Lord Trumpeter',    title: 'Herald of the Turning Suit',glyph: '♫', hue: 215, hp: 37, skill: 0.78, bias: 1, trait: 'trumpblood',traitText: 'His trump bonus is +3 stronger.' },
  { name: 'The Second Regent', title: 'Who Plays Your Shadow',     glyph: '◑', hue: 195, hp: 39, skill: 0.86, bias: 4, trait: 'mirrorai',  traitText: 'Reads your hand: near-perfect replies.' },
  { name: 'Vespera, Last Dealer',title:'Dealer of the Final Hand',glyph: '☽', hue: 275, hp: 41, skill: 0.90, bias: 0, trait: 'eclipseborn',traitText: '+4 power on eclipse tricks.' },
  { name: 'PENUMBRA, Second Eclipse',title:'The Table, Turning',  glyph: '◐', hue: 10,  hp: 46, skill: 0.97, bias: 0, trait: 'umbra',     traitText: 'Eclipse every 4th trick. +3 eclipse power.' },
];

/* 48 relics: fx codes are read by engine hooks (relicValue). */
const RELICS = [
  { name: 'Crescent Brooch',   icon: '☾', fx: 'maxhp',     v: 6,  text: '+6 max life' },
  { name: 'Corona Ring',       icon: '◎', fx: 'eclipseheal',v: 3, text: 'Win an eclipse trick: heal 3' },
  { name: 'Chainlink Charm',   icon: '⛓', fx: 'chain',     v: 1,  text: 'Suit chains grant +1 power' },
  { name: 'Ember Gloves',      icon: '♨', fx: 'burndraw',  v: 1,  text: 'Burn-to-draw draws +1 card' },
  { name: 'Venom Phial',       icon: '⚗', fx: 'poisonamp', v: 1,  text: 'Your poison ticks +1 harder' },
  { name: 'Thief’s Mooncoin',  icon: '◐', fx: 'stealamp',  v: 2,  text: 'Your steals take +2 life' },
  { name: 'Aegis of Dusk',     icon: '⛨', fx: 'startguard',v: 6,  text: 'Start each round with 6 guard' },
  { name: 'Trumpet of Suits',  icon: '♫', fx: 'trump',     v: 2,  text: 'Your trump bonus is +2 stronger' },
  { name: 'Gilt Chalice',      icon: '♱', fx: 'giltheal',  v: 2,  text: 'Gilt healing +2' },
  { name: 'Underdog Sigil',    icon: '↓', fx: 'lowbonus',  v: 3,  text: 'Cards rank 4 or less: +3 power' },
  { name: 'Sovereign’s Due',   icon: '♚', fx: 'highdmg',   v: 2,  text: 'Winning with rank 10+: +2 damage' },
  { name: 'Second Shadow',     icon: '◑', fx: 'burns',     v: 2,  text: '+2 burns per round' },
  { name: 'Tide Pearl',        icon: '●', fx: 'roundheal', v: 3,  text: 'Heal 3 at each round start' },
  { name: 'Eye of the Table',  icon: '◉', fx: 'hand',      v: 1,  text: '+1 card in hand each round' },
  { name: 'Eclipse Lens',      icon: '◍', fx: 'eclipsepow',v: 4,  text: '+4 power on eclipse tricks' },
  { name: 'Poisoner’s Ledger', icon: '✎', fx: 'voidstack', v: 1,  text: 'Your Void cards poison +1 extra' },
  { name: 'Guardrail Psalm',   icon: '✚', fx: 'guardwin',  v: 2,  text: 'Win a trick: gain 2 guard' },
  { name: 'Moonlit Ledger',    icon: '☰', fx: 'drawwin',   v: 1,  text: 'Win 3 tricks in a row: draw 1' },
  { name: 'Starforged Edge',   icon: '★', fx: 'starpow',   v: 2,  text: 'Star suit cards: +2 power' },
  { name: 'Thorn Mantle',      icon: '✿', fx: 'thornpow',  v: 2,  text: 'Thorn suit cards: +2 power' },
  { name: 'Umbral Anchor',     icon: '⚓', fx: 'antipoison',v: 1,  text: 'Poison on you ticks 1 softer' },
  { name: 'Dealer’s Thumb',    icon: '♟', fx: 'firstpow',  v: 4,  text: 'First trick of a round: +4 power' },
  { name: 'Corona Siphon',     icon: '↯', fx: 'eclipsesteal',v: 2,text: 'Win an eclipse trick: steal 2' },
  { name: 'The Turning Key',   icon: '⚿', fx: 'trumpskip', v: 1,  text: 'Once per round, press T: trump jumps' },
  { name: 'Waxing Brooch',     icon: '☽', fx: 'maxhp',     v: 4,  text: '+4 max life' },
  { name: 'Full Moon Chalice', icon: '○', fx: 'giltheal',  v: 3,  text: 'Gilt healing +3' },
  { name: 'Waning Sigil',      icon: '☾', fx: 'eclipsepow',v: 3,  text: '+3 power on eclipse tricks' },
  { name: 'Corona Crown',      icon: '♛', fx: 'eclipseheal',v: 4, text: 'Win an eclipse trick: heal 4' },
  { name: 'Double Chainlink',  icon: '⛓', fx: 'chain',     v: 2,  text: 'Suit chains grant +2 power' },
  { name: 'Phoenix Gloves',    icon: '♨', fx: 'burndraw',  v: 2,  text: 'Burn-to-draw draws +2 cards' },
  { name: 'Widow’s Phial',     icon: '⚗', fx: 'poisonamp', v: 2,  text: 'Your poison ticks +2 harder' },
  { name: 'Mooncoin Purse',    icon: '◐', fx: 'stealamp',  v: 3,  text: 'Your steals take +3 life' },
  { name: 'Aegis of Dawn',     icon: '⛨', fx: 'startguard',v: 9,  text: 'Start each round with 9 guard' },
  { name: 'Trumpet of Moons',  icon: '♫', fx: 'trump',     v: 3,  text: 'Your trump bonus is +3 stronger' },
  { name: 'Underdog Crown',    icon: '↓', fx: 'lowbonus',  v: 4,  text: 'Cards rank 4 or less: +4 power' },
  { name: 'Sovereign’s Tax',   icon: '♚', fx: 'highdmg',   v: 3,  text: 'Winning with rank 10+: +3 damage' },
  { name: 'Third Shadow',      icon: '◑', fx: 'burns',     v: 3,  text: '+3 burns per round' },
  { name: 'Tide Opal',         icon: '●', fx: 'roundheal', v: 4,  text: 'Heal 4 at each round start' },
  { name: 'Eye of the Dealer', icon: '◉', fx: 'hand',      v: 2,  text: '+2 cards in hand each round' },
  { name: 'Void Ledger',       icon: '✎', fx: 'voidstack', v: 2,  text: 'Your Void cards poison +2 extra' },
  { name: 'Guardrail Hymn',    icon: '✚', fx: 'guardwin',  v: 3,  text: 'Win a trick: gain 3 guard' },
  { name: 'Starforged Aegis',  icon: '★', fx: 'starpow',   v: 3,  text: 'Star suit cards: +3 power' },
  { name: 'Thorn Crown',       icon: '✿', fx: 'thornpow',  v: 3,  text: 'Thorn suit cards: +3 power' },
  { name: 'Umbral Chain',      icon: '⚓', fx: 'antipoison',v: 2,  text: 'Poison on you ticks 2 softer' },
  { name: 'Dealer’s Ring',     icon: '♟', fx: 'firstpow',  v: 6,  text: 'First trick of a round: +6 power' },
  { name: 'Corona Engine',     icon: '↯', fx: 'eclipsesteal',v: 3,text: 'Win an eclipse trick: steal 3' },
  { name: 'Moonlit Abacus',    icon: '☰', fx: 'drawwin',   v: 1,  text: 'Win 3 tricks in a row: draw 1' },
  { name: 'Heart of the Table',icon: '♥', fx: 'maxhp',     v: 10, text: '+10 max life' },
];

/* 36 round events: one is drawn at every round start. fx resolved in engine. */
const EVENTS = [
  { name: 'Blood Moon',        fx: 'bloodmoon', text: 'Trick damage +2 for both sides this round.' },
  { name: 'Still Air',         fx: 'still',     text: 'No poison ticks this round.' },
  { name: 'Golden Hour',       fx: 'golden',    text: 'Gilt healing doubled this round.' },
  { name: 'The Long Night',    fx: 'longnight', text: 'Eclipse every 3rd trick this round.' },
  { name: 'Mercy of Tides',    fx: 'mercy',     text: 'Both sides heal 4.' },
  { name: 'Thorn Bloom',       fx: 'bloom',     text: 'Thorn cards +3 power this round.' },
  { name: 'Starfall',          fx: 'starfall',  text: 'Star cards +3 power this round.' },
  { name: 'Frozen Trump',      fx: 'frozen',    text: 'Trump does not rotate this round.' },
  { name: 'Open Hands',        fx: 'openhands', text: 'Both draw 2 extra cards.' },
  { name: 'Iron Table',        fx: 'iron',      text: 'Both gain 6 guard.' },
  { name: 'Venom Rain',        fx: 'venomrain', text: 'Both sides poisoned 2 stacks.' },
  { name: 'The Dealer Smiles', fx: 'dealer',    text: 'You draw 2, foe draws 1.' },
  { name: 'Umbral Surge',      fx: 'surge',     text: 'Eclipse winners steal 3 this round.' },
  { name: 'Chain Lightning',   fx: 'lightning', text: 'Suit chains grant double power.' },
  { name: 'Quiet Moon',        fx: 'quiet',     text: 'No steals this round.' },
  { name: 'High Stakes',       fx: 'stakes',    text: 'Winning margin damage doubled.' },
  { name: 'Second Dawn',       fx: 'dawn',      text: 'The side with less life heals 6.' },
  { name: 'The Table Turns',   fx: 'turns',     text: 'Trump rotation runs backwards.' },
  { name: 'Crimson Eclipse',   fx: 'bloodmoon', text: 'Trick damage +2 for both sides this round.' },
  { name: 'Glass Stillness',   fx: 'still',     text: 'No poison ticks this round.' },
  { name: 'Gilded Noon',       fx: 'golden',    text: 'Gilt healing doubled this round.' },
  { name: 'The Endless Night', fx: 'longnight', text: 'Eclipse every 3rd trick this round.' },
  { name: 'Harbor Mercy',      fx: 'mercy',     text: 'Both sides heal 4.' },
  { name: 'Thorn Coronation',  fx: 'bloom',     text: 'Thorn cards +3 power this round.' },
  { name: 'Meteor Shower',     fx: 'starfall',  text: 'Star cards +3 power this round.' },
  { name: 'Trump in Amber',    fx: 'frozen',    text: 'Trump does not rotate this round.' },
  { name: 'The Open Ledger',   fx: 'openhands', text: 'Both draw 2 extra cards.' },
  { name: 'Bastion Table',     fx: 'iron',      text: 'Both gain 6 guard.' },
  { name: 'Acid Moonrain',     fx: 'venomrain', text: 'Both sides poisoned 2 stacks.' },
  { name: 'The Dealer Winks',  fx: 'dealer',    text: 'You draw 2, foe draws 1.' },
  { name: 'Penumbral Surge',   fx: 'surge',     text: 'Eclipse winners steal 3 this round.' },
  { name: 'Chain Tempest',     fx: 'lightning', text: 'Suit chains grant double power.' },
  { name: 'The Silent Moon',   fx: 'quiet',     text: 'No steals this round.' },
  { name: 'All-In Moon',       fx: 'stakes',    text: 'Winning margin damage doubled.' },
  { name: 'Third Dawn',        fx: 'dawn',      text: 'The side with less life heals 6.' },
  { name: 'The Table Revolts', fx: 'turns',     text: 'Trump rotation runs backwards.' },
];
