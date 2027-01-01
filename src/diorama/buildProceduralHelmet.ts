import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Procedural glossy full-face motorcycle helmet with recessed dark glass visor,
 * chin bar, rear aero spoiler, top air vents, neck collar trim & visor pivot pins.
 * Zero external assets, crisp physical clearcoat + glass reflections!
 */

export interface ProceduralHelmetRig {
  group: THREE.Group;
  shellMat: THREE.MeshPhysicalMaterial;
  setColor: (hex: string) => void;
  dispose: () => void;
}

function normForMerge(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const non = g.index ? g.toNonIndexed() : g.clone();
  if (!non.attributes.normal) non.computeVertexNormals();
  for (const attr of Object.keys(non.attributes)) {
    if (attr !== 'position' && attr !== 'normal') non.deleteAttribute(attr);
  }
  g.dispose();
  return non;
}

export function buildProceduralHelmet(initialHex: string): ProceduralHelmetRig {
  const group = new THREE.Group();
  group.name = 'procedural-full-face-helmet';

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialHex),
    metalness: 0.25,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.4,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0c1722'),
    roughness: 0.04,
    metalness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.72,
    envMapIntensity: 1.8,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1c1b1d'),
    roughness: 0.85,
    metalness: 0.15,
  });
  mats.push(shellMat, visorMat, rubberMat);

  // Merge painted shell (dome + chin bar) into 1 draw call
  const domeGeo = new THREE.SphereGeometry(0.155, 24, 18);
  domeGeo.scale(0.92, 0.96, 1.12);
  domeGeo.translate(0, 0.14, 0);
  const chinGeo = new THREE.CylinderGeometry(0.118, 0.105, 0.11, 18, 1, false, -Math.PI * 0.45, Math.PI * 0.9);
  chinGeo.scale(0.96, 1, 1.25);
  chinGeo.rotateX(0.22);
  chinGeo.translate(0, 0.068, 0.068);
  const shellMerged = mergeGeometries([normForMerge(domeGeo), normForMerge(chinGeo)], false)!;
  geos.push(shellMerged);
  group.add(new THREE.Mesh(shellMerged, shellMat));

  // Recessed dark glass visor curved symmetrically across the front face (+Z) (1 draw call)
  const visorGeo = new THREE.SphereGeometry(0.158, 24, 14, Math.PI * 0.16, Math.PI * 0.68, Math.PI * 0.3, Math.PI * 0.3);
  visorGeo.scale(0.94, 0.98, 1.13);
  visorGeo.translate(0, 0.142, 0.008);
  geos.push(visorGeo);
  group.add(new THREE.Mesh(visorGeo, visorMat));

  // Merge collar trim, spoiler, vents & visor pivot pins into 1 draw call (total helmet = 3 draw calls!)
  const trimGeo = new THREE.TorusGeometry(0.118, 0.016, 8, 22);
  trimGeo.scale(0.95, 1.15, 1);
  trimGeo.rotateX(Math.PI / 2);
  trimGeo.translate(0, 0.018, 0.008);
  const spoilerGeo = new THREE.BoxGeometry(0.155, 0.022, 0.08);
  spoilerGeo.rotateX(0.38);
  spoilerGeo.translate(0, 0.165, -0.158);
  const ventL = new THREE.BoxGeometry(0.032, 0.018, 0.075);
  ventL.rotateX(0.24);
  ventL.translate(-0.048, 0.275, 0.012);
  const ventR = new THREE.BoxGeometry(0.032, 0.018, 0.075);
  ventR.rotateX(0.24);
  ventR.translate(0.048, 0.275, 0.012);
  const chinVent = new THREE.BoxGeometry(0.068, 0.018, 0.022);
  chinVent.translate(0, 0.056, 0.188);
  const pinL = new THREE.CylinderGeometry(0.016, 0.016, 0.016, 10);
  pinL.rotateZ(Math.PI / 2);
  pinL.translate(-0.144, 0.142, 0.036);
  const pinR = new THREE.CylinderGeometry(0.016, 0.016, 0.016, 10);
  pinR.rotateZ(Math.PI / 2);
  pinR.translate(0.144, 0.142, 0.036);
  const trimMerged = mergeGeometries(
    [trimGeo, spoilerGeo, ventL, ventR, chinVent, pinL, pinR].map(normForMerge),
    false,
  )!;
  geos.push(trimMerged);
  group.add(new THREE.Mesh(trimMerged, rubberMat));

  return {
    group,
    shellMat,
    setColor: (hex: string) => {
      shellMat.color.set(hex);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
