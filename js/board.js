// Clockwise layout on a 9×9 grid (all 4 lanes now have 7 tiles between corners):
//   Start(0) bottom-left → Lane 1 RIGHT along bottom → Prison(8) bottom-right
//   → Lane 2 UP right col → WorldChamp(16) top-right
//   → Lane 3 LEFT along top → WorldTour(24) top-left
//   → Lane 4 DOWN left col → back to Start
function tileGridPos(pos) {
  if (pos === 0)  return [1, 9];               // Start: bottom-left
  if (pos <= 7)   return [pos + 1, 9];         // Lane 1 right: cols 2→8
  if (pos === 8)  return [9, 9];               // Prison: bottom-right
  if (pos <= 15)  return [9, 9 - (pos - 8)];  // Lane 2 up: rows 8→2
  if (pos === 16) return [9, 1];               // World Champ: top-right
  if (pos <= 23)  return [9 - (pos - 16), 1]; // Lane 3 left: cols 8→2
  if (pos === 24) return [1, 1];               // World Tour: top-left
  return [1, 2 + (pos - 25)];                 // Lane 4 down: rows 2→8
}

function tileLane(pos) {
  if (pos >= 1  && pos <= 7)  return 'lane-bottom';
  if (pos >= 9  && pos <= 15) return 'lane-right';
  if (pos >= 17 && pos <= 23) return 'lane-top';
  if (pos >= 25 && pos <= 31) return 'lane-left';
  return 'lane-corner';
}

function buildBoard(gameState) {
  const boardEl = document.getElementById('board');
  boardEl.innerHTML = '';

  // Center label
  const center = document.createElement('div');
  center.id = 'board-center';
  center.style.gridColumn = '2 / 9';
  center.style.gridRow = '2 / 9';
  center.innerHTML = '';
  boardEl.appendChild(center);

  TILES.forEach(tile => {
    const [col, row] = tileGridPos(tile.pos);
    const el = document.createElement('div');
    el.className = 'tile tile-' + tile.type;
    el.id = 'tile-' + tile.pos;
    el.style.gridColumn = col;
    el.style.gridRow = row;

    el.classList.add(tileLane(tile.pos));

    // Color bar for streets
    if (tile.type === 'street') {
      const bar = document.createElement('div');
      bar.className = 'tile-group-bar';
      bar.style.background = GROUP_COLORS[tile.group] || '#ccc';
      el.appendChild(bar);

      const festStar = document.createElement('div');
      festStar.className = 'tile-festival-star';
      festStar.textContent = '★';
      el.appendChild(festStar);
    }

    const nameEl = document.createElement('div');
    nameEl.className = 'tile-name';
    nameEl.textContent = tile.name;
    el.appendChild(nameEl);

    if (tile.type === 'street') {
      const rentEl = document.createElement('div');
      rentEl.className = 'tile-rent';
      rentEl.textContent = '$' + tile.cost;
      el.appendChild(rentEl);
    }

    // Token container
    const tokensEl = document.createElement('div');
    tokensEl.className = 'tile-tokens';
    tokensEl.id = 'tokens-' + tile.pos;
    el.appendChild(tokensEl);

    boardEl.appendChild(el);
  });

  renderTokens(gameState);
  renderOwnership(gameState);
}

function renderTokens(gameState) {
  document.querySelectorAll('.tile-tokens').forEach(el => el.innerHTML = '');

  gameState.players.forEach((p, idx) => {
    const container = document.getElementById('tokens-' + p.position);
    if (!container) return;
    const dot = document.createElement('div');
    dot.className = 'tile-token token-shape-' + idx;
    if (p.id === gameState.currentPlayerId) dot.classList.add('active-token');
    dot.style.background = p.color;
    dot.title = p.name;
    container.appendChild(dot);
  });
}

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function renderOwnership(gameState) {
  TILES.forEach(tile => {
    if (tile.type !== 'street') return;
    const el = document.getElementById('tile-' + tile.pos);
    if (!el) return;

    const ownership = gameState.ownership[tile.pos];
    const priceEl = el.querySelector('.tile-rent');
    const festStar = el.querySelector('.tile-festival-star');

    el.classList.remove('owned', 'festival');
    el.style.outline = 'none';
    el.style.background = '';
    if (festStar) festStar.style.display = 'none';

    if (priceEl) {
      priceEl.textContent = '$' + tile.cost;
      priceEl.style.color = '';
      priceEl.style.background = '';
    }

    if (ownership) {
      el.classList.add('owned');
      const owner = gameState.players.find(p => p.id === ownership.playerId);
      if (owner) {
        el.style.outline = '2px solid ' + owner.color;
        el.style.background = hexToRgba(owner.color, 0.22);

        if (priceEl) {
          const rent = Math.round(tile.rent * UPGRADE_MULTIPLIERS[ownership.upgradeLevel || 0]);
          priceEl.textContent = '$' + rent + '/turn';
          priceEl.style.color = '#fff';
          priceEl.style.background = owner.color;
        }
      }
    }

    if (gameState.festivalStreets && gameState.festivalStreets.includes(tile.pos)) {
      el.classList.add('festival');
      if (festStar) festStar.style.display = 'block';
    }
  });
}

