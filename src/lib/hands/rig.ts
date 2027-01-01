import { Matrix4, Quaternion, Vector3 } from 'three';
import type { FingerName } from '../../types';
import type { Key } from '../course/keyboard';

/**
 * A jointed left hand that places a fingertip exactly on a key.
 *
 * Everything is in key units (1 = one letter key):
 * x runs right, y runs up the screen and z rises out of the keyboard. The right hand
 * is the same rig, mirrored about MIRROR.
 */

export const MIRROR = 13.5;
/** Slightly more than a real 19.05 mm key, which makes the hands a little smaller than the model's. */
const KEY_METRES = 0.0205;

export const DIGITS = ['pinky', 'ring', 'middle', 'index', 'thumb'] as const;
export const THUMB = 4;

/** Model space (metres, fingers along -y, palm facing +x) to hand space. */
const TO_HAND = new Matrix4()
  .set(0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1)
  .premultiply(new Matrix4().makeScale(1 / KEY_METRES, 1 / KEY_METRES, 1 / KEY_METRES));
const TO_HAND_TURN = new Quaternion().setFromRotationMatrix(
  new Matrix4().set(0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1)
);

export interface RestJoint {
  position: Vector3;
  quaternion: Quaternion;
}

export const toHandSpace = () => TO_HAND.clone();

const jointName = (digit: number, part: 'metacarpal' | 'proximal' | 'intermediate' | 'distal' | 'tip') => {
  const base = digit === THUMB ? 'thumb' : `${DIGITS[digit]}-finger`;
  return part === 'metacarpal' || part === 'tip' ? `${base}-${part}` : `${base}-phalanx-${part}`;
};

interface Joint {
  at: Vector3;
  /** Axis the joint bends around, towards the palm. */
  flex: Vector3;
}

export interface Digit {
  joints: [Joint, Joint, Joint];
  /** Axis the first joint swings around, sideways. */
  swing: Vector3;
  tip: Vector3;
  /** Model bones carried by each of the three joints. */
  bones: [string[], string[], string[]];
  /** How much the second and third joints bend per unit of curl. */
  curl: [number, number];
  limits: [swing: [number, number], lift: [number, number], curl: [number, number]];
  /** Direction out of the nail at the fingertip. */
  nail: Vector3;
}

const rad = Math.PI / 180;
const PAD = 0.22;

export function buildDigits(rest: Map<string, RestJoint>): Digit[] {
  const joint = (name: string) => {
    const r = rest.get(name);
    if (!r) throw new Error(`Hand model has no joint called ${name}`);
    const turn = TO_HAND_TURN.clone().multiply(r.quaternion);
    return {
      at: r.position.clone().applyMatrix4(TO_HAND),
      // Joints point along -z with +y out of the back of the hand.
      flex: new Vector3(-1, 0, 0).applyQuaternion(turn),
      back: new Vector3(0, 1, 0).applyQuaternion(turn),
    };
  };
  return DIGITS.map((_, i) => {
    const thumb = i === THUMB;
    const parts = thumb
      ? (['metacarpal', 'proximal', 'distal'] as const)
      : (['proximal', 'intermediate', 'distal'] as const);
    const names = parts.map((p) => jointName(i, p));
    const [a, b, c] = names.map(joint);
    const tipName = jointName(i, 'tip');
    // The model's tip joint sits inside the finger. Aim with the pad just beyond it.
    const end = joint(tipName).at;
    const pad = end.clone().add(new Vector3().subVectors(end, c.at).setLength(PAD));
    if (!thumb) {
      // The model's finger joints are rolled a little, which makes bent fingers veer sideways.
      // Bend mostly straight down towards the keys instead.
      const stops = [a.at, b.at, c.at, end];
      [a, b, c].forEach((j, k) => {
        const along = new Vector3().subVectors(stops[k + 1], j.at).normalize();
        const back = new Vector3(0, 0, 1).lerp(j.back, 0.2);
        j.flex.crossVectors(back, along).normalize();
      });
    }
    return {
      joints: [a, b, c],
      swing: a.back,
      tip: pad,
      bones: [[names[0]], [names[1]], [names[2], tipName]],
      curl: thumb ? [0.5, 0.8] : [1, 0.62],
      limits: thumb
        ? [
            [-60 * rad, 60 * rad],
            [-50 * rad, 50 * rad],
            [-20 * rad, 70 * rad],
          ]
        : [
            [-28 * rad, 28 * rad],
            [-45 * rad, 85 * rad],
            // Never quite straight: the palm moves closer instead.
            [12 * rad, 105 * rad],
          ],
      nail: c.back,
    };
  });
}

