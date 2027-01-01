import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { KEYS } from '../src/lib/course/keyboard.ts';
import { HOME, buildDigits, digitOf, landing, newSolution, palmMatrix, planReach, reach, type Pose, type RestJoint } from '../src/lib/hands/rig.ts';

function restJoints() {
  const glb = readFileSync(new URL('../public/models/hand.glb', import.meta.url));
  const { nodes } = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  const rest = new Map<string, RestJoint>();
  for (const n of nodes) {
    if (n.translation) rest.set(n.name, { position: new Vector3(...n.translation), quaternion: new Quaternion(...n.rotation) });
  }
  return rest;
}

const digits = buildDigits(restJoints());

/** Solves one digit for a keyboard-space target, and returns how far off the fingertip is. */
function miss(digit: number, target: Vector3, palm: Matrix4) {
  const pose: Pose = [0, 0.3, 0.6];
  const local = target.clone().applyMatrix4(palm.clone().invert());
  const left = reach(digits[digit], local, pose, newSolution(), 30);
  return { left, pose };
}

test('every fingertip rests exactly on its home key', () => {
  const palm = palmMatrix(digits, new Vector3());
  HOME.forEach((h, i) => {
    const { left, pose } = miss(i, h, palm);
    if (process.env.DEBUG) console.log(i, left.toFixed(3), pose.map((p) => Math.round((p * 180) / Math.PI)));
    assert.ok(left < 0.02, `digit ${i} is ${left.toFixed(3)} keys off`);
  });
});

test('every key is hit within 2% of a key width, by its own finger', () => {
  for (const key of KEYS) {
    if (key.base.length > 1 && !['ShiftLeft', 'ShiftRight', 'Enter'].includes(key.code)) continue;
    if (!key.base) continue;
    const goal = planReach(digits, key);
    const { left, pose } = miss(digitOf(key.finger), landing(key), palmMatrix(digits, goal.palm));
    if (process.env.DEBUG) console.log(key.code, left.toFixed(3), goal.palm.toArray().map((v) => v.toFixed(2)).join(' '), pose.map((p) => Math.round((p * 180) / Math.PI)));
     
    assert.ok(left < 0.02, `${key.code} is missed by ${left.toFixed(3)} keys`);
    assert.ok(goal.palm.length() < 2.2, `${key.code} moves the hand ${goal.palm.length().toFixed(2)} keys`);
  }
});
