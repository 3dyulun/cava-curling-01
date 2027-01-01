// ui.js — bilingual HUD and system screens: score card (End / Hammer /
// Score / Sweep), AI difficulty and shot-call menu, results scoreboard.

export const GAME_TITLE = 'Cava Sake Town Curling — 8 Ends, AI Skip, Sweep Physics, Smash Stone';

const el = (id) => document.getElementById(id);

export function teamName(team) {
  return team === 'cat' ? 'Cava Cat 貓隊' : 'Shark 鯊魚隊';
}

export function renderScoreHud(state) {
  el('scoreHud').innerHTML =
    `<div class="scoreLine"><span>End 第 ${state.end} 局 / ${state.maxEnds}</span>` +
    `<span class="hammer">Hammer 後手：${teamName(state.hammer)}</span></div>` +
    `<div class="scoreLine big"><span class="cat">Score 比分　Cava Cat 貓隊 ${state.score.cat}</span>` +
    `<span class="shark">Shark 鯊魚隊 ${state.score.shark}</span></div>` +
    `<div class="scoreLine"><span>Stones 石：Cat ${state.thrown.cat}/${state.stonesPerTeam} · Shark ${state.thrown.shark}/${state.stonesPerTeam}</span>` +
    `<span class="smashState">Smash 破壞壺：${state.smashArmed ? 'ARMED 已上膛' : state.smashUsed ? 'USED 已用' : 'READY 可用（once 一次）'}</span></div>`;
  renderSmashButton(state);
}

export function setBilingualMessage(english, chinese) {
  el('msgText').innerHTML = `<b>${english}</b><br>${chinese}`;
}

export function updatePowerBar(power) {
  el('powerFill').style.width = `${Math.round(power * 100)}%`;
  el('powerLabel').textContent = `Power 力度 ${Math.round(power * 100)}%`;
}

export function renderSmashButton(state) {
  const btn = el('smashBtn');
  btn.classList.toggle('armed', state.smashArmed);
  btn.classList.toggle('used', state.smashUsed && !state.smashArmed);
  btn.textContent = state.smashArmed
    ? `SMASH ARMED 破壞壺已上膛 ${Math.round(state.smashCharge * 100)}%`
    : state.smashUsed ? 'Smash Used 破壞壺已用' : 'Hold: Smash Stone 按住儲力破壞壺';
  el('chargeWrap').style.display = (state.charging || state.smashArmed) ? 'block' : 'none';
  el('chargeFill').style.width = `${Math.round(state.smashCharge * 100)}%`;
}

export function setSweepIndicator(sweeping) {
  el('sweepBtn').classList.toggle('active', sweeping);
  el('sweepBtn').textContent = sweeping ? 'SWEEPING! 掃冰中！' : 'Hold: Sweep 按住掃冰';
}

export function showBanner(text, sticky = false) {
  const banner = el('banner');
  banner.textContent = text;
  banner.style.display = 'block';
  if (!sticky) setTimeout(() => { banner.style.display = 'none'; }, 1600);
}
export function hideBanner() {
  el('banner').style.display = 'none';
}

// ---- menu screen: AI difficulty, shot calls, match rules -------------------
export function showMenuScreen(state) {
  el('menuScreen').style.display = 'flex';
  el('resultsScreen').style.display = 'none';
  document.querySelectorAll('[data-difficulty]').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.difficulty === state.difficulty);
  });
}
export function hideMenuScreen() {
  el('menuScreen').style.display = 'none';
}

// ---- results screen: end-by-end scoreboard ----------------------------------
export function renderResultsScoreboard(state) {
  const ends = [...state.endScores];
  while (ends.length < 8) ends.push({ cat: 0, shark: 0 });
  const head = ends.map((_, i) => `<th>${i + 1}</th>`).join('');
  const row = (team) => ends.map((e) => `<td>${e[team] || '–'}</td>`).join('');
  el('resultsTable').innerHTML =
    `<table><tr><th>Team 隊伍</th>${head}<th>Total 總分</th></tr>` +
    `<tr class="cat"><td>Cava Cat 貓隊</td>${row('cat')}<td class="total">${state.score.cat}</td></tr>` +
    `<tr class="shark"><td>Shark 鯊魚隊</td>${row('shark')}<td class="total">${state.score.shark}</td></tr></table>`;
  const winner = state.score.cat === state.score.shark
    ? 'Draw! 打和，酒藏之夜未分勝負'
    : state.score.cat > state.score.shark
      ? 'Cava Cat wins! 貓隊贏，今晚開酒慶祝'
      : 'Shark wins! 鯊魚隊贏，下次再戰';
  el('resultsWinner').textContent = winner;
}
export function showResultsScreen(state) {
  renderResultsScoreboard(state);
  el('resultsScreen').style.display = 'flex';
  el('menuScreen').style.display = 'none';
}
export function hideResultsScreen() {
  el('resultsScreen').style.display = 'none';
}
export function hideOverlays() {
  hideMenuScreen();
  hideResultsScreen();
}
