import { Color, Matrix3, MeshStandardMaterial, Vector3 } from 'three';
import { DIGITS, THUMB, type Digit } from './rig';
import { SKIN_TONES } from './tones';

/** Columns: across the finger, along it towards the tip, and out of its back. */
function frame(along: Vector3, back: Vector3): Matrix3 {
  const y = along.clone().normalize();
  const x = new Vector3().crossVectors(y, back).normalize();
  const z = new Vector3().crossVectors(x, y);
  return new Matrix3().set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z);
}

export interface SkinUniforms {
  uTint: { value: number[] };
  uAccent: { value: Color };
  uSkin: { value: Color };
  uOpacity: { value: number };
}

/**
 * Skin drawn from the hand's own geometry instead of a photo texture: nails, knuckle
 * creases, warmer fingertips and a darker rim, sharp at any size. All of it is placed in
 * the relaxed pose, so it stays attached to the skin as the fingers bend.
 */
export function skinMaterial(digits: Digit[]): { material: MeshStandardMaterial; uniforms: SkinUniforms } {
  const nailSize = digits.map((_, i) => (i === THUMB ? [0.36, 0.42] : i === 0 ? [0.22, 0.28] : [0.27, 0.33]));
  const uniforms = {
    uTint: { value: DIGITS.map(() => 0) },
    uAccent: { value: new Color() },
    uSkin: { value: new Color(SKIN_TONES.medium) },
    uOpacity: { value: 1 },
    uTip: { value: digits.map((d) => d.tip) },
    uRoot: { value: digits.map((d) => d.joints[0].at) },
    uNail: {
      value: digits.map((d, i) => {
        const along = new Vector3().subVectors(d.tip, d.joints[2].at).normalize();
        return d.tip.clone().addScaledVector(along, i === THUMB ? 0.02 : 0.05);
      }),
    },
    uNailFrame: { value: digits.map((d) => frame(new Vector3().subVectors(d.tip, d.joints[2].at), d.nail)) },
    uNailSize: { value: nailSize.map(([w, h]) => new Vector3(w, h, 0)) },
    // Two creased joints per digit.
    uJoint: { value: digits.flatMap((d) => [d.joints[1].at, d.joints[2].at]) },
    uJointFrame: {
      value: digits.flatMap((d) => [
        frame(new Vector3().subVectors(d.joints[2].at, d.joints[1].at), d.nail),
        frame(new Vector3().subVectors(d.tip, d.joints[2].at), d.nail),
      ]),
    },
  };

  const material = new MeshStandardMaterial({ roughness: 0.62, metalness: 0, transparent: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec3 vRest;
        uniform float uTint[5];
        uniform vec3 uAccent;
        uniform vec3 uSkin;
        uniform float uOpacity;
        uniform vec3 uTip[5];
        uniform vec3 uRoot[5];
        uniform vec3 uNail[5];
        uniform mat3 uNailFrame[5];
        uniform vec3 uNailSize[5];
        uniform vec3 uJoint[10];
        uniform mat3 uJointFrame[10];

        float hash(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
        float noise(vec3 p) {
          vec3 i = floor(p), f = smoothstep(0.0, 1.0, fract(p));
          return mix(
            mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
            f.z);
        }
        float skinHeight = 0.0;
        float nailMask = 0.0;`
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          vec3 base = uSkin;
          diffuseColor.rgb = base;
          vec3 flush = base * vec3(1.04, 0.80, 0.76);
          // Uneven tone, as in real skin.
          diffuseColor.rgb *= 0.95 + 0.07 * noise(vRest * 2.2) + 0.03 * noise(vRest * 9.0);
          float tint = 0.0;
          float crease = 0.0;
          float warm = 0.0;
          float lunula = 0.0;
          float rim = 0.0;
          float bone = 0.0;
          for (int i = 0; i < 5; i++) {
            vec3 axis = uTip[i] - uRoot[i];
            float t = dot(vRest - uRoot[i], axis) / dot(axis, axis);
            float off = length(vRest - uRoot[i] - axis * t);
            float inside = smoothstep(0.85, 0.6, off);
            tint = max(tint, uTint[i] * inside * smoothstep(0.30, 0.78, t));
            warm = max(warm, inside * smoothstep(0.78, 1.1, t));

            vec3 q = (vRest - uNail[i]) * uNailFrame[i];
            vec2 e = q.xy / uNailSize[i].xy;
            // Square at the sides, round at both ends.
            float r = pow(pow(abs(e.x), 3.0) + pow(abs(e.y), 2.4), 0.38);
            float up = smoothstep(0.02, 0.14, q.z);
            float n = up * (1.0 - smoothstep(0.93, 1.0, r));
            nailMask = max(nailMask, n);
            rim = max(rim, up * smoothstep(0.84, 1.0, r) * (1.0 - smoothstep(1.0, 1.22, r)));
            if (i < 4) {
              // Knuckles, with a faint tendon running back from each one.
              vec3 k = vRest - uRoot[i];
              float knuckle = exp(-dot(k.xy, k.xy) / 0.09) * step(0.0, k.z);
              warm = max(warm, 0.5 * knuckle);
              bone += 0.05 * knuckle;
              vec2 back = normalize(vec2(-0.1, -2.9) - uRoot[i].xy);
              float s = dot(k.xy, back);
              float side = k.x * back.y - k.y * back.x;
              bone += 0.022 * exp(-side * side / 0.012) * step(0.0, k.z) * smoothstep(0.0, 0.4, s) * smoothstep(2.4, 0.6, s);
            }
            lunula = max(lunula, n * (1.0 - smoothstep(0.35, 0.5, length((e - vec2(0.0, -1.0)) * vec2(0.9, 1.0)))));
          }
          for (int i = 0; i < 10; i++) {
            vec3 q = (vRest - uJoint[i]) * uJointFrame[i];
            float strength = (i == 0 || i == 2 || i == 4 || i == 6 || i == 8) ? 1.0 : 0.6;
            float near = smoothstep(0.42, 0.1, abs(q.x)) * step(0.0, q.z) * smoothstep(0.45, 0.2, abs(q.y));
            warm = max(warm, near * 0.55 * strength);
            float y = q.y + 0.35 * q.x * q.x + 0.03 * (noise(vRest * 7.0) - 0.5);
            for (int k = -1; k <= 1; k++) {
              float d = (y - float(k) * 0.11) / 0.022;
              crease += near * strength * exp(-d * d) * (k == 0 ? 1.0 : 0.7);
            }
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, flush, clamp(warm, 0.0, 1.0) * 0.6);
          diffuseColor.rgb *= 1.0 - 0.2 * min(1.0, crease);
          vec3 nail = mix(base * vec3(1.08, 0.90, 0.88), vec3(1.0, 0.86, 0.82), 0.35);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(nail, vec3(1.0, 0.95, 0.92), lunula * 0.5), nailMask);
          diffuseColor.rgb *= 1.0 - 0.3 * rim;
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(mix(uAccent, vec3(1.0), 0.5), uAccent, smoothstep(0.35, 1.0, tint)), 0.9 * smoothstep(0.0, 0.6, tint));
          diffuseColor.a = uOpacity;
          skinHeight = bone + nailMask * 0.03 - 0.016 * min(1.0, crease);
        }`
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.28, nailMask);')
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
        {
          // Bump mapping from the height above.
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec3 grad = sign(det) * (dFdx(skinHeight) * r1 + dFdy(skinHeight) * r2);
          normal = normalize(abs(det) * normal - grad);
        }`
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        // Soft dark edge, so the hand reads clearly against light keys.
        outgoingLight *= mix(0.55, 1.0, smoothstep(0.05, 0.62, abs(normal.z)));
        #include <opaque_fragment>`
      );
  };
  return { material, uniforms };
}
