// main.js — Cava Sake Town Curling: 8 Ends, AI Skip, Sweep Physics, Smash Stone.
// Game flow, input, broadcast camera and screenshot staging screens
// (?screen=cover / aim / smash / menu / results).

import * as THREE from 'three';
import { SHEET, stepStonePhysics, anyStoneMoving, scoreEndPoints, stoneSpeed } from './physics.js';
import { planAiThrow, SHOT_CALLS } from './ai.js';
import {
  createRendererAndScene, buildIceSheet, buildHouseRings, buildSakeTown,
  makeStoneMesh, addSmashGlow, createBrushTrail, createSweepParticles,
  createSmashBurst, createBroom, createAimGuide,
} from './render.js';
import {
  renderScoreHud, setBilingualMessage, updatePowerBar, renderSmashButton,
  setSweepIndicator, showBanner, hideBanner, showMenuScreen, hideMenuScreen,
  showResultsScreen, hideResultsScreen, hideOverlays, teamName,
} from './ui.js';
import { ensureAudioContext, playStoneClack, playSweepSound, playSmashBoom, playUiClick } from './audio.js';

window.addEventListener('error', (e) => { document.title = 'ERROR: ' + e.message; });

const { renderer, scene, camera } = createRendererAndScene(document.getElementById('scene'));
buildIceSheet(scene);
buildHouseRings(scene);
buildSakeTown(scene);
const brushTrail = createBrushTrail(scene);
const sweepFx = createSweepParticles(scene);
const smashFx = createSmashBurst(scene);
const aimGuide = createAimGuide(scene);
const brooms = [createBroom(scene, 'cat'), createBroom(scene, 'cat')];
brooms.forEach((b) => { b.visible = false; });

// Match state: 8 ends, 8 stones per team per end, hammer to the team
// that did not score in the previous end.
const state = {
  end: 1, maxEnds: 8, stonesPerTeam: 8,
  score: { cat: 0, shark: 0 }, endScores: [],
  hammer: 'shark', turn: 'cat',
  thrown: { cat: 0, shark: 0 }, stones: [],
  aiming: false, aimAngle: 0.03, power: 0.72, curl: 1,
  sweeping: false, over: false, started: false,
  difficulty: 'hard',
  smashUsed: false, smashArmed: false, smashCharge: 0, charging: false,
};
window.__gameState = state;

let movingStone = null;
let throwSettleTimer = 0;
let shake = 0;
let slowmoUntil = 0;
let sweepSoundAt = 0;
const trailPoints = [];

// Broadcast camera presets: close top-down house view fills the frame with
// ice, aim view shows hack to house, follow tracks the thrown stone.
const CAMERAS = {
  house: { pos: new THREE.Vector3(0, 18.5, -0.5), look: new THREE.Vector3(0, 0, -13.8) },
  aim: { pos: new THREE.Vector3(0, 25, 17.5), look: new THREE.Vector3(0, 0, -5) },
};
let cameraMode = 'house';
const camPos = CAMERAS.house.pos.clone();
const camLook = CAMERAS.house.look.clone();

function updateCamera(dt, t) {
  let wantPos = CAMERAS.house.pos;
  let wantLook = CAMERAS.house.look;
  if (cameraMode === 'aim') {
    wantPos = CAMERAS.aim.pos; wantLook = CAMERAS.aim.look;
  } else if (cameraMode === 'follow' && movingStone) {
    const toHouse = THREE.MathUtils.clamp((-movingStone.z - 2) / 10, 0, 1);
    wantPos = new THREE.Vector3(
      movingStone.x * 0.5 * (1 - toHouse * 0.8),
      15 + toHouse * 3.5,
      THREE.MathUtils.clamp(movingStone.z + 12, -0.5, 24)
    );
    wantLook = new THREE.Vector3(
      movingStone.x * (1 - toHouse), 0,
      THREE.MathUtils.lerp(movingStone.z - 3, SHEET.houseZ, toHouse)
    );
  } else if (cameraMode === 'menu') {
    wantPos = new THREE.Vector3(Math.sin(t * 0.1) * 2.2, 19, 0.5);
    wantLook = CAMERAS.house.look;
  }
  const k = 1 - Math.exp(-dt * 3.2);
  camPos.lerp(wantPos, k);
  camLook.lerp(wantLook, k);
  camera.position.copy(camPos);
  if (shake > 0) {
    shake = Math.max(0, shake - dt * 2.2);
    camera.position.x += (Math.random() - 0.5) * shake * 0.6;
    camera.position.y += (Math.random() - 0.5) * shake * 0.45;
  }
  camera.lookAt(camLook);
}

