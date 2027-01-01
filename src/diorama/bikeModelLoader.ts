import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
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
