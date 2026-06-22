// Button click animation — single delegated listener
document.addEventListener('click', e => {
  const btn = e.target.closest('.btn-main, .btn-action');
  if (!btn || btn.disabled) return;
  btn.classList.remove('btn-clicked');
  void btn.offsetWidth;
  btn.classList.add('btn-clicked');
  btn.addEventListener('animationend', () => btn.classList.remove('btn-clicked'), { once: true });
});

const PLAYER_COLORS = ['#e74c3c','#3498db','#2ecc71','#f39c12','#9b59b6','#1abc9c'];
const STARTING_BALANCE = 1500;
const PASS_START_BONUS  = 300;
const PRISON_ESCAPE_COST = 200;
const PRISON_MAX_TURNS   = 3;

let G = null; // global game state

// ── SETUP SCREEN ──────────────────────────────────────────────
const playerCountSel = document.getElementById('player-count');
const playerNamesDiv = document.getElementById('player-names');

function buildNameInputs() {
  const n = parseInt(playerCountSel.value);
  playerNamesDiv.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const label = document.createElement('label');
    label.textContent = `Player ${i + 1} Name:`;
    const input = document.createElement('input');
    input.type = 'text';
    input.id = `pname-${i}`;
    input.value = `Player ${i + 1}`;
    playerNamesDiv.appendChild(label);
    playerNamesDiv.appendChild(input);
  }
}

playerCountSel.addEventListener('change', buildNameInputs);
buildNameInputs();

document.getElementById('btn-start-game').addEventListener('click', startGame);

function startGame() {
  const n = parseInt(playerCountSel.value);
  const players = [];
  for (let i = 0; i < n; i++) {
    const nameEl = document.getElementById(`pname-${i}`);
    players.push({
      id: i,
      name: nameEl ? nameEl.value.trim() || `Player ${i + 1}` : `Player ${i + 1}`,
      color: PLAYER_COLORS[i],
      balance: STARTING_BALANCE,
      position: 0,
      inPrison: false,
      prisonTurns: 0,
      doublesCount: 0,
      heldCards: [],
      smearCampaignActive: false,
      insiderTradingActive: false,
      taxReturnActive: false,
      goldenActive: false,
    });
  }

  // Pick 3 random festival streets
  const streets = TILES.filter(t => t.type === 'street');
  const festival = [];
  const shuffled = [...streets].sort(() => Math.random() - 0.5);
  shuffled.slice(0, 3).forEach(t => festival.push(t.pos));

  G = {
    players,
    currentPlayerId: 0,
    ownership: {},       // pos -> { playerId, upgradeLevel }
    festivalStreets: festival,
    championshipStreets: {},  // pos -> multiplier
    recessionTurns: 0,
    rolled: false,
    pendingAction: null, // 'buy' | 'chance' | 'prison' | null
    chanceCardPending: null,
    doublesBuffer: null,
  };

  document.getElementById('screen-setup').classList.remove('active');
  document.getElementById('screen-game').classList.add('active');

  buildBoard(G);
  renderPlayerList(G);
  startTurn();
}

// ── TURN FLOW ─────────────────────────────────────────────────
function currentPlayer() {
  return G.players.find(p => p.id === G.currentPlayerId);
}

function startTurn() {
  G.rolled = false;
  G.pendingAction = null;
  const p = currentPlayer();
  document.getElementById('turn-info').textContent = `${p.name}'s Turn`;
  const label = document.getElementById('board-turn-label');
  if (label) { label.textContent = `${p.name}'s Turn`; label.style.color = p.color; }
  const btnRoll = document.getElementById('btn-roll');
  btnRoll.disabled = false;
  btnRoll.style.display = '';
  btnRoll.style.opacity = '';
  document.getElementById('action-area').style.display = 'none';
  setPrompt('');
  renderPlayerList(G);
}

function advanceTurn() {
  if (G.recessionTurns > 0) G.recessionTurns--;
  const idx = G.players.findIndex(p => p.id === G.currentPlayerId);
  const next = (idx + 1) % G.players.length;
  G.currentPlayerId = G.players[next].id;
  startTurn();
}

// ── DICE ──────────────────────────────────────────────────────
document.getElementById('btn-roll').addEventListener('click', onRoll);

function rollDice() {
  return [Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1];
}

