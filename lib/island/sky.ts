import * as THREE from "three";

import { HORIZON_GLSL, NOISE_GLSL } from "./glsl";

export const SKY_COLORS = {
  horizon: new THREE.Color("#cbe7f1"),
  horizonSun: new THREE.Color("#ffc98c"),
  mid: new THREE.Color("#7cbfea"),
  sun: new THREE.Color("#fff1d6"),
  top: new THREE.Color("#2a72cc"),
};

export function createSky(sunDir: THREE.Vector3) {
  const material = new THREE.ShaderMaterial({
    depthWrite: false,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uHorizonSun;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vDir;
      ${NOISE_GLSL}
      ${HORIZON_GLSL}

      void main() {
        vec3 d = normalize(vDir);
        float y = max(d.y, 0.0);
        float sunDot = max(dot(d, uSunDir), 0.0);

        vec3 horizon = horizonColor(d, uSunDir, uHorizon, uHorizonSun);
        vec3 col = mix(horizon, uMid, smoothstep(0.0, 0.2, y));
        col = mix(col, uTop, smoothstep(0.18, 0.75, y));

        // Puffy, slightly posterised clouds drifting along the horizon.
        if (d.y > 0.0) {
          vec2 uv = d.xz / (d.y + 0.15) * 0.9 + vec2(uTime * 0.006, uTime * 0.0025);
          float n = fbm(uv * 1.4);
          float body = smoothstep(0.58, 0.64, n);
          float core = smoothstep(0.64, 0.74, n);
          float fade = smoothstep(0.0, 0.06, d.y) * (1.0 - smoothstep(0.25, 0.6, d.y));
          vec3 lit = vec3(1.05, 1.0, 0.96) + uSunColor * pow(sunDot, 6.0) * 0.8;
          vec3 shade = mix(horizon, vec3(0.75, 0.8, 0.9), 0.5);
          vec3 cloudCol = mix(shade, lit, 0.55 + core * 0.45);
          col = mix(col, cloudCol, body * fade * 0.9);
        }

        // Layered sun glow, then a hot disc that the bloom pass turns into a halo.
        col += uSunColor * (pow(sunDot, 8.0) * 0.16 + pow(sunDot, 64.0) * 0.4 + pow(sunDot, 700.0) * 1.6);
        col += uSunColor * smoothstep(0.99955, 0.9998, sunDot) * 30.0;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    uniforms: {
      uHorizon: { value: SKY_COLORS.horizon },
      uHorizonSun: { value: SKY_COLORS.horizonSun },
      uMid: { value: SKY_COLORS.mid },
      uSunColor: { value: SKY_COLORS.sun },
      uSunDir: { value: sunDir },
      uTime: { value: 0 },
      uTop: { value: SKY_COLORS.top },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }
    `,
  });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), material);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  return sky;
}
