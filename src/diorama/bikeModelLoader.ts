import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BIKE_MODEL_URL } from './offDutyData';

/**
 * Shared lazy loader for /models/bike.glb with real fetch ReadableStream progress (0..100%).
 * Caches the parsed GLTF promise so the Garage and Endless Ride share one download!
 */

export interface LoadedBikeRig {
  root: THREE.Group;
  paintMaterials: THREE.MeshPhysicalMaterial[];
  frontWheel: THREE.Object3D | null;
  rearWheel: THREE.Object3D | null;
  fork: THREE.Object3D | null;
  sideStand: THREE.Object3D | null;
  headlightMeshes: THREE.Mesh[];
  tailLightMeshes: THREE.Mesh[];
  dispose: () => void;
}

type ProgressListener = (pct: number) => void;

let cachedGltf: GLTF | null = null;
let loadPromise: Promise<GLTF> | null = null;
let lastProgress = 0;
const listeners = new Set<ProgressListener>();

function emitProgress(pct: number): void {
  lastProgress = Math.max(0, Math.min(100, Math.round(pct)));
  listeners.forEach((fn) => fn(lastProgress));
}

export function subscribeBikeProgress(fn: ProgressListener): () => void {
  listeners.add(fn);
  fn(lastProgress);
  return () => {
    listeners.delete(fn);
  };
}

export function getCachedBikeGltf(): GLTF | null {
  return cachedGltf;
}

export function loadBikeGltf(): Promise<GLTF> {
  if (cachedGltf) {
    emitProgress(100);
    return Promise.resolve(cachedGltf);
  }
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    emitProgress(4);
    const res = await fetch(BIKE_MODEL_URL);
    if (!res.ok) throw new Error(`Failed to fetch ${BIKE_MODEL_URL}: ${res.status}`);
    const total = Number(res.headers.get('content-length') || 3603788);
    let arrayBuffer: ArrayBuffer;

    if (res.body) {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          emitProgress(Math.min(92, (received / Math.max(1, total)) * 90));
        }
      }
      const merged = new Uint8Array(received);
      let offset = 0;
      for (const ch of chunks) {
        merged.set(ch, offset);
        offset += ch.byteLength;
      }
      arrayBuffer = merged.buffer;
    } else {
      arrayBuffer = await res.arrayBuffer();
      emitProgress(90);
    }

    const loader = new GLTFLoader();
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      loader.parse(arrayBuffer, '/models/', resolve, reject);
    });
    cachedGltf = gltf;
    emitProgress(100);
    return gltf;
  })().catch((err) => {
    loadPromise = null;
    throw err;
  });

  return loadPromise;
}