async function onRoll() {
  if (G.rolled) return;
  const p = currentPlayer();
  const [d1, d2] = rollDice();
  const total = d1 + d2;
  const doubles = d1 === d2;

  const btnRoll = document.getElementById('btn-roll');
  btnRoll.disabled = true;
  btnRoll.classList.add('btn-fade-out');
  btnRoll.addEventListener('animationend', () => {
    btnRoll.style.display = 'none';
    btnRoll.classList.remove('btn-fade-out');
  }, { once: true });

  document.getElementById('die1').textContent = d1;
  document.getElementById('die2').textContent = d2;

  if (doubles) {
    p.doublesCount++;
    if (p.doublesCount >= 3) {
      logEvent(`${p.name} rolled doubles 3 times — sent to Prison!`);
      sendToPrison(p);
      G.rolled = true;
      setTimeout(advanceTurn, 1200);
      return;
    }
  } else {
    p.doublesCount = 0;
  }

  logEvent(`${p.name} rolled ${d1}+${d2}=${total}${doubles ? ' (doubles!)' : ''}`);

  // Prison logic
  if (p.inPrison) {
    if (doubles) {
      p.inPrison = false;
      p.prisonTurns = 0;
      logEvent(`${p.name} rolled doubles and escaped Prison!`);
    } else {
      p.prisonTurns--;
      if (p.prisonTurns <= 0) {
        p.inPrison = false;
        logEvent(`${p.name} served their time and left Prison.`);
      } else {
        logEvent(`${p.name} is stuck in Prison (${p.prisonTurns} turns left).`);
        G.rolled = true;
        renderPlayerList(G);
        setTimeout(advanceTurn, 1200);
        return;
      }
    }
  }

  await movePlayer(p, total, doubles);
}

// ── MOVEMENT ─────────────────────────────────────────────────
const HOP_DELAY = 160; // ms per tile

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

async function movePlayer(player, steps, doubles) {
  G.rolled = true;

  for (let step = 1; step <= steps; step++) {
    player.position = (player.position + 1) % BOARD_SIZE;

    // Passing (not landing on) Start
    if (player.position === 0 && step < steps) {
      player.balance += PASS_START_BONUS;
      logEvent(`${player.name} passed Start — +$${PASS_START_BONUS}!`);
      renderPlayerList(G);
    }

    renderTokens(G);
    hopTile(player.position);
    await delay(HOP_DELAY);
  }

  landOnTile(player, TILES[player.position], doubles);
}

// ── TILE LANDING ──────────────────────────────────────────────
function landOnTile(player, tile, doubles) {
  logEvent(`${player.name} landed on ${tile.name}`);

  switch (tile.type) {
    case 'corner':   handleCorner(player, tile, doubles);   break;
    case 'street':   handleStreet(player, tile);            break;
    case 'chance':   handleChance(player);                  break;
    case 'tax':      handleTax(player);                     break;
  }
}

function handleCorner(player, tile, doubles) {
  switch (tile.effect) {
    case 'start':
      player.balance += tile.cost || 0;
      setPrompt('Landed on Start — pick a free street upgrade!');
      logEvent(`${player.name} landed on Start — free street upgrade available!`);
      endMoveOrDoubles(player, doubles);
      break;

    case 'prison':
      setPrompt('Just visiting Lost Island. No penalty.');
      logEvent(`${player.name} is just visiting Lost Island.`);
      endMoveOrDoubles(player, doubles);
      break;

    case 'championship':
      setPrompt('World Championship! A street\'s rent gets boosted.');
      logEvent(`${player.name} landed on World Championship!`);
      endMoveOrDoubles(player, doubles);
      break;

    case 'worldtour':
      setPrompt('World Tour! Choose any tile to land on next turn.');
      logEvent(`${player.name} landed on World Tour — choose any tile next turn!`);
      endMoveOrDoubles(player, doubles);
      break;
  }
}

function handleStreet(player, tile) {
  const own = G.ownership[tile.pos];

  if (!own) {
    showBuyOption(player, tile);
  } else if (own.playerId === player.id) {
    showUpgradeOption(player, tile, own);
  } else {
    const owner = G.players.find(p => p.id === own.playerId);
    const rent = calcRent(tile, own);
    if (player.balance < rent) {
      setPrompt(`You can't afford $${rent} rent on ${tile.name} — going to Prison!`);
    } else {
      setPrompt(`${owner.name} owns ${tile.name} — you owe $${rent} rent!`);
    }
    chargeRent(player, owner, rent, tile.name);
    endMoveOrDoubles(player, false);
  }
}