function placeStone(team, x, z, vx = 0, vz = 0) {
  const mesh = makeStoneMesh(team);
  mesh.position.set(x, 0, z);
  scene.add(mesh);
  const stone = { team, x, z, vx, vz, mesh, spin: state.curl, rotation: 0, out: false, smash: 0 };
  state.stones.push(stone);
  return stone;
}

function clearStones() {
  for (const s of state.stones) scene.remove(s.mesh);
  state.stones = [];
  movingStone = null;
  trailPoints.length = 0;
  brushTrail.updateBrushTrail(trailPoints);
}

function syncStoneMeshes() {
  for (const s of state.stones) {
    s.mesh.visible = !s.out;
    s.mesh.position.set(s.x, 0, s.z);
    s.mesh.rotation.y = s.rotation;
  }
}

function throwStone(team, angle, power, curl) {
  const smash = team === 'cat' && state.smashArmed ? state.smashCharge : 0;
  const speed = 4.2 + power * 5.2 + smash * 2.6;
  const stone = placeStone(team, 0, SHEET.hackZ, Math.sin(angle) * speed, -Math.cos(angle) * speed);
  stone.spin = curl;
  stone.smash = smash;
  if (smash > 0) {
    state.smashArmed = false;
    state.smashUsed = true;
    addSmashGlow(stone.mesh);
    showBanner('SMASH STONE! 破壞壺出擊！');
    playSmashBoom();
  }
  state.thrown[team]++;
  movingStone = stone;
  throwSettleTimer = 0;
  trailPoints.length = 0;
  cameraMode = 'follow';
  renderScoreHud(state);
}

function onStoneImpact(a, b, rel, nx, nz) {
  playStoneClack(rel);
  const smashStone = a.smash > 0 && a.team !== b.team ? a
    : b.smash > 0 && b.team !== a.team ? b : null;
  if (!smashStone) return false;
  const victim = smashStone === a ? b : a;
  const dirX = victim === b ? nx : -nx;
  const dirZ = victim === b ? nz : -nz;
  // Smash blast: the opponent stone is launched away, the hero ploughs on.
  const blast = 1.15 + 1.7 * smashStone.smash;
  victim.vx += rel * dirX * blast + (Math.random() - 0.5) * 1.8;
  victim.vz += rel * dirZ * blast - 1.4 * smashStone.smash;
  smashStone.vx -= rel * dirX * 0.35;
  smashStone.vz -= rel * dirZ * 0.35;
  smashFx.triggerSmashBurst(victim.x, victim.z, 1 + smashStone.smash * 0.6);
  shake = 1;
  slowmoUntil = performance.now() + 950;
  showBanner('SMASH IMPACT! 破壞壺撞飛對手石！');
  playSmashBoom();
  return true;
}

function startMatch() {
  state.end = 1;
  state.score = { cat: 0, shark: 0 };
  state.endScores = [];
  state.hammer = 'shark';
  state.over = false;
  state.started = true;
  state.smashUsed = false;
  state.smashArmed = false;
  state.smashCharge = 0;
  hideOverlays();
  hideBanner();
  startEnd();
}