/** Swing, lift and curl of one digit, in radians from the model's relaxed pose. */
export type Pose = [number, number, number];

export interface DigitSolution {
  /** Movement of each joint's bones away from the relaxed pose. */
  moves: [Matrix4, Matrix4, Matrix4];
  tip: Vector3;
}

export const newSolution = (): DigitSolution => ({
  moves: [new Matrix4(), new Matrix4(), new Matrix4()],
  tip: new Vector3(),
});

const turn = new Matrix4();
const shift = new Matrix4();

/** out = before · (rotation by `angle` around `axis` through `at`) */
function rotateAbout(out: Matrix4, before: Matrix4 | null, at: Vector3, axis: Vector3, angle: number) {
  turn.makeRotationAxis(axis, angle);
  shift.makeTranslation(at.x, at.y, at.z).multiply(turn).multiply(turn.makeTranslation(-at.x, -at.y, -at.z));
  if (before) out.multiplyMatrices(before, shift);
  else out.copy(shift);
}

export function bend(d: Digit, pose: Pose, out: DigitSolution): void {
  const [a, b, c] = d.joints;
  rotateAbout(out.moves[0], null, a.at, d.swing, pose[0]);
  rotateAbout(out.moves[0], out.moves[0], a.at, a.flex, pose[1]);
  rotateAbout(out.moves[1], out.moves[0], b.at, b.flex, pose[2] * d.curl[0]);
  rotateAbout(out.moves[2], out.moves[1], c.at, c.flex, pose[2] * d.curl[1]);
  out.tip.copy(d.tip).applyMatrix4(out.moves[2]);
}