function calcRent(tile, own) {
  let rent = tile.rent;

  // Festival street ×1.5
  if (G.festivalStreets.includes(tile.pos)) rent = Math.round(rent * 1.5);

  // Championship multiplier
  if (G.championshipStreets[tile.pos]) rent = Math.round(rent * G.championshipStreets[tile.pos]);

  // Recession
  if (G.recessionTurns > 0) rent = Math.round(rent * 0.5);

  // Upgrade multiplier
  rent = Math.round(rent * UPGRADE_MULTIPLIERS[own.upgradeLevel || 0]);

  return rent;
}

function chargeRent(payer, receiver, amount, streetName) {
  if (payer.balance < amount) {
    // Negative balance → prison
    const debt = amount - payer.balance;
    payer.balance = -debt;
    logEvent(`${payer.name} can't afford $${amount} rent on ${streetName} — sent to Prison with $${payer.balance} debt!`);
    sendToPrison(payer);
    receiver.balance += amount; // receiver still gets paid from bank in spirit
  } else {
    payer.balance -= amount;
    receiver.balance += amount;
    logEvent(`${payer.name} paid $${amount} rent to ${receiver.name} (${streetName}).`);
  }
  renderPlayerList(G);
}

function sendToPrison(player) {
  player.position = 8; // Prison tile pos
  player.inPrison = true;
  player.prisonTurns = PRISON_MAX_TURNS;
  renderTokens(G);
  renderPlayerList(G);
}

function handleChance(player) {
  const deck = [...CHANCE_DECK];
  const card = deck[Math.floor(Math.random() * deck.length)];
  G.chanceCardPending = { card, player };
  setPrompt('Chance! Draw a card...');
  showChanceCard(card);
}

function handleTax(player) {
  if (player.taxReturnActive) {
    player.taxReturnActive = false;
    const refund = Math.round(calcNetWorth(player, G) * 0.2);
    player.balance += refund;
    setPrompt(`Tax Return! You receive $${refund} instead of paying.`);
    logEvent(`${player.name}'s Tax Return triggered — received $${refund}!`);
    renderPlayerList(G);
    endMoveOrDoubles(player, false);
    return;
  }
  const tax = Math.round(calcNetWorth(player, G) * 0.2);
  player.balance -= tax;
  setPrompt(`Tax! You pay $${tax} (20% of net worth).`);
  logEvent(`${player.name} paid $${tax} tax (20% of net worth).`);
  renderPlayerList(G);
  endMoveOrDoubles(player, false);
}

// ── BUY / UPGRADE UI ─────────────────────────────────────────
function showBuyOption(player, tile) {
  let cost = tile.cost;
  if (player.smearCampaignActive) { cost *= 2; player.smearCampaignActive = false; }

  const canAfford = player.balance >= cost;
  let blocked = false;

  if (tile.group === 0) {
    blocked = Object.entries(G.ownership).some(([pos, own]) =>
      TILES[pos]?.group === 0 && own.playerId !== player.id
    );
  }

  if (blocked) {
    setPrompt(`${tile.name} can't be purchased — another player owns a Group 0 property.`);
  } else if (!canAfford) {
    setPrompt(`Can't afford ${tile.name} — costs $${cost}, you only have $${player.balance}.`);
  } else {
    setPrompt(`Buy ${tile.name} for $${cost}?`);
  }

  const actionArea = document.getElementById('action-area');
  const btnBuy = document.getElementById('btn-buy');
  btnBuy.style.display = (!canAfford || blocked) ? 'none' : '';
  document.getElementById('buy-price').textContent = cost;
  actionArea.style.display = 'flex';
  G.pendingAction = { type: 'buy', player, tile, cost };
}

function showUpgradeOption(player, tile, own) {
  if ((own.upgradeLevel || 0) >= 4) {
    setPrompt(`${tile.name} is already fully upgraded!`);
    logEvent(`${tile.name} is fully upgraded.`);
    endMoveOrDoubles(player, false);
    return;
  }
  const nextLevel = (own.upgradeLevel || 0) + 1;
  const upgradeCost = Math.round(tile.cost * UPGRADE_COST_FACTORS[nextLevel - 1]);
  const canAfford = player.balance >= upgradeCost;

  setPrompt(canAfford
    ? `Upgrade ${tile.name} to Level ${nextLevel} for $${upgradeCost}?`
    : `Can't afford upgrade to Level ${nextLevel} — costs $${upgradeCost}, you have $${player.balance}.`
  );

  const actionArea = document.getElementById('action-area');
  const btnUpgrade = document.getElementById('btn-upgrade');
  btnUpgrade.textContent = `UPGRADE LVL ${nextLevel} ($${upgradeCost})`;
  btnUpgrade.disabled = !canAfford;
  document.getElementById('btn-buy').style.display = 'none';
  actionArea.style.display = 'flex';
  G.pendingAction = { type: 'upgrade', player, tile, own, upgradeCost, nextLevel };
}

