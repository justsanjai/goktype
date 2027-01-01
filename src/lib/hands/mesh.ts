import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

/**
 * Splits every triangle into four and rounds the new points towards the surface normals
 * (Phong tessellation), so fingertips stay smooth when drawn large.
 */
export function smooth(geometry: BufferGeometry): BufferGeometry {
  const read = (name: string) => geometry.getAttribute(name) as BufferAttribute;
  const [pos, nor, bones, weights] = ['position', 'normal', 'skinIndex', 'skinWeight'].map(read);
  const index = geometry.getIndex()!;

  const P: number[] = Array.from(pos.array);
  const N: number[] = Array.from(nor.array);
  const B: number[] = Array.from(bones.array);
  const W: number[] = [];
  for (let i = 0; i < weights.count; i++) for (let k = 0; k < 4; k++) W.push(weights.getComponent(i, k));
  let count = pos.count;

  const made = new Map<string, number>();
  const pa = new Vector3();
  const pb = new Vector3();
  const na = new Vector3();
  const nb = new Vector3();
  const mid = new Vector3();
  const onto = (p: Vector3, n: Vector3) => mid.clone().addScaledVector(n, -mid.clone().sub(p).dot(n));

  const between = (a: number, b: number): number => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    const old = made.get(key);
    if (old !== undefined) return old;
    pa.fromArray(P, a * 3);
    pb.fromArray(P, b * 3);
    na.fromArray(N, a * 3);
    nb.fromArray(N, b * 3);
    mid.addVectors(pa, pb).multiplyScalar(0.5);
    const round = onto(pa, na).add(onto(pb, nb)).multiplyScalar(0.5);
    mid.lerp(round, 0.75);
    P.push(mid.x, mid.y, mid.z);
    const n = na.add(nb).normalize();
    N.push(n.x, n.y, n.z);

    // Blend the two points' bones and keep the four strongest.
    const mix = new Map<number, number>();
    for (const v of [a, b]) {
      for (let k = 0; k < 4; k++) {
        const w = W[v * 4 + k] / 2;
        if (w > 0) mix.set(B[v * 4 + k], (mix.get(B[v * 4 + k]) ?? 0) + w);
      }
    }
    const top = [...mix].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const total = top.reduce((sum, [, w]) => sum + w, 0);
    for (let k = 0; k < 4; k++) {
      B.push(top[k]?.[0] ?? 0);
      W.push(top[k] ? top[k][1] / total : 0);
    }
    made.set(key, count);
    return count++;
  };

  const faces: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const [ab, bc, ca] = [between(a, b), between(b, c), between(c, a)];
    faces.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }

  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  out.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3));
  out.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(B), 4));
  out.setAttribute('skinWeight', new BufferAttribute(new Float32Array(W), 4));
  out.setIndex(faces);
  return out;
}