function renderPlayerList(gameState) {
  const list = document.getElementById('player-list');
  list.innerHTML = '';
  gameState.players.forEach((p, idx) => {
    const card = document.createElement('div');
    card.className = 'player-card' + (p.id === gameState.currentPlayerId ? ' active-player' : '');
    card.id = 'pcard-' + p.id;

    card.innerHTML = `
      <div class="player-name"><span class="player-token token-shape-${idx}" style="background:${p.color}"></span>${p.name}</div>
      ${p.inPrison ? `<div class="player-prison">&#x26D3; In Prison (${p.prisonTurns} turns left)</div>` : ''}
    `;
    list.appendChild(card);
  });
  renderPlayerBar(gameState);
}

function renderPlayerBar(gameState) {
  const bar = document.getElementById('player-bar');
  if (!bar) return;
  bar.innerHTML = '';
  gameState.players.forEach((p, idx) => {
    const net = calcNetWorth(p, gameState);
    const isActive = p.id === gameState.currentPlayerId;
    const card = document.createElement('div');
    card.className = 'pbar-card' + (isActive ? ' pbar-active' : '');

    const dot = `<span class="player-token token-shape-${idx}" style="background:${p.color}"></span>`;
    card.innerHTML = `
      <div class="pbar-header">${dot}<span class="pbar-name">${p.name}</span></div>
      <div class="pbar-balance">$${p.balance.toLocaleString()}</div>
      <div class="pbar-networth">NW $${net.toLocaleString()}</div>
      ${p.inPrison ? `<div class="pbar-prison">&#x26D3; Prison (${p.prisonTurns})</div>` : ''}
    `;
    bar.appendChild(card);
  });
}

function calcNetWorth(player, gameState) {
  let worth = player.balance;
  Object.entries(gameState.ownership).forEach(([pos, own]) => {
    if (own.playerId !== player.id) return;
    const tile = TILES[pos];
    if (!tile) return;
    worth += tile.cost;
    worth += (own.upgradeLevel || 0) * tile.cost * 0.5;
  });
  return worth;
}

function hopTile(pos) {
  const el = document.getElementById('tile-' + pos);
  if (!el) return;
  el.classList.remove('tile-hop');
  void el.offsetWidth; // force reflow to restart animation
  el.classList.add('tile-hop');
  el.addEventListener('animationend', () => el.classList.remove('tile-hop'), { once: true });
}

function logEvent(text) {
  const log = document.getElementById('event-log');
  const entry = document.createElement('div');
  entry.className = 'log-entry';
  entry.textContent = text;
  log.appendChild(entry);
  log.scrollTop = log.scrollHeight;

  const msg = document.getElementById('board-log-msg');
  if (msg) msg.textContent = text;
}

// Sets the board-center prompt without adding to the log
function setPrompt(text) {
  const msg = document.getElementById('board-log-msg');
  if (msg) msg.textContent = text;
}

function showModal(id) { document.getElementById(id).style.display = 'flex'; }
function hideModal(id) { document.getElementById(id).style.display = 'none'; }

function showMessage(text) {
  document.getElementById('modal-msg-text').textContent = text;
  showModal('modal-msg');
}

function showChanceCard(card) {
  document.getElementById('chance-card-name').textContent = card.name;
  document.getElementById('chance-card-desc').textContent = card.desc;
  showModal('modal-chance');
}