const probe = newSolution();
const clamp = (v: number, [lo, hi]: [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Inverse kinematics: changes `pose` until the fingertip is at `target` (hand space).
 * Returns the distance still left, which is above zero only when the key is out of reach.
 */
export function reach(d: Digit, target: Vector3, pose: Pose, out: DigitSolution, steps = 12): number {
  const H = 1e-3;
  const e = new Vector3();
  const J = [new Vector3(), new Vector3(), new Vector3()];
  for (let n = 0; n < steps; n++) {
    bend(d, pose, out);
    e.subVectors(target, out.tip);
    if (e.lengthSq() < 1e-6) break;
    for (let k = 0; k < 3; k++) {
      const nudged: Pose = [...pose];
      nudged[k] += H;
      bend(d, nudged, probe);
      J[k].subVectors(probe.tip, out.tip).divideScalar(H);
    }
    // Damped least squares: (JᵀJ + λI) · step = Jᵀe, solved by Cramer's rule.
    const L = 0.02;
    const m = (i: number, j: number) => J[i].dot(J[j]) + (i === j ? L : 0);
    const r = [J[0].dot(e), J[1].dot(e), J[2].dot(e)];
    const [a, b, c, f, g, i] = [m(0, 0), m(0, 1), m(0, 2), m(1, 1), m(1, 2), m(2, 2)];
    const det = a * (f * i - g * g) - b * (b * i - g * c) + c * (b * g - f * c);
    const step = [
      (r[0] * (f * i - g * g) - b * (r[1] * i - g * r[2]) + c * (r[1] * g - f * r[2])) / det,
      (a * (r[1] * i - g * r[2]) - r[0] * (b * i - g * c) + c * (b * r[2] - r[1] * c)) / det,
      (a * (f * r[2] - r[1] * g) - b * (b * r[2] - r[1] * c) + r[0] * (b * g - f * c)) / det,
    ];
    for (let k = 0; k < 3; k++) pose[k] = clamp(pose[k] + clamp(step[k], [-0.5, 0.5]), d.limits[k]);
  }
  bend(d, pose, out);
  return out.tip.distanceTo(target);
}

// ── Where the hand and fingertips go ───────────────────────────

/** Fingertip joint height while resting on a key, and while pushing it down. */
export const TOUCH = 0.42;
export const PRESS = 0.3;
export const HOVER = 0.56;

/** Fingertips at rest on A S D F and the space bar. */
export const HOME: readonly Vector3[] = [
  new Vector3(2.25, -2.6, TOUCH),
  new Vector3(3.25, -2.52, TOUCH),
  new Vector3(4.25, -2.5, TOUCH),
  new Vector3(5.25, -2.56, TOUCH),
  new Vector3(5.85, -4.55, HOVER),
];

/** Middle knuckle position and hand angles at rest. */
const KNUCKLE = new Vector3(3.55, -5.5, 1.75);
const YAW = -15 * rad;
const PITCH = 8 * rad;
const ROLL = -5 * rad;

const PALM_TURN = new Matrix4()
  .makeRotationZ(YAW)
  .multiply(new Matrix4().makeRotationX(PITCH))
  .multiply(new Matrix4().makeRotationY(ROLL));

/** Hand space to keyboard space, with the palm moved by `offset` from rest. */
export function palmMatrix(digits: Digit[], offset: Vector3, out = new Matrix4()): Matrix4 {
  const pivot = digits[2].joints[0].at;
  return out
    .makeTranslation(KNUCKLE.x + offset.x, KNUCKLE.y + offset.y, KNUCKLE.z + offset.z)
    .multiply(PALM_TURN)
    .multiply(new Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));
}

export const digitOf = (f: FingerName) => DIGITS.indexOf(f.split('-')[1] as (typeof DIGITS)[number]);
export const isRight = (f: FingerName) => f.startsWith('right');

/** The point on a key that the fingertip should touch, in the (mirrored) space of its hand. */
export function landing(key: Key): Vector3 {
  if (key.code === 'Space') return new Vector3(HOME[THUMB].x, HOME[THUMB].y, TOUCH);
  let x = key.x + key.w / 2;
  // Wide keys are pressed at the end nearest the hand.
  if (key.code === 'ShiftLeft') x = key.x + key.w - 0.75;
  if (key.code === 'ShiftRight' || key.code === 'Enter') x = key.x + 0.75;
  return new Vector3(isRight(key.finger) ? MIRROR - x : x, -(key.row + 0.52), TOUCH);
}

export interface Goal {
  palm: Vector3;
  tips: Vector3[];
  /** Digit that is reaching for a key, or -1. */
  active: number;
}

/** Plans a reach: moves the palm only as far as the finger needs, and lets the others follow. */
export function planReach(digits: Digit[], key: Key | null): Goal {
  const goal: Goal = { palm: new Vector3(), tips: HOME.map((h) => h.clone()), active: -1 };
  if (!key) return goal;
  const i = digitOf(key.finger);
  const to = landing(key);
  goal.active = i;
  goal.tips[i] = to;
  if (i === THUMB) return goal;

  const delta = new Vector3().subVectors(to, HOME[i]).setZ(0);
  goal.palm.copy(delta).multiplyScalar(0.24);
  const solution = newSolution();
  const inverse = new Matrix4();
  const local = new Vector3();
  const left = new Vector3();
  for (let n = 0; n < 80; n++) {
    const pose: Pose = [0, 0.3, 0.6];
    const palm = palmMatrix(digits, goal.palm);
    local.copy(to).applyMatrix4(inverse.copy(palm).invert());
    if (reach(digits[i], local, pose, solution, 40) < 0.01) break;
    left.subVectors(local, solution.tip).transformDirection(palm).multiplyScalar(local.distanceTo(solution.tip));
    goal.palm.add(left.setZ(0).multiplyScalar(0.3));
  }
  for (let k = 0; k < DIGITS.length; k++) {
    if (k === i) continue;
    goal.tips[k].add(new Vector3(goal.palm.x, goal.palm.y, 0).multiplyScalar(k === THUMB ? 0.7 : 0.55));
    // Idle fingers lift off the keys a little while the hand is stretched.
    goal.tips[k].z += Math.min(0.2, goal.palm.length() * 0.25);
  }
  return goal;
}