function startEnd() {
  clearStones();
  state.thrown = { cat: 0, shark: 0 };
  // Hammer team throws last, so the other team leads off the end.
  state.turn = state.hammer === 'cat' ? 'shark' : 'cat';
  renderScoreHud(state);
  nextTurn();
}

function nextTurn() {
  renderScoreHud(state);
  if (state.thrown.cat >= state.stonesPerTeam && state.thrown.shark >= state.stonesPerTeam) {
    scoreCurrentEnd();
    return;
  }
  if (state.turn === 'cat') {
    cameraMode = 'aim';
    setBilingualMessage(
      `End ${state.end} — your throw. Drag on the ice to aim, release to deliver.`,
      `第 ${state.end} 局，輪到你。拖拉冰面瞄準，放手出壺，石行緊時按住掃冰。`
    );
  } else {
    cameraMode = 'house';
    setBilingualMessage('Shark AI skip is reading the house…', '鯊魚 AI 隊長睇緊屋，準備叫波出壺。');
    setTimeout(aiTakeTurn, 950);
  }
}

function aiTakeTurn() {
  if (state.over || movingStone || !state.started) return;
  const plan = planAiThrow(state, state.difficulty);
  const call = SHOT_CALLS[plan.call];
  setBilingualMessage(
    `AI Skip call: ${call.en}! Shark delivers…`,
    `AI 隊長叫波：${call.zh}！鯊魚隊出壺。`
  );
  throwStone('shark', plan.angle, plan.power, plan.curl);
}

function finishThrow() {
  movingStone = null;
  state.turn = state.turn === 'cat' ? 'shark' : 'cat';
  setTimeout(nextTurn, 700);
}

function scoreCurrentEnd() {
  const result = scoreEndPoints(state.stones);
  const endScore = { cat: 0, shark: 0 };
  let english;
  let chinese;
  if (result.winner) {
    endScore[result.winner] = result.points;
    state.score[result.winner] += result.points;
    // Hammer passes to the team that did not score.
    state.hammer = result.winner === 'cat' ? 'shark' : 'cat';
    english = `${teamName(result.winner)} scores ${result.points}. Hammer to ${teamName(state.hammer)}.`;
    chinese = `${teamName(result.winner)} 攞 ${result.points} 分，後手俾 ${teamName(state.hammer)}。`;
  } else {
    english = 'Blank end, no score. Hammer stays.';
    chinese = '呢局冇石入屋，冇分，後手不變。';
  }
  state.endScores.push(endScore);
  renderScoreHud(state);
  if (state.end >= state.maxEnds) {
    state.over = true;
    setBilingualMessage(english + ' Match over!', chinese + ' 比賽完結！');
    setTimeout(() => showResultsScreen(state), 1400);
    return;
  }
  state.end++;
  setBilingualMessage(english, chinese);
  setTimeout(startEnd, 2200);
}

// ---- input: drag aiming, sweeping, smash charge ------------------------------
let dragStart = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
  ensureAudioContext();
  if (!state.started || state.turn !== 'cat' || movingStone || state.over) return;
  dragStart = { x: e.clientX, y: e.clientY };
  state.aiming = true;
});
addEventListener('pointermove', (e) => {
  if (!dragStart) return;
  const dx = e.clientX - dragStart.x;
  const dy = dragStart.y - e.clientY;
  state.aimAngle = THREE.MathUtils.clamp(dx / 1100, -0.16, 0.16);
  state.power = THREE.MathUtils.clamp(0.45 + dy / 380, 0.18, 1);
  updatePowerBar(state.power);
});
addEventListener('pointerup', () => {
  if (!dragStart) return;
  dragStart = null;
  state.aiming = false;
  throwStone('cat', state.aimAngle, state.power, state.curl);
  setBilingualMessage(
    'Delivered! Hold Sweep to carry it farther.',
    '出壺！按住掃冰，幫隻石行遠啲入屋。'
  );
});

