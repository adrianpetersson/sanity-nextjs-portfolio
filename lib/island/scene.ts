import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

import { fbm, mulberry32 } from "./noise";
import { createSky, SKY_COLORS } from "./sky";
import { createWater, FOG } from "./water";

// The island is modelled and lit in Blender (blender/build_island.py) and its
// lighting baked into textures and vertex colours (blender/bake_export.py).
// Baked light is stored at half strength so bright sand survives 8 bits.
const BAKE_SCALE = 2;

// Sun low over the sea, left of the opening view. The baked light comes from
// a little further round (SUN_AZ in blender/build_island.py) so shadows fall
// across the beach instead of straight at the camera.
const SUN_AZIMUTH = THREE.MathUtils.degToRad(-10);

const sunDirection = (elevationDeg: number) => {
  const e = THREE.MathUtils.degToRad(elevationDeg);
  return new THREE.Vector3(
    Math.cos(SUN_AZIMUTH) * Math.cos(e),
    Math.sin(e),
    Math.sin(SUN_AZIMUTH) * Math.cos(e)
  );
};

function createDistantIsland(rng: () => number, width: number, height: number) {
  const geo = new THREE.SphereGeometry(
    1,
    48,
    16,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2
  );
  const pos = geo.attributes.position;
  const seed = rng() * 50;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const n = fbm(x * 2.2 + seed, z * 2.2 + 1, 4);
    pos.setY(i, Math.pow(pos.getY(i), 1.6) * (0.6 + n * 0.9));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshLambertMaterial({ color: "#3f7a45", flatShading: true })
  );
  mesh.scale.set(width, height, width * 0.6);
  mesh.position.y = -0.5;
  return mesh;
}

function createGull() {
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [0, 0, 0.12, 0, 0, -0.12, 0.9, 0.05, -0.05],
      3
    )
  );
  const material = new THREE.MeshBasicMaterial({
    color: "#f4f4f0",
    side: THREE.DoubleSide,
  });
  const gull = new THREE.Group();
  const left = new THREE.Mesh(wingGeo, material);
  const right = new THREE.Mesh(wingGeo, material);
  right.scale.x = -1;
  gull.add(left, right);
  return { gull, left, right };
}

const srgbToLinear = (c: number) =>
  c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

