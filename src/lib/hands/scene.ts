import {
  Bone,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PCFShadowMap,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  Skeleton,
  SkinnedMesh,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { SkinTone } from '../../types';
import { KEY_BY_CODE, type Key } from '../course/keyboard';
import { smooth } from './mesh';
import {
  DIGITS,
  HOVER,
  MIRROR,
  PRESS,
  buildDigits,
  digitOf,
  isRight,
  landing,
  newSolution,
  palmMatrix,
  planReach,
  reach,
  toHandSpace,
  type Digit,
  type DigitSolution,
  type Goal,
  type Pose,
  type RestJoint,
} from './rig';
import { skinMaterial, type SkinUniforms } from './skin';
import { SKIN_TONES } from './tones';

/** The part of the keyboard plane the canvas covers, in key units. */
export interface View {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Model {
  geometry: BufferGeometry;
  digits: Digit[];
  /** For each skin bone: which digit and joint moves it, or null for the palm. */
  drive: ([digit: number, joint: number] | null)[];
}

let model: Promise<Model> | null = null;

/** Loaded once, then shared by every keyboard on the site. */
function loadModel(): Promise<Model> {
  model ??= new GLTFLoader().loadAsync('/models/hand.glb').then(({ scene }) => {
    let skin: SkinnedMesh | undefined;
    scene.traverse((o) => {
      if (o instanceof SkinnedMesh) skin = o;
    });
    if (!skin) throw new Error('Hand model has no skin');
    const rest = new Map<string, RestJoint>();
    for (const b of skin.skeleton.bones) rest.set(b.name, { position: b.position, quaternion: b.quaternion });
    const digits = buildDigits(rest);
    const drive = skin.skeleton.bones.map((b) => {
      for (let d = 0; d < digits.length; d++) {
        const j = digits[d].bones.findIndex((names) => names.includes(b.name));
        if (j >= 0) return [d, j] as [number, number];
      }
      return null;
    });
    const geometry = smooth(smooth(skin.geometry)).applyMatrix4(toHandSpace());
    return { geometry, digits, drive };
  });
  // Allow another try after a failed download.
  model.catch(() => (model = null));
  return model;
}

interface Hand {
  right: boolean;
  palm: Group;
  bones: Bone[];
  uniforms: SkinUniforms;
  offset: Vector3;
  offsetSpeed: Vector3;
  tips: Vector3[];
  speeds: Vector3[];
  poses: Pose[];
  solutions: DigitSolution[];
  goal: Goal;
  /** A key being pushed down, held briefly so that fast typing still shows each press. */
  presses: ({ at: Vector3; until: number } | null)[];
}

export interface Hands {
  aim(keys: Key[], lit?: Key[]): void;
  press(code: string): void;
  /** `solid` hands hide the keys under them. */
  style(accent: string, tone: SkinTone, solid?: boolean): void;
  resize(): void;
  dispose(): void;
}

// Critically damped: a finger settles in about 0.15 s and never swings past its key.
const STIFFNESS = 900;
const DAMPING = 62;
const PRESS_MS = 85;
const ACTIVE_OPACITY = 0.82;
const IDLE_OPACITY = 0.5;

export async function createHands(canvas: HTMLCanvasElement, view: View): Promise<Hands> {
  const { geometry, digits, drive } = await loadModel();
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new OrthographicCamera(view.left, view.right, view.top, view.bottom, 0.1, 40);
  camera.position.z = 20;

  scene.add(new HemisphereLight(0xffffff, 0xc9a08c, 1.9));
  const sun = new DirectionalLight(0xfff4e8, 2.3);
  sun.position.set(5, -1.5, 12);
  sun.target.position.set(7, -4, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 1024);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6, near: 1, far: 30 });
  scene.add(sun, sun.target);

  const ground = new Mesh(new PlaneGeometry(40, 30), new ShadowMaterial({ opacity: 0.13 }));
  ground.receiveShadow = true;
  scene.add(ground);

  const disposables: { dispose(): void }[] = [ground.geometry, ground.material];

  const hands = [false, true].map((right): Hand => {
    const root = new Group();
    if (right) {
      root.position.x = MIRROR;
      root.scale.x = -1;
    }
    const palm = new Group();
    palm.matrixAutoUpdate = false;
    root.add(palm);
    scene.add(root);

    const bones = drive.map(() => {
      const b = new Bone();
      b.matrixAutoUpdate = false;
      palm.add(b);
      return b;
    });
    // The geometry is already in hand space, so a bone's matrix is simply its movement.
    const skeleton = new Skeleton(bones, bones.map(() => new Matrix4()));
    const { material, uniforms } = skinMaterial(digits);
    // Depth first, colour second: see-through hands then show only their top surface.
    const depth = new MeshBasicMaterial({ colorWrite: false });
    for (const [order, m] of [depth, material].entries()) {
      const mesh = new SkinnedMesh(geometry, m);
      mesh.bind(skeleton, new Matrix4());
      mesh.frustumCulled = false;
      mesh.renderOrder = order + (right ? 3 : 1);
      mesh.castShadow = order === 1;
      mesh.receiveShadow = order === 1;
      palm.add(mesh);
    }
    disposables.push(material, depth, skeleton);

    const goal = planReach(digits, null);
    return {
      right,
      palm,
      bones,
      uniforms,
      offset: new Vector3(),
      offsetSpeed: new Vector3(),
      tips: goal.tips.map((t) => t.clone()),
      speeds: DIGITS.map(() => new Vector3()),
      poses: DIGITS.map((): Pose => [0, 0.3, 0.6]),
      solutions: DIGITS.map(newSolution),
      goal,
      presses: DIGITS.map(() => null),
    };
  });

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let opaque = false;
  const inverse = new Matrix4();
  const local = new Vector3();
  const aimAt = new Vector3();

  /** Moves a point towards its goal. Returns how far from settled it is. */
  const spring = (p: Vector3, v: Vector3, goal: Vector3, dt: number) => {
    if (still) {
      p.copy(goal);
      return 0;
    }
    v.addScaledVector(local.subVectors(goal, p), STIFFNESS * dt).multiplyScalar(Math.exp(-DAMPING * dt));
    p.addScaledVector(v, dt);
    return p.distanceTo(goal) + v.length() * 0.03;
  };

  const solve = (h: Hand, steps: number) => {
    palmMatrix(digits, h.offset, h.palm.matrix);
    inverse.copy(h.palm.matrix).invert();
    digits.forEach((d, i) => reach(d, local.copy(h.tips[i]).applyMatrix4(inverse), h.poses[i], h.solutions[i], steps));
    drive.forEach((by, b) => {
      if (by) h.bones[b].matrix.copy(h.solutions[by[0]].moves[by[1]]);
    });
    h.palm.matrixWorldNeedsUpdate = true;
  };

  let raf = 0;
  let last = 0;
  let ready = false;

  const frame = (now: number) => {
    const elapsed = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    let moving = 0;
    for (const h of hands) {
      const steps = Math.max(1, Math.ceil(elapsed / 0.006));
      const dt = elapsed / steps;
      for (let s = 0; s < steps; s++) {
        moving += spring(h.offset, h.offsetSpeed, h.goal.palm, dt) / steps;
        h.tips.forEach((tip, i) => {
          const push = h.presses[i];
          if (push && now < push.until) {
            aimAt.copy(push.at);
            moving += 1;
          } else {
            h.presses[i] = null;
            aimAt.copy(h.goal.tips[i]);
            // Lift the finger on the way and lower it on arrival.
            aimAt.z += 0.45 * Math.min(1, Math.hypot(aimAt.x - tip.x, aimAt.y - tip.y));
          }
          moving += spring(tip, h.speeds[i], aimAt, dt) / steps;
        });
      }
      solve(h, 5);

      const ease = (from: number, to: number, rate: number) => {
        const next = still ? to : from + (to - from) * (1 - Math.exp(-rate * elapsed));
        if (Math.abs(to - next) < 0.004) return to;
        moving += 1;
        return next;
      };
      h.uniforms.uTint.value = h.uniforms.uTint.value.map((t, i) => ease(t, lit.has(`${h.right}${i}`) ? 1 : 0, 22));
      const busy = h.goal.active >= 0 || [...lit].some((k) => k.startsWith(String(h.right)));
      h.uniforms.uOpacity.value = ease(h.uniforms.uOpacity.value, opaque ? 1 : busy ? ACTIVE_OPACITY : IDLE_OPACITY, 9);
    }
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      canvas.dataset.ready = 'true';
    }
    if (moving > 0.006) raf = requestAnimationFrame(frame);
    else {
      raf = 0;
      last = 0;
    }
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  let lit = new Set<string>();
  const plans = new Map<string, Goal>();
  const home = planReach(digits, null);
  const planFor = (key: Key) => {
    let plan = plans.get(key.code);
    if (!plan) {
      plan = planReach(digits, key);
      plan.tips[plan.active].z = HOVER;
      plans.set(key.code, plan);
    }
    return plan;
  };

  hands.forEach((h) => {
    h.uniforms.uOpacity.value = IDLE_OPACITY;
    solve(h, 40);
  });

  return {
    aim(keys, litKeys = keys) {
      for (const h of hands) {
        const key = keys.find((k) => isRight(k.finger) === h.right);
        h.goal = key ? planFor(key) : home;
      }
      lit = new Set(litKeys.map((k) => `${isRight(k.finger)}${digitOf(k.finger)}`));
      wake();
    },
    press(code) {
      const key = KEY_BY_CODE.get(code);
      if (!key) return;
      const h = hands[isRight(key.finger) ? 1 : 0];
      h.presses[digitOf(key.finger)] = { at: landing(key).setZ(PRESS), until: performance.now() + PRESS_MS };
      wake();
    },
    style(accent, tone, solid = false) {
      opaque = solid;
      for (const h of hands) {
        h.uniforms.uAccent.value = new Color(accent);
        h.uniforms.uSkin.value = new Color(SKIN_TONES[tone]);
        if (solid) h.uniforms.uOpacity.value = 1;
      }
      wake();
    },
    resize() {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(clientWidth, clientHeight, false);
      wake();
    },
    dispose() {
      cancelAnimationFrame(raf);
      raf = -1;
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
