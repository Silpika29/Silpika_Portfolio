import * as THREE from 'three';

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
    color: new THREE.Color('#191819'),
    roughness: 0.88,
    metalness: 0.05,
  });
  const metalPinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c8cdd2'),
    roughness: 0.18,
    metalness: 0.92,
  });
  mats.push(shellMat, visorMat, rubberMat, metalPinMat);

  // Sculpted main dome slightly elongated front-to-back (+Z = front)
  const domeGeo = new THREE.SphereGeometry(0.155, 28, 22);
  domeGeo.scale(0.92, 0.96, 1.12);
  geos.push(domeGeo);
  const dome = new THREE.Mesh(domeGeo, shellMat);
  dome.position.set(0, 0.14, 0);
  group.add(dome);

  // Lower chin bar extending forward (+Z)
  const chinGeo = new THREE.CylinderGeometry(0.118, 0.105, 0.11, 20, 1, false, -Math.PI * 0.45, Math.PI * 0.9);
  chinGeo.scale(0.96, 1, 1.25);
  geos.push(chinGeo);
  const chin = new THREE.Mesh(chinGeo, shellMat);
  chin.position.set(0, 0.068, 0.068);
  chin.rotation.x = 0.22;
  group.add(chin);

  // Recessed dark glass visor curved symmetrically across the front face (+Z)
  const visorGeo = new THREE.SphereGeometry(0.158, 28, 16, Math.PI * 0.16, Math.PI * 0.68, Math.PI * 0.3, Math.PI * 0.3);
  visorGeo.scale(0.94, 0.98, 1.13);
  geos.push(visorGeo);
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 0.142, 0.008);
  visor.rotation.y = 0; // SphereGeometry phi=PI/2 faces +Z directly!
  group.add(visor);

  // Visor upper/lower gasket trim & side pivot pins
  const trimGeo = new THREE.TorusGeometry(0.118, 0.016, 10, 26);
  trimGeo.scale(0.95, 1.15, 1);
  geos.push(trimGeo);
  const neckTrim = new THREE.Mesh(trimGeo, rubberMat);
  neckTrim.rotation.x = Math.PI / 2;
  neckTrim.position.set(0, 0.018, 0.008);
  group.add(neckTrim);

  // Rear aerodynamic spoiler lip
  const spoilerGeo = new THREE.BoxGeometry(0.155, 0.022, 0.08);
  geos.push(spoilerGeo);
  const spoiler = new THREE.Mesh(spoilerGeo, rubberMat);
  spoiler.position.set(0, 0.165, -0.158);
  spoiler.rotation.x = 0.38;
  group.add(spoiler);

  // Two sleek top intake air vents
  const ventGeo = new THREE.BoxGeometry(0.032, 0.018, 0.075);
  geos.push(ventGeo);
  [-0.048, 0.048].forEach((vx) => {
    const v = new THREE.Mesh(ventGeo, rubberMat);
    v.position.set(vx, 0.275, 0.012);
    v.rotation.x = 0.24;
    group.add(v);
  });

  // Chin vent slot
  const chinVentGeo = new THREE.BoxGeometry(0.068, 0.018, 0.022);
  geos.push(chinVentGeo);
  const chinVent = new THREE.Mesh(chinVentGeo, rubberMat);
  chinVent.position.set(0, 0.056, 0.188);
  group.add(chinVent);

  // Metallic visor pivot pins
  const pinGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.016, 12);
  pinGeo.rotateZ(Math.PI / 2);
  geos.push(pinGeo);
  [-0.144, 0.144].forEach((px) => {
    const p = new THREE.Mesh(pinGeo, metalPinMat);
    p.position.set(px, 0.142, 0.036);
    group.add(p);
  });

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