export function createIslandScene(
  container: HTMLElement,
  onReady?: () => void
) {
  const width = container.clientWidth;
  const height = container.clientHeight;

  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.0;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(SKY_COLORS.horizon, FOG.near, FOG.far);

  // Standing in the shallows, looking east along the beach.
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 2000);
  camera.position.set(-4, 2.4, -9);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(3.3, 2.3, -5.75);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.enablePan = false;
  controls.minDistance = 3;
  controls.maxDistance = 40;
  controls.minPolarAngle = 0.6;
  controls.maxPolarAngle = 1.55;
  controls.rotateSpeed = 0.5;
  controls.zoomSpeed = 0.6;

  const skySun = sunDirection(8);
  const sky = createSky(skySun);
  scene.add(sky);
  const water = createWater(skySun);
  scene.add(water);

  // Only the far-off islands use live light; the main island is baked.
  const sunLight = new THREE.DirectionalLight("#ffe6c4", 2.2);
  sunLight.position.copy(sunDirection(30));
  scene.add(sunLight, new THREE.HemisphereLight("#bfe3ff", "#3f7a45", 0.9));

  let swayCrowns: (time: number) => void = () => {};
  const bark = new THREE.TextureLoader().load("/island/bark.jpg");
  bark.colorSpace = THREE.SRGBColorSpace;
  bark.wrapS = THREE.RepeatWrapping;
  bark.wrapT = THREE.RepeatWrapping;
  bark.flipY = false; // glTF UV convention, like the textures inside the GLB
  bark.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const draco = new DRACOLoader().setDecoderPath("/draco/");
  new GLTFLoader().setDRACOLoader(draco).load("/island/island.glb", (gltf) => {
    swayCrowns = applyBakedLighting(gltf.scene, bark);
    scene.add(gltf.scene);
    draco.dispose();
    onReady?.();
  });

  const rng = mulberry32(7);
  [
    { s: [110, 40], x: 460, z: -110 },
    { s: [60, 22], x: 300, z: -320 },
    { s: [80, 30], x: -380, z: -60 },
    { s: [120, 45], x: 120, z: -480 },
  ].forEach(({ s, x, z }) => {
    const isle = createDistantIsland(rng, s[0], s[1]);
    isle.position.x = x;
    isle.position.z = z;
    isle.rotation.y = rng() * Math.PI;
    scene.add(isle);
  });

  const gulls = Array.from({ length: 5 }, (_, i) => {
    const g = createGull();
    scene.add(g.gull);
    return {
      ...g,
      phase: i * 1.3,
      radius: 18 + i * 6,
      speed: 0.08 + i * 0.012,
      y: 14 + i * 2.5,
    };
  });

  const renderTarget = new THREE.WebGLRenderTarget(width, height, {
    samples: 4,
    type: THREE.HalfFloatType,
  });
  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(
    new UnrealBloomPass(new THREE.Vector2(width / 2, height / 2), 0.3, 0.5, 1.4)
  );
  composer.addPass(new OutputPass());

  const clock = new THREE.Clock();
  const frame = (t = clock.getElapsedTime()) => {
    controls.update();
    sky.position.copy(camera.position);
    (sky.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
    (water.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
    swayCrowns(t);
    for (const g of gulls) {
      const a = t * g.speed + g.phase;
      g.gull.position.set(
        25 + Math.cos(a) * g.radius,
        g.y + Math.sin(t * 0.7 + g.phase) * 1.5,
        -28 + Math.sin(a) * g.radius
      );
      g.gull.rotation.y = -a;
      const flap = Math.sin(t * 5 + g.phase * 3) * 0.45;
      g.left.rotation.z = flap;
      g.right.rotation.z = -flap;
    }
    composer.render();
  };
  renderer.setAnimationLoop(() => frame());
  if (process.env.NODE_ENV === "development") {
    Object.assign(window, {
      __island: { camera, controls, frame, renderer, scene },
    });
  }

  const onResize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
  };
  window.addEventListener("resize", onResize);

  return () => {
    window.removeEventListener("resize", onResize);
    renderer.setAnimationLoop(null);
    controls.dispose();
    composer.dispose();
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const materials = Array.isArray(obj.material)
          ? obj.material
          : [obj.material];
        for (const m of materials) {
          for (const value of Object.values(m))
            if (value instanceof THREE.Texture) value.dispose();
          m.dispose();
        }
      }
    });
    renderer.dispose();
    renderer.domElement.remove();
  };
}

/** Swaps the exported PBR materials for unlit ones that show the bake as-is. */
function applyBakedLighting(root: THREE.Object3D, bark: THREE.Texture) {
  const gain = new THREE.Color(BAKE_SCALE, BAKE_SCALE, BAKE_SCALE);
  const crowns: { mesh: THREE.Object3D; phase: number }[] = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const src = obj.material as THREE.MeshStandardMaterial;
    const textured = Boolean(src.map);
    // Trunks were baked with a white albedo: their light (vertex colours)
    // is multiplied by the bark texture here.
    const trunk = obj.name.startsWith("PalmTrunk");
    if (!textured) linearizeColors(obj.geometry);
    obj.material = new THREE.MeshBasicMaterial({
      color: gain,
      map: trunk ? bark : src.map,
      side: textured || trunk ? THREE.FrontSide : THREE.DoubleSide,
      vertexColors: !textured,
    });
    src.dispose();
    if (obj.name.startsWith("PalmCrown"))
      crowns.push({ mesh: obj, phase: crowns.length * 1.7 });
  });
  return (time: number) => {
    for (const { mesh, phase } of crowns) {
      mesh.rotation.x = Math.sin(time * 0.6 + phase) * 0.025;
      mesh.rotation.z = Math.sin(time * 0.45 + phase * 1.3) * 0.035;
    }
  };
}

/**
 * Blender's glTF exporter writes colour attributes sRGB-encoded, while three
 * reads them as linear; decode once so the baked light keeps its strength.
 */
function linearizeColors(geometry: THREE.BufferGeometry) {
  const color = geometry.getAttribute("color");
  const linear = new Float32Array(color.count * 3);
  for (let i = 0; i < color.count; i++) {
    linear[i * 3] = srgbToLinear(color.getX(i));
    linear[i * 3 + 1] = srgbToLinear(color.getY(i));
    linear[i * 3 + 2] = srgbToLinear(color.getZ(i));
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(linear, 3));
}