function classifyMaterial(
  mat: THREE.Material,
  paintHex: string,
): { mat: THREE.Material; isPaint: boolean; isHeadlight: boolean; isTailLight: boolean } {
  const name = (mat.name || '').toLowerCase();
  const src = mat as THREE.MeshStandardMaterial;

  // Glossy clearcoat main body fairing paint (Paint_White is the main body on sport-motorcycle.glb!)
  if (name === 'paint_white' || name === 'paint_crimson' || name.includes('paint_primary')) {
    const isAccent = name === 'paint_crimson';
    return {
      mat: new THREE.MeshPhysicalMaterial({
        name: mat.name,
        color: isAccent ? new THREE.Color('#F7C843') : new THREE.Color(paintHex),
        metalness: isAccent ? 0.55 : 0.42,
        roughness: isAccent ? 0.22 : 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.45,
      }),
      isPaint: !isAccent,
      isHeadlight: false,
      isTailLight: false,
    };
  }

  // Secondary clearcoat gloss black panels
  if (name === 'paint_black') {
    return {
      mat: new THREE.MeshPhysicalMaterial({
        name: mat.name,
        color: src.color?.clone() ?? new THREE.Color('#121315'),
        metalness: 0.18,
        roughness: 0.18,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.2,
      }),
      isPaint: false,
      isHeadlight: false,
      isTailLight: false,
    };
  }

  // Chrome & brushed metals
  if (name === 'fork_slide' || name === 'mirror' || name === 'alu' || name === 'steel' || name === 'exhaust' || name === 'titanium' || name === 'chain') {
    return {
      mat: new THREE.MeshStandardMaterial({
        name: mat.name,
        color: src.color?.clone() ?? new THREE.Color('#c5cad0'),
        metalness: name === 'fork_slide' || name === 'mirror' ? 0.98 : 0.88,
        roughness: name === 'fork_slide' || name === 'mirror' ? 0.06 : 0.24,
        envMapIntensity: 1.4,
      }),
      isPaint: false,
      isHeadlight: false,
      isTailLight: false,
    };
  }

  // Tinted glass windscreen
  if (name === 'screen') {
    return {
      mat: new THREE.MeshPhysicalMaterial({
        name: mat.name,
        color: new THREE.Color('#1c2a34'),
        transparent: true,
        opacity: 0.56,
        roughness: 0.05,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.5,
      }),
      isPaint: false,
      isHeadlight: false,
      isTailLight: false,
    };
  }

  // Matte tyres, seat & rubber
  if (name.includes('tyre') || name.includes('tire') || name.includes('rubber') || name.includes('tread') || name === 'side' || name === 'pad' || name === 'gasket' || name === 'seat_black') {
    const cloned = src.clone();
    cloned.roughness = 0.9;
    cloned.metalness = 0.02;
    return { mat: cloned, isPaint: false, isHeadlight: false, isTailLight: false };
  }

  // Headlight LED & Projector
  if (name === 'lamp_led' || name === 'projector') {
    return {
      mat: new THREE.MeshStandardMaterial({
        name: mat.name,
        color: new THREE.Color('#eef6ff'),
        emissive: new THREE.Color('#fff1c2'),
        emissiveIntensity: 1.8,
        roughness: 0.12,
        metalness: 0.1,
      }),
      isPaint: false,
      isHeadlight: true,
      isTailLight: false,
    };
  }

  // Tail light red
  if (name === 'lamp_red') {
    return {
      mat: new THREE.MeshStandardMaterial({
        name: mat.name,
        color: new THREE.Color('#c8101c'),
        emissive: new THREE.Color('#ff2b2b'),
        emissiveIntensity: 2.0,
        roughness: 0.14,
        metalness: 0.05,
      }),
      isPaint: false,
      isHeadlight: false,
      isTailLight: true,
    };
  }

  // Everything else: clone safely so we can dispose independently
  const cloned = mat.clone();
  return { mat: cloned, isPaint: false, isHeadlight: false, isTailLight: false };
}

