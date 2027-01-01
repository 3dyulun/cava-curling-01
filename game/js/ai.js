// ai.js — the shark team AI skip: difficulty levels, shot calls
// (draw / takeout / guard / freeze) and throw planning.

import { SHEET, distanceToButton } from './physics.js';

export const AI_DIFFICULTIES = {
  easy:   { label: 'Easy 簡單',   angleError: 0.020, powerError: 0.10 },
  normal: { label: 'Normal 普通', angleError: 0.011, powerError: 0.055 },
  hard:   { label: 'Hard 困難',   angleError: 0.005, powerError: 0.028 },
};

export const SHOT_CALLS = {
  draw:    { en: 'Draw to the button', zh: '入屋貼鈕' },
  takeout: { en: 'Takeout',            zh: '撞走對手石' },
  guard:   { en: 'Guard the house',    zh: '守護石擋路' },
  freeze:  { en: 'Freeze to the shot', zh: '貼住領先石' },
};

// The skip reads the house: if the cat team holds shot stone, call the
// takeout; late in the end with nothing to hit, draw; early, guard.
export function chooseAiShotCall(state) {
  const live = state.stones.filter((s) => !s.out);
  const catBest = live.filter((s) => s.team === 'cat')
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  const sharkBest = live.filter((s) => s.team === 'shark')
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  const thrown = state.thrown.shark;
  if (catBest && distanceToButton(catBest) < SHEET.houseRadius &&
      (!sharkBest || distanceToButton(catBest) < distanceToButton(sharkBest))) {
    return thrown >= 5 && distanceToButton(catBest) < 1.6 ? 'freeze' : 'takeout';
  }
  if (thrown <= 1 && !live.length) return 'guard';
  return 'draw';
}

function aimAngleAt(targetX, targetZ) {
  return Math.atan2(targetX - 0, SHEET.hackZ - targetZ);
}

// Plan one AI throw: pick a target by shot call, convert to angle and
// power, then add difficulty-scaled execution error.
export function planAiThrow(state, difficultyKey = 'normal') {
  const diff = AI_DIFFICULTIES[difficultyKey] || AI_DIFFICULTIES.normal;
  const call = chooseAiShotCall(state);
  const live = state.stones.filter((s) => !s.out);
  const catBest = live.filter((s) => s.team === 'cat')
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];

  let targetX = (Math.random() - 0.5) * 1.6;
  let targetZ = SHEET.houseZ + (Math.random() - 0.5) * 1.2;
  let power = 0.80;
  if (call === 'takeout' && catBest) {
    targetX = catBest.x; targetZ = catBest.z; power = 0.97;
  } else if (call === 'freeze' && catBest) {
    targetX = catBest.x; targetZ = catBest.z + 1.5; power = 0.84;
  } else if (call === 'guard') {
    targetX = (Math.random() - 0.5) * 2.2; targetZ = SHEET.houseZ + 6.4; power = 0.58;
  }
  const curl = targetX > 0.3 ? -1 : targetX < -0.3 ? 1 : (Math.random() < 0.5 ? -1 : 1);
  // Compensate for the curl bend so the stone finishes on target.
  const angle = aimAngleAt(targetX, targetZ) - curl * 0.016
    + (Math.random() - 0.5) * 2 * diff.angleError;
  power += (Math.random() - 0.5) * 2 * diff.powerError;
  return { call, angle, power: Math.max(0.2, Math.min(1, power)), curl };
}