const sweepBtn = document.getElementById('sweepBtn');
function setSweeping(on) {
  state.sweeping = on;
  setSweepIndicator(on);
}
for (const ev of ['pointerdown', 'touchstart']) {
  sweepBtn.addEventListener(ev, (e) => { e.preventDefault(); ensureAudioContext(); setSweeping(true); });
}
for (const ev of ['pointerup', 'pointerleave', 'touchend']) {
  sweepBtn.addEventListener(ev, () => setSweeping(false));
}
addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); setSweeping(true); }
  if (e.code === 'KeyX' && !e.repeat) startSmashCharge(e);
});
addEventListener('keyup', (e) => {
  if (e.code === 'Space') setSweeping(false);
  if (e.code === 'KeyX') endSmashCharge();
});

let chargeStart = 0;
let chargeTimer = null;
function startSmashCharge(e) {
  if (e && e.preventDefault) e.preventDefault();
  ensureAudioContext();
  if (state.smashUsed || state.smashArmed || state.turn !== 'cat' || movingStone || state.over || !state.started) {
    if (state.smashUsed) setBilingualMessage('Smash stone already used, once per match.', '破壞壺成場只有一次，已經用咗。');
    return;
  }
  state.charging = true;
  chargeStart = performance.now();
  state.smashCharge = 0;
  renderSmashButton(state);
  chargeTimer = setInterval(() => {
    state.smashCharge = Math.min(1, (performance.now() - chargeStart) / 1100);
    renderSmashButton(state);
  }, 40);
}
function endSmashCharge() {
  if (!state.charging) return;
  state.charging = false;
  clearInterval(chargeTimer);
  state.smashCharge = Math.max(0.45, state.smashCharge);
  state.smashArmed = true;
  renderScoreHud(state);
  setBilingualMessage(
    `Smash stone armed at ${Math.round(state.smashCharge * 100)}%! Aim at a shark stone and release.`,
    `破壞壺上膛 ${Math.round(state.smashCharge * 100)}%，瞄準鯊魚石，放手撞飛佢。`
  );
}
document.getElementById('smashBtn').addEventListener('pointerdown', startSmashCharge);
addEventListener('pointerup', endSmashCharge);

document.getElementById('curlBtn').addEventListener('click', (e) => {
  state.curl *= -1;
  e.currentTarget.textContent = state.curl > 0 ? 'Curl 旋轉：右' : 'Curl 旋轉：左';
  playUiClick();
});
document.getElementById('menuBtn').addEventListener('click', () => { showMenuScreen(state); playUiClick(); });
document.getElementById('resultsBtn').addEventListener('click', () => { showResultsScreen(state); playUiClick(); });
document.getElementById('resetBtn').addEventListener('click', () => { ensureAudioContext(); startMatch(); });
document.getElementById('startBtn').addEventListener('click', () => { ensureAudioContext(); playUiClick(); startMatch(); });
document.getElementById('closeResultsBtn').addEventListener('click', hideResultsScreen);
document.getElementById('rematchBtn').addEventListener('click', () => { ensureAudioContext(); startMatch(); });
document.querySelectorAll('[data-difficulty]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.difficulty = btn.dataset.difficulty;
    showMenuScreen(state);
    playUiClick();
  });
});
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---- screenshot staging screens -------------------------------------------------
const params = new URLSearchParams(location.search);
const screen = params.get('screen') || params.get('shot');
let stagedSweeper = null;
let stagedSmashPoint = null;

function stageDemoStones(list) {
  clearStones();
  for (const [team, x, z] of list) placeStone(team, x, z);
  syncStoneMeshes();
}
function stageBrushTrail(toX, toZ) {
  trailPoints.length = 0;
  for (let i = 0; i <= 90; i++) {
    const t = i / 90;
    trailPoints.push({
      x: THREE.MathUtils.lerp(-1.6, toX, t) + Math.sin(t * 5.2) * 0.85 * (1 - t * 0.55),
      z: THREE.MathUtils.lerp(7.5, toZ, t),
    });
  }
  brushTrail.updateBrushTrail(trailPoints);
}
function stageMatchState(end, catScore, sharkScore, hammer, thrownCat, thrownShark) {
  state.end = end;
  state.score = { cat: catScore, shark: sharkScore };
  state.hammer = hammer;
  state.thrown = { cat: thrownCat, shark: thrownShark };
  state.turn = 'cat';
  state.started = true;
  renderScoreHud(state);
}

