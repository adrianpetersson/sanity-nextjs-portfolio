import * as THREE from "three";

import { HORIZON_GLSL, NOISE_GLSL } from "./glsl";
import { SKY_COLORS } from "./sky";
import { createDepthTexture, ISLAND_CENTER, TERRAIN_SIZE } from "./terrain";

export const FOG = { far: 700, near: 90 };

// Long, gentle swell travelling towards the island (north-east).
const SWELL_GLSL = /* glsl */ `
float swell(vec2 p, float t, out vec2 grad) {
  vec2 d1 = normalize(vec2(0.75, 0.66));
  vec2 d2 = normalize(vec2(0.3, 1.0));
  float k1 = 6.2831 / 24.0;
  float k2 = 6.2831 / 15.0;
  float a1 = 0.16;
  float a2 = 0.07;
  float ph1 = k1 * dot(d1, p) - t * 0.9;
  float ph2 = k2 * dot(d2, p) - t * 1.25;
  grad = a1 * k1 * cos(ph1) * d1 + a2 * k2 * cos(ph2) * d2;
  return a1 * sin(ph1) + a2 * sin(ph2);
}
`;

export function createWater(sunDir: THREE.Vector3) {
  const material = new THREE.ShaderMaterial({
    fragmentShader: /* glsl */ `
      uniform sampler2D uDepth;
      uniform vec2 uDepthOrigin;
      uniform float uDepthSize;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uFoam;
      uniform vec3 uSkyTop;
      uniform vec3 uHorizon;
      uniform vec3 uHorizonSun;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uTime;
      varying vec3 vWorld;
      varying vec2 vGrad;
      ${NOISE_GLSL}
      ${HORIZON_GLSL}

      // Small chop as an analytic sum of sines, only used for shading.
      vec2 chop(vec2 p, float t) {
        vec2 g = vec2(0.0);
        vec2 dirs[4];
        dirs[0] = vec2(0.9, 0.4); dirs[1] = vec2(-0.3, 1.0);
        dirs[2] = vec2(0.6, -0.8); dirs[3] = vec2(1.0, 0.1);
        float wl[4];
        wl[0] = 4.3; wl[1] = 2.9; wl[2] = 1.7; wl[3] = 1.1;
        for (int i = 0; i < 4; i++) {
          vec2 d = normalize(dirs[i]);
          float k = 6.2831 / wl[i];
          float a = 0.05 * wl[i] / 4.3;
          g += a * k * cos(k * dot(d, p) - t * sqrt(9.8 * k)) * d;
        }
        return g;
      }

      void main() {
        vec2 p = vWorld.xz;
        vec2 uv = (p - uDepthOrigin) / uDepthSize + 0.5;
        float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
        float ground = mix(-4.0, texture2D(uDepth, clamp(uv, 0.0, 1.0)).r * 5.0 - 4.0, inside);
        float depth = clamp(vWorld.y - ground, 0.0, 4.0);

        float dist = length(cameraPosition - vWorld);
        float detail = 1.0 - smoothstep(30.0, 260.0, dist);
        vec2 g = vGrad + chop(p, uTime) * (0.35 + 0.65 * detail);
        g *= mix(0.35, 1.0, smoothstep(0.0, 1.5, depth));
        vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
        vec3 V = normalize(cameraPosition - vWorld);

        // Body colour: turquoise lagoon fading into deep tropical blue.
        float shallow = 1.0 - smoothstep(0.0, 3.6, depth);
        vec3 base = mix(uDeep, uShallow, shallow * shallow * 0.6 + shallow * 0.4);

        // Sky reflection with a stylised fresnel.
        vec3 R = reflect(-V, N);
        R.y = abs(R.y);
        vec3 horizon = horizonColor(R, uSunDir, uHorizon, uHorizonSun);
        vec3 sky = mix(horizon, uSkyTop, smoothstep(0.0, 0.6, R.y));
        float fres = 0.03 + 0.5 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        vec3 col = mix(base, sky, fres);

        // Sun glitter path.
        float sd = max(dot(R, uSunDir), 0.0);
        col += uSunColor * (pow(sd, 1200.0) * 8.0 + pow(sd, 90.0) * 0.22 + pow(sd, 10.0) * 0.04);

        // Cartoon foam: a hard rim on the sand plus bands rolling in to shore.
        float n = vnoise(p * 1.3 + uTime * 0.25);
        float rim = 1.0 - smoothstep(0.03, 0.07, depth + (n - 0.5) * 0.04);
        float roll = fract(depth * 5.0 - uTime * 0.22 + vnoise(p * 0.35) * 0.8);
        float band = smoothstep(0.86, 0.9, roll) * (1.0 - smoothstep(0.92, 1.0, roll));
        band *= (1.0 - smoothstep(0.08, 0.3, depth)) * step(0.45, n);
        float foam = max(rim, band * 0.85);
        col = mix(col, uFoam, foam);

        float alpha = mix(0.72, 1.0, smoothstep(0.0, 1.2, depth));
        alpha = max(alpha, foam);

        float fogT = smoothstep(uFogNear, uFogFar, dist);
        vec3 fogCol = horizonColor(-V, uSunDir, uHorizon, uHorizonSun);
        col = mix(col, fogCol, fogT);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    uniforms: {
      uDeep: { value: new THREE.Color("#0b5f96") },
      uDepth: { value: createDepthTexture() },
      uDepthOrigin: { value: ISLAND_CENTER.clone() },
      uDepthSize: { value: TERRAIN_SIZE },
      uFoam: { value: new THREE.Color("#f7fbfb") },
      uFogFar: { value: FOG.far },
      uFogNear: { value: FOG.near },
      uHorizon: { value: SKY_COLORS.horizon },
      uHorizonSun: { value: SKY_COLORS.horizonSun },
      uShallow: { value: new THREE.Color("#22cfc3") },
      uSkyTop: { value: SKY_COLORS.mid },
      uSunColor: { value: SKY_COLORS.sun },
      uSunDir: { value: sunDir },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorld;
      varying vec2 vGrad;
      ${SWELL_GLSL}

      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec2 grad;
        world.y += swell(world.xz, uTime, grad);
        vWorld = world.xyz;
        vGrad = grad;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
  });

  const geo = new THREE.PlaneGeometry(1600, 1600, 320, 320);
  geo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(geo, material);
  water.position.set(ISLAND_CENTER.x - 60, 0, ISLAND_CENTER.y - 60);
  return water;
}