document.getElementById('btn-buy').addEventListener('click', () => {
  if (!G.pendingAction || G.pendingAction.type !== 'buy') return;
  const { player, tile, cost } = G.pendingAction;
  player.balance -= cost;
  G.ownership[tile.pos] = { playerId: player.id, upgradeLevel: 0 };
  logEvent(`${player.name} bought ${tile.name} for $${cost}.`);
  renderOwnership(G);
  renderPlayerList(G);
  showUpgradeOption(player, tile, G.ownership[tile.pos]);
});

document.getElementById('btn-upgrade').addEventListener('click', () => {
  if (!G.pendingAction || G.pendingAction.type !== 'upgrade') return;
  const { player, tile, own, upgradeCost, nextLevel } = G.pendingAction;
  player.balance -= upgradeCost;
  own.upgradeLevel = nextLevel;
  logEvent(`${player.name} upgraded ${tile.name} to Level ${nextLevel} for $${upgradeCost}.`);
  renderOwnership(G);
  renderPlayerList(G);
  document.getElementById('action-area').style.display = 'none';
  endMoveOrDoubles(player, false);
});

document.getElementById('btn-skip').addEventListener('click', () => {
  document.getElementById('action-area').style.display = 'none';
  if (G.pendingAction) endMoveOrDoubles(G.pendingAction.player, false);
  G.pendingAction = null;
});

// ── CHANCE CARD RESOLUTION ─────────────────────────────────────
document.getElementById('btn-chance-ok').addEventListener('click', () => {
  hideModal('modal-chance');
  if (!G.chanceCardPending) return;
  const { card, player } = G.chanceCardPending;
  resolveChanceCard(card, player);
  G.chanceCardPending = null;
});

function resolveChanceCard(card, player) {
  switch (card.id) {
    case 'escape':
      player.inPrison = false;
      player.prisonTurns = 0;
      logEvent(`${player.name} used Escape — freed from Prison!`);
      break;
    case 'beach':
      player.balance += 150;
      logEvent(`${player.name} collected $150 from Beach card.`);
      break;
    case 'collect_all':
      G.players.forEach(p => {
        if (p.id !== player.id) { p.balance -= 50; player.balance += 50; }
      });
      logEvent(`${player.name} collected $50 from each player.`);
      break;
    case 'extra_turn':
      G.rolled = false;
      document.getElementById('btn-roll').disabled = false;
      logEvent(`${player.name} gets an extra turn!`);
      renderPlayerList(G);
      return; // skip advanceTurn
    case 'insider_trading':
      player.insiderTradingActive = true;
      player.heldCards.push(card);
      logEvent(`${player.name} holds Insider Trading card.`);
      break;
    case 'golden':
      player.goldenActive = true;
      player.heldCards.push(card);
      logEvent(`${player.name} holds Golden card.`);
      break;
    case 'bailout':
      player.heldCards.push(card);
      logEvent(`${player.name} holds Bailout card.`);
      break;
    case 'tax_return':
      player.taxReturnActive = true;
      logEvent(`${player.name} holds Tax Return card.`);
      break;
    case 'dice_reroll':
      G.rolled = false;
      document.getElementById('btn-roll').disabled = false;
      logEvent(`${player.name} uses Dice Reroll!`);
      renderPlayerList(G);
      return;
    case 'move_champ':
      player.position = 16;
      renderTokens(G);
      logEvent(`${player.name} moved to World Championship tile.`);
      break;
    case 'recession':
      G.recessionTurns = 2;
      logEvent(`RECESSION! All rents halved for 2 rounds.`);
      break;
    case 'audit': {
      const richest = [...G.players].sort((a,b) => calcNetWorth(b,G) - calcNetWorth(a,G))[0];
      const fine = Math.round(calcNetWorth(richest, G) * 0.15);
      richest.balance -= fine;
      logEvent(`Audit! ${richest.name} paid $${fine} (15% of assets).`);
      break;
    }
    case 'smear_campaign':
      // Apply to a random opponent for now (TODO: player selection UI)
      {
        const opponents = G.players.filter(p => p.id !== player.id);
        if (opponents.length) {
          const target = opponents[Math.floor(Math.random() * opponents.length)];
          target.smearCampaignActive = true;
          logEvent(`${player.name}'s Smear Campaign targets ${target.name} — their next purchase costs double!`);
        }
      }
      break;
    case 'lost_island':
      sendToPrison(player);
      logEvent(`${player.name} is sent to Lost Island by a Chance card!`);
      break;
    case 'fraud': {
      const opponents = G.players.filter(p => p.id !== player.id);
      if (opponents.length) {
        const target = opponents[Math.floor(Math.random() * opponents.length)];
        sendToPrison(target);
        logEvent(`${player.name} played Fraud — ${target.name} is sent to Prison!`);
      }
      break;
    }
    case 'pay_all':
      G.players.forEach(p => {
        if (p.id !== player.id) { player.balance -= 50; p.balance += 50; }
      });
      logEvent(`${player.name} paid $50 to each player.`);
      break;
    case 'underground_party': {
      const streets = TILES.filter(t => t.type === 'street');
      const pick = streets[Math.floor(Math.random() * streets.length)];
      if (!G.festivalStreets.includes(pick.pos)) G.festivalStreets.push(pick.pos);
      logEvent(`Underground Party! ${pick.name} is now a Festival Street (rent ×1.5).`);
      renderOwnership(G);
      break;
    }
    default:
      logEvent(`${player.name} drew "${card.name}" — effect pending full implementation.`);
  }
  renderPlayerList(G);
  endMoveOrDoubles(player, false);
}