function stageScreenshotScreen(name) {
  if (name === 'cover' || name === 'menu' || name === 'results') {
    stageMatchState(5, 6, 5, 'cat', 4, 4);
    stageDemoStones([
      ['cat', 0.6, -15.3], ['shark', -1.9, -13.5], ['cat', 2.5, -16.9],
      ['shark', -3.3, -16.4], ['cat', -1.3, -11.6], ['shark', 3.5, -12.7],
      ['shark', -4.4, -14.1],
    ]);
    stagedSweeper = placeStone('cat', 0.95, -8.3);
    syncStoneMeshes();
    stageBrushTrail(0.95, -8.3);
    brooms.forEach((b) => { b.visible = true; });
    setSweeping(true);
    cameraMode = 'house';
    camPos.copy(CAMERAS.house.pos);
    camLook.copy(CAMERAS.house.look);
    updatePowerBar(0.72);
    setBilingualMessage(
      'End 5 — sweeping the draw into the house! Hammer with Cava Cat.',
      '第 5 局，掃冰送石入屋！後手喺貓隊，紅石貼鈕領先。'
    );
  }
  if (name === 'aim') {
    stageMatchState(3, 3, 2, 'shark', 2, 2);
    stageDemoStones([
      ['shark', -0.8, -15.6], ['cat', 1.7, -13.9], ['shark', -2.9, -16.8],
    ]);
    state.aimAngle = -0.022;
    state.power = 0.78;
    state.curl = 1;
    cameraMode = 'aim';
    camPos.copy(CAMERAS.aim.pos);
    camLook.copy(CAMERAS.aim.look);
    updatePowerBar(0.78);
    setBilingualMessage(
      'Your throw — drag to aim, release to deliver. Draw to the button!',
      '輪到你出壺，拖拉瞄準，放手入屋貼鈕。'
    );
  }
  if (name === 'smash') {
    stageMatchState(6, 6, 7, 'cat', 5, 5);
    stageDemoStones([
      ['shark', 0.75, -14.6], ['shark', -2.2, -16.2], ['cat', 2.6, -16.6],
      ['shark', -3.8, -13.4], ['cat', -1.5, -12.2],
    ]);
    const hero = placeStone('cat', -0.35, -13.15);
    hero.smash = 1;
    addSmashGlow(hero.mesh);
    syncStoneMeshes();
    stageBrushTrail(-0.35, -13.15);
    stagedSmashPoint = { x: 0.35, z: -14.1 };
    smashFx.freezeSmashBurstAt(stagedSmashPoint.x, stagedSmashPoint.z, 1.25);
    state.smashArmed = true;
    state.smashCharge = 1;
    renderScoreHud(state);
    cameraMode = 'house';
    camPos.copy(CAMERAS.house.pos);
    camLook.copy(CAMERAS.house.look);
    updatePowerBar(1);
    showBanner('SMASH STONE! 破壞壺撞擊！', true);
    setBilingualMessage(
      'Smash stone at 100% blasts the shark stone off the button! Once per match.',
      '破壞壺儲滿力，撞飛貼鈕嘅鯊魚石！成場只有一次。'
    );
  }
  if (name === 'menu') {
    state.difficulty = 'hard';
    cameraMode = 'menu';
    showMenuScreen(state);
  }
  if (name === 'results') {
    state.endScores = [
      { cat: 2, shark: 0 }, { cat: 0, shark: 1 }, { cat: 1, shark: 0 },
      { cat: 0, shark: 2 }, { cat: 3, shark: 0 }, { cat: 0, shark: 1 },
      { cat: 1, shark: 0 }, { cat: 2, shark: 0 },
    ];
    state.end = 8;
    state.score = { cat: 9, shark: 4 };
    state.hammer = 'shark';
    state.thrown = { cat: 8, shark: 8 };
    renderScoreHud(state);
    setBilingualMessage('Match over — Cava Cat wins 9 to 4!', '比賽完結，貓隊 9 比 4 贏，今晚開酒慶祝。');
    updatePowerBar(0);
    showResultsScreen(state);
  }
}

