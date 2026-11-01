import * as THREE from "three";

import { fbm } from "./noise";

// Island shape shared with the Blender build (blender/build_island.py ports
// this file). The island itself is a baked model; the site only uses the shape
// to tell the water shader how deep the sea is around it.
export const ISLAND_CENTER = new THREE.Vector2(30, 30);
export const TERRAIN_SIZE = 170;

function rawRadius(angle: number) {
  return (
    46 +
    (fbm(Math.cos(angle) * 1.4 + 3.1, Math.sin(angle) * 1.4 + 7.3) - 0.5) * 16
  );
}

// Shift the coast so the lounger at the origin always lands ~6 m inland.
const ORIGIN_ANGLE = Math.atan2(-ISLAND_CENTER.y, -ISLAND_CENTER.x);
const RADIUS_OFFSET = 48.5 - rawRadius(ORIGIN_ANGLE);

/**
 * Ground height around the island packed into a texture, so the ocean shader
 * can measure depth under the moving surface: turquoise shallows, and foam
 * where the swell washes up the sand. Stored as (height + 4) / 5.
 */
export function createDepthTexture(size = 256) {
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = ISLAND_CENTER.x + ((i + 0.5) / size - 0.5) * TERRAIN_SIZE;
      const z = ISLAND_CENTER.y + ((j + 0.5) / size - 0.5) * TERRAIN_SIZE;
      const h = Math.min(1, Math.max(-4, getHeight(x, z)));
      const v = Math.round(((h + 4) / 5) * 255);
      const k = (j * size + i) * 4;
      data[k] = v;
      data[k + 1] = v;
      data[k + 2] = v;
      data[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function getHeight(x: number, z: number) {
  const s = inland(x, z);
  if (s < 0) return -9 * (1 - Math.exp(s * 0.024));
  const beach =
    s * 0.085 + (fbm(x * 0.25, z * 0.25) - 0.5) * 0.12 * smoothstep(0, 4, s);
  const hill =
    hillFactor(x, z) * (5 + fbm(x * 0.035 + 2, z * 0.035 + 9, 5) * 18);
  return beach + hill;
}

function hillFactor(x: number, z: number) {
  return smoothstep(13, 38, inland(x, z));
}

/** Signed distance inland from the coastline, in metres (negative = sea). */
function inland(x: number, z: number) {
  const dx = x - ISLAND_CENTER.x;
  const dz = z - ISLAND_CENTER.y;
  const d = Math.hypot(dx, dz);
  const r = rawRadius(Math.atan2(dz, dx)) + RADIUS_OFFSET;
  return r - d + (fbm(x * 0.07 + 11, z * 0.07 - 4) - 0.5) * 3;
}

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