// ── MODAL: GENERIC ────────────────────────────────────────────
document.getElementById('btn-msg-ok').addEventListener('click', () => hideModal('modal-msg'));

// ── DOUBLES RE-ROLL ───────────────────────────────────────────
function endMoveOrDoubles(player, doubles) {
  if (doubles && !player.inPrison) {
    logEvent(`${player.name} rolled doubles — rolls again!`);
    G.rolled = false;
    const btnRoll = document.getElementById('btn-roll');
    btnRoll.disabled = false;
    btnRoll.style.display = '';
    btnRoll.style.opacity = '';
    document.getElementById('action-area').style.display = 'none';
    setPrompt('Doubles! Roll again.');
    renderPlayerList(G);
  } else {
    setTimeout(advanceTurn, 600);
  }
}

// ── WIN CONDITION CHECK ───────────────────────────────────────
function checkWinConditions() {
  // 1. Last solvent
  const solvent = G.players.filter(p => p.balance >= 0);
  if (solvent.length === 1) {
    showMessage(`🏆 ${solvent[0].name} wins — Last Solvent!`);
    return true;
  }

  // 2. Property Monopoly — own all streets in any 3 groups
  for (const player of G.players) {
    const groupsOwned = new Set();
    Object.entries(G.ownership).forEach(([pos, own]) => {
      if (own.playerId !== player.id) return;
      const tile = TILES[pos];
      if (tile?.group > 0) {
        const groupTiles = TILES.filter(t => t.group === tile.group);
        const ownsAll = groupTiles.every(t => G.ownership[t.pos]?.playerId === player.id);
        if (ownsAll) groupsOwned.add(tile.group);
      }
    });
    if (groupsOwned.size >= 3) {
      showMessage(`🏆 ${player.name} wins — Property Monopoly (3 full groups)!`);
      return true;
    }
  }

  // 3. Total Domination — own all streets on the same lane
  const lanes = [
    [1,2,3,4,5,6,7],     // Lane 1
    [9,10,11,13,14,15],  // Lane 2 (streets only)
    [17,18,19,21,22,23], // Lane 3
    [25,26,27,29,31],    // Lane 4 (Street 23 removed; no pos 28 Chance or pos 30 Tax)
  ];
  for (const player of G.players) {
    for (const lane of lanes) {
      const ownsLane = lane.every(pos => G.ownership[pos]?.playerId === player.id);
      if (ownsLane) {
        showMessage(`🏆 ${player.name} wins — Total Domination!`);
        return true;
      }
    }
  }

  return false;
}