function toVertexColorNonIndexed(
  mesh: THREE.Mesh,
  rootInverse: THREE.Matrix4,
  fallbackColor: THREE.Color,
): THREE.BufferGeometry | null {
  const srcGeo = mesh.geometry;
  if (!srcGeo || !srcGeo.attributes.position) return null;
  const g = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
  // Keep only position + normal so mergeGeometries succeeds cleanly across every sub-mesh
  if (!g.attributes.normal) g.computeVertexNormals();
  for (const attr of Object.keys(g.attributes)) {
    if (attr !== 'position' && attr !== 'normal') {
      g.deleteAttribute(attr);
    }
  }
  const rel = new THREE.Matrix4().multiplyMatrices(rootInverse, mesh.matrixWorld);
  g.applyMatrix4(rel);
  const count = g.attributes.position.count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = fallbackColor.r;
    arr[i * 3 + 1] = fallbackColor.g;
    arr[i * 3 + 2] = fallbackColor.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/**
 * Instantiates a compact 5-draw-call clone of the exact bike.glb (ALL 85,525 triangles!)
 * for use directly inside the diorama island without exceeding the 150 draw-call budget.
 * Only `paintMaterials` (Paint_White fairing) changes colour — tyres, chrome, and glass stay untouched!
 */
export function instantiateCompactIslandBike(gltf: GLTF, paintHex: string): LoadedBikeRig {
  const srcRoot = gltf.scene;
  srcRoot.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(srcRoot.matrixWorld).invert();

  const paintGeos: THREE.BufferGeometry[] = [];
  const chromeGeos: THREE.BufferGeometry[] = [];
  const matteGeos: THREE.BufferGeometry[] = [];
  const glassGeos: THREE.BufferGeometry[] = [];
  const lightGeos: THREE.BufferGeometry[] = [];

  srcRoot.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || Array.isArray(obj.material)) return;
    const mat = obj.material as THREE.MeshStandardMaterial;
    const nm = (mat.name || '').toLowerCase();
    const baseCol = mat.color?.clone() ?? new THREE.Color('#808080');

    // Keep Paint_Crimson as crisp dark/gold accent inside matte/chrome bucket; ONLY Paint_White is recolourable paint!
    if (nm === 'paint_white' || nm.includes('paint_primary')) {
      const g = toVertexColorNonIndexed(obj, rootInv, new THREE.Color('#ffffff'));
      if (g) paintGeos.push(g);
    } else if (nm === 'screen') {
      const g = toVertexColorNonIndexed(obj, rootInv, new THREE.Color('#1c2a34'));
      if (g) glassGeos.push(g);
    } else if (nm === 'lamp_led' || nm === 'projector') {
      const g = toVertexColorNonIndexed(obj, rootInv, new THREE.Color('#fff1c2'));
      if (g) lightGeos.push(g);
    } else if (nm === 'lamp_red') {
      const g = toVertexColorNonIndexed(obj, rootInv, new THREE.Color('#ff2b2b'));
      if (g) lightGeos.push(g);
    } else if (nm === 'lamp_amber') {
      const g = toVertexColorNonIndexed(obj, rootInv, new THREE.Color('#ff8c1a'));
      if (g) lightGeos.push(g);
    } else if (
      nm === 'fork_slide' ||
      nm === 'mirror' ||
      nm === 'alu' ||
      nm === 'steel' ||
      nm === 'exhaust' ||
      nm === 'titanium' ||
      nm === 'chain' ||
      nm === 'fork_gold' ||
      nm === 'anod_gold' ||
      nm === 'disc'
    ) {
      const g = toVertexColorNonIndexed(obj, rootInv, baseCol);
      if (g) chromeGeos.push(g);
    } else if (nm === 'paint_crimson') {
      const g = toVertexColorNonIndexed(obj, rootInv, new THREE.Color('#F7C843'));
      if (g) chromeGeos.push(g);
    } else {
      // Matte tyres, rubber, seat, frame, alloy, plastic, calipers, engine, radiator, plate
      // Textured materials (Tread, Side, Rubber, Seat_Black, Cast_Black, etc.) have white baseColorFactor
      // because their real dark colour lives in the JPEG map, so supply accurate dark vertex colours!
      let matteCol = baseCol;
      if (nm.includes('tread') || nm.includes('tyre') || nm.includes('tire') || nm.includes('rubber') || nm.includes('sidewall')) {
        matteCol = new THREE.Color('#191a1c');
      } else if (nm === 'seat_black' || nm === 'cast_black' || nm === 'engine_black' || nm === 'carbon' || nm === 'plastic') {
        matteCol = new THREE.Color('#202226');
      } else if (nm === 'radiator') {
        matteCol = new THREE.Color('#3b4046');
      } else if (nm === 'plate') {
        matteCol = new THREE.Color('#dcdcdc');
      } else if (nm === 'dials') {
        matteCol = new THREE.Color('#1f2429');
      }
      const g = toVertexColorNonIndexed(obj, rootInv, matteCol);
      if (g) matteGeos.push(g);
    }
  });

  const root = new THREE.Group();
  root.name = 'compact-island-bike-glb';
  const createdGeos: THREE.BufferGeometry[] = [];
  const createdMats: THREE.Material[] = [];
  const paintMaterials: THREE.MeshPhysicalMaterial[] = [];

  const paintMat = new THREE.MeshPhysicalMaterial({
    name: 'Island_Paint_Primary',
    color: new THREE.Color(paintHex),
    metalness: 0.42,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35,
  });
  paintMaterials.push(paintMat);
  createdMats.push(paintMat);

  if (paintGeos.length) {
    const m = mergeGeometries(paintGeos, false)!;
    paintGeos.forEach((g) => g.dispose());
    createdGeos.push(m);
    root.add(new THREE.Mesh(m, paintMat));
  }
  if (chromeGeos.length) {
    const m = mergeGeometries(chromeGeos, false)!;
    chromeGeos.forEach((g) => g.dispose());
    createdGeos.push(m);
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.9,
      roughness: 0.18,
      envMapIntensity: 1.35,
    });
    createdMats.push(mat);
    root.add(new THREE.Mesh(m, mat));
  }
  if (matteGeos.length) {
    const m = mergeGeometries(matteGeos, false)!;
    matteGeos.forEach((g) => g.dispose());
    createdGeos.push(m);
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.1,
      roughness: 0.88,
    });
    createdMats.push(mat);
    root.add(new THREE.Mesh(m, mat));
  }
  if (glassGeos.length) {
    const m = mergeGeometries(glassGeos, false)!;
    glassGeos.forEach((g) => g.dispose());
    createdGeos.push(m);
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#1c2a34'),
      transparent: true,
      opacity: 0.56,
      roughness: 0.05,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    createdMats.push(mat);
    root.add(new THREE.Mesh(m, mat));
  }
  const headlightMeshes: THREE.Mesh[] = [];
  if (lightGeos.length) {
    const m = mergeGeometries(lightGeos, false)!;
    lightGeos.forEach((g) => g.dispose());
    createdGeos.push(m);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    createdMats.push(mat);
    const mesh = new THREE.Mesh(m, mat);
    headlightMeshes.push(mesh);
    root.add(mesh);
  }

  return {
    root,
    paintMaterials,
    frontWheel: null,
    rearWheel: null,
    fork: null,
    sideStand: null,
    headlightMeshes,
    tailLightMeshes: [],
    dispose: () => {
      createdGeos.forEach((g) => g.dispose());
      createdMats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Instantiates a fresh clone of the parsed bike.glb with upgraded physical materials.
 * Note: Bike model faces +Z in raw coordinates; we rotate it neatly so caller chooses orientation.
 */
export function instantiateSportBike(
  gltf: GLTF,
  paintHex: string,
  options?: { hideSideStand?: boolean; castShadow?: boolean },
): LoadedBikeRig {
  const root = gltf.scene.clone(true);
  const paintMaterials: THREE.MeshPhysicalMaterial[] = [];
  const createdMaterials: THREE.Material[] = [];
  const headlightMeshes: THREE.Mesh[] = [];
  const tailLightMeshes: THREE.Mesh[] = [];

  // Map original material uuid -> upgraded material instance for this clone (reduces GPU state churn!)
  const matCache = new Map<string, ReturnType<typeof classifyMaterial>>();

  let frontWheel: THREE.Object3D | null = null;
  let rearWheel: THREE.Object3D | null = null;
  let fork: THREE.Object3D | null = null;
  let sideStand: THREE.Object3D | null = null;

  root.traverse((obj) => {
    const nm = obj.name;
    if (nm === 'Wheel_Front') frontWheel = obj;
    else if (nm === 'Wheel_Rear') rearWheel = obj;
    else if (nm === 'Fork') fork = obj;
    else if (nm === 'Side_Stand') sideStand = obj;

    if (obj instanceof THREE.Mesh) {
      if (options?.castShadow) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
      const orig = obj.material;
      if (orig && !Array.isArray(orig)) {
        let entry = matCache.get(orig.uuid);
        if (!entry) {
          entry = classifyMaterial(orig, paintHex);
          matCache.set(orig.uuid, entry);
          createdMaterials.push(entry.mat);
          if (entry.isPaint) {
            paintMaterials.push(entry.mat as THREE.MeshPhysicalMaterial);
          }
        }
        obj.material = entry.mat;
        if (entry.isHeadlight) headlightMeshes.push(obj);
        if (entry.isTailLight) tailLightMeshes.push(obj);
      }
    }
  });

  if (options?.hideSideStand && sideStand) {
    (sideStand as THREE.Object3D).visible = false;
  }

  return {
    root,
    paintMaterials,
    frontWheel,
    rearWheel,
    fork,
    sideStand,
    headlightMeshes,
    tailLightMeshes,
    dispose: () => {
      createdMaterials.forEach((m) => m.dispose());
    },
  };
}