// ---- main loop ---------------------------------------------------------------------
const clock = new THREE.Clock();
let stagedBurstTimer = 0;
function animateGameLoop() {
  requestAnimationFrame(animateGameLoop);
  const rawDt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;
  const timeScale = performance.now() < slowmoUntil ? 0.25 : 1;
  const dt = rawDt * timeScale;

  if (!screen && state.started && !state.over) {
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    for (let i = 0; i < steps; i++) {
      stepStonePhysics(state.stones, dt / steps, {
        sweeping: state.sweeping, sweepTeam: 'cat', onImpact: onStoneImpact,
      });
    }
    syncStoneMeshes();
    if (movingStone) {
      trailPoints.push({ x: movingStone.x, z: movingStone.z });
      if (trailPoints.length > 230) trailPoints.shift();
      brushTrail.updateBrushTrail(trailPoints);
      if (state.sweeping && movingStone.team === 'cat' && stoneSpeed(movingStone) > 0.4) {
        sweepFx.spawnSweepParticles(movingStone.x, movingStone.z - 0.8, 10);
        if (performance.now() - sweepSoundAt > 220) {
          sweepSoundAt = performance.now();
          playSweepSound();
        }
      }
      throwSettleTimer += rawDt;
      if (throwSettleTimer > 0.6 && !anyStoneMoving(state.stones)) finishThrow();
    }
  }

  // Brooms scrub either side of the swept stone.
  const sweepTarget = stagedSweeper || (state.sweeping ? movingStone : null);
  brooms.forEach((broom, i) => {
    broom.visible = !!sweepTarget;
    if (!sweepTarget) return;
    const side = i === 0 ? -1 : 1;
    broom.position.set(
      sweepTarget.x + side * 1.05,
      0,
      sweepTarget.z - 1.15 + Math.sin(t * 11 + i * Math.PI) * 0.34
    );
    broom.rotation.set(0.62, side * 0.35, side * 0.22);
  });
  if (screen === 'cover' || screen === 'menu' || screen === 'results') {
    if (stagedSweeper) sweepFx.spawnSweepParticles(stagedSweeper.x, stagedSweeper.z - 0.9, 7);
  }
  if (screen === 'smash' && stagedSmashPoint) {
    stagedBurstTimer += rawDt;
    if (stagedBurstTimer > 0.9) {
      stagedBurstTimer = 0;
      smashFx.freezeSmashBurstAt(stagedSmashPoint.x, stagedSmashPoint.z, 1.25);
    }
    sweepFx.spawnSweepParticles(stagedSmashPoint.x, stagedSmashPoint.z, 4, 1.6);
  }
  sweepFx.stepSweepParticles(screen ? rawDt * 0.55 : rawDt);
  smashFx.stepSmashBurst(screen === 'smash' ? rawDt * 0.18 : rawDt);

  const showAim = screen === 'aim' ||
    (!screen && state.started && state.turn === 'cat' && !movingStone && !state.over);
  aimGuide.group.visible = !!showAim;
  if (showAim) aimGuide.updateAimGuide(state.aimAngle, state.power, state.curl, state.smashArmed);

  updateCamera(rawDt, t);
  renderer.render(scene, camera);
}

if (screen) {
  stageScreenshotScreen(screen);
} else {
  stageScreenshotScreen('cover');
  state.started = false;
  cameraMode = 'menu';
  showMenuScreen(state);
}
animateGameLoop();
