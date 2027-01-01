import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  getCachedBikeGltf,
  instantiateCompactIslandBike,
  loadBikeGltf,
  type LoadedBikeRig,
} from '../bikeModelLoader';
import { buildProceduralHelmet } from '../buildProceduralHelmet';
import {
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

function makeNeonSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#181316';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#FF5C8D';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.shadowColor = '#FF5C8D';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#FFE3EE';
  ctx.font = 'bold italic 56px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('I love bikes', 256, 66);
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeToolWallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#363C3F';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = 'rgba(20,24,26,0.45)';
  for (let y = 16; y < 248; y += 24) {
    for (let x = 16; x < 500; x += 24) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = '#8C5B32';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 246);

  // Wrenches / spanners silhouettes
  ctx.fillStyle = '#D5CFC3';
  [88, 138, 188].forEach((wx, idx) => {
    const h = 110 + idx * 24;
    ctx.fillRect(wx - 6, 48, 12, h);
    ctx.beginPath();
    ctx.arc(wx, 48, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#363C3F';
    ctx.fillRect(wx - 6, 32, 12, 16);
    ctx.fillStyle = '#D5CFC3';
  });
  // Screwdrivers
  [280, 326, 372].forEach((sx, idx) => {
    ctx.fillStyle = idx === 1 ? '#E0452F' : '#F7C843';
    ctx.fillRect(sx - 9, 44, 18, 52);
    ctx.fillStyle = '#C9C4B8';
    ctx.fillRect(sx - 3, 96, 6, 86);
  });
  // Small poster card pinned right
  ctx.fillStyle = '#E8862E';
  ctx.fillRect(418, 52, 68, 92);
  ctx.fillStyle = '#15110F';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RIDE', 452, 88);
  ctx.fillText('SAFE', 452, 110);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePosterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1A2428';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#F7C843';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 300);
  // Stylized night moon & road curve (original, zero brand logos!)
  ctx.fillStyle = '#FFE89E';
  ctx.beginPath();
  ctx.arc(128, 112, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2B5956';
  ctx.beginPath();
  ctx.moveTo(14, 210);
  ctx.quadraticCurveTo(78, 130, 128, 190);
  ctx.quadraticCurveTo(186, 132, 242, 212);
  ctx.lineTo(242, 306);
  ctx.lineTo(14, 306);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#EFE6D2';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('NIGHT', 128, 256);
  ctx.fillStyle = '#E8862E';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('RIDE', 128, 286);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function colorize(g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const non = g.index ? g.toNonIndexed() : g.clone();
  if (non.getAttribute('uv')) non.deleteAttribute('uv');
  const count = non.getAttribute('position').count;
  const col = new THREE.Color(hex);
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  non.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.dispose();
  return non;
}

function buildStaticGarageGeo(topGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const addBox = (x: number, y: number, z: number, sx: number, sy: number, sz: number, hex: string, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(colorize(g, hex));
  };
  const addCyl = (x: number, y: number, z: number, rt: number, rb: number, h: number, hex: string, rx = 0, ry = 0, rz = 0, segs = 12) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(colorize(g, hex));
  };

  // Island top + concrete garage pad + asphalt road strip
  parts.push(colorize(topGeo.clone(), '#2B2F30'));
  addBox(0, 0.06, -0.75, 8.8, 0.12, 4.9, '#4D4B48'); // garage floor
  addBox(0, 0.04, 2.75, 11.4, 0.08, 2.2, '#222124'); // road apron

  // Seven hills silhouette behind the garage
  [
    [-4.8, 1.3, -5.2, 2.6, 2.2, 1.6],
    [-2.4, 1.85, -5.6, 3.1, 3.1, 1.8],
    [0.8, 1.6, -5.4, 2.8, 2.7, 1.7],
    [3.8, 1.4, -5.1, 2.5, 2.3, 1.5],
  ].forEach(([hx, hy, hz, sx, sy, sz]) => {
    const g = new THREE.IcosahedronGeometry(0.95, 1);
    g.scale(sx, sy, sz);
    g.translate(hx, hy, hz);
    parts.push(colorize(g, '#2A4244'));
  });

  // Night roadside garage walls + rolled-up open shutter bar
  addBox(0, 2.35, -3.15, 8.8, 4.7, 0.34, '#36322E'); // back wall
  addBox(-4.25, 2.35, -0.75, 0.34, 4.7, 4.85, '#3E3833'); // left wall
  addBox(4.25, 2.35, -0.75, 0.34, 4.7, 4.85, '#3E3833'); // right wall
  addBox(0, 4.78, -0.75, 9.2, 0.28, 5.25, '#2A2522'); // roof slab
  addCyl(0, 4.35, 1.55, 0.32, 0.32, 8.2, '#737678', 0, 0, Math.PI / 2, 14); // rolled-up open shutter!

  // Props: spare wheel (back-left), red fuel can, helmet shelf, wooden stool & warm chai glass
  const spare = new THREE.TorusGeometry(0.55, 0.2, 10, 18);
  spare.rotateY(0.28);
  spare.translate(-3.45, 0.72, -2.55);
  parts.push(colorize(spare, '#1C1A19'));
  addBox(-2.25, 0.42, -2.55, 0.62, 0.74, 0.42, '#E0452F'); // red fuel can
  addBox(-2.25, 0.86, -2.55, 0.24, 0.16, 0.12, '#22201E'); // fuel can handle
  addBox(2.95, 2.35, -2.6, 1.65, 0.14, 0.75, '#7A4F2B'); // helmet shelf

  // Small wooden stool + warm chai glass moved to FAR LEFT front so NOTHING covers the display bike!
  addCyl(-3.15, 0.42, 0.72, 0.34, 0.36, 0.08, '#8C5B32', 0, 0, 0, 12);
  addCyl(-3.15, 0.22, 0.72, 0.08, 0.12, 0.4, '#5B3A24', 0, 0, 0, 8);
  addCyl(-3.15, 0.58, 0.72, 0.1, 0.08, 0.26, '#EFE6D2', 0, 0, 0, 10); // chai glass
  addCyl(-3.15, 0.56, 0.72, 0.085, 0.072, 0.2, '#C87834', 0, 0, 0, 10); // warm amber chai

  // Display bike rear paddock stand pad seated right underneath the rear wheel
  addBox(-1.12, 0.14, 0.22, 0.9, 0.08, 0.9, '#E0452F');

  // Street lamp on front-left curb
  addCyl(-4.95, 2.05, 1.75, 0.08, 0.11, 4.1, '#2D3134', 0, 0, 0, 10);
  addBox(-4.45, 4.02, 1.75, 1.15, 0.12, 0.16, '#2D3134');
  addBox(-3.95, 3.88, 1.75, 0.42, 0.18, 0.32, '#FFE08A');

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

interface OffDutyGarageIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  isActive: boolean;
  bikeColorHex: string;
  helmetColorHex: string;
  engineOn: boolean;
  onTapBike: () => void;
}

export const OffDutyGarageIsland = memo(function OffDutyGarageIsland({
  position,
  isMobile,
  isActive,
  bikeColorHex,
  helmetColorHex,
  engineOn,
  onTapBike,
}: OffDutyGarageIslandProps) {
  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const neonTex = useMemo(() => makeNeonSignTexture(), []);
  const toolTex = useMemo(() => makeToolWallTexture(), []);
  const posterTex = useMemo(() => makePosterTexture(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(7.2, 2.0, 62.4, isMobile ? 24 : 34), [isMobile]);
  const staticGarageGeo = useMemo(() => buildStaticGarageGeo(baseGeo.topGeo), [baseGeo.topGeo]);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.45, 1), []);
  const jacketGeo = useMemo(() => new THREE.BoxGeometry(0.68, 1.05, 0.22), []);
  const beamGeo = useMemo(() => new THREE.ConeGeometry(0.95, 2.8, 16, 1, true), []);
  const mothGeo = useMemo(() => new THREE.OctahedronGeometry(0.04, 0), []);
  const beamTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,246,205,0.85)');
    g.addColorStop(0.45, 'rgba(255,240,170,0.32)');
    g.addColorStop(1, 'rgba(255,244,185,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  // Real bike.glb preloaded eagerly on mount (before visitor reaches Off duty — ZERO pop-in, single shared download!)
  const [bikeRig, setBikeRig] = useState<LoadedBikeRig | null>(() => {
    const cached = getCachedBikeGltf();
    if (!cached) return null;
    const rig = instantiateCompactIslandBike(cached, bikeColorHex);
    const box = new THREE.Box3().setFromObject(rig.root);
    const center = box.getCenter(new THREE.Vector3());
    rig.root.position.set(-center.x, -box.min.y, -center.z);
    return rig;
  });

  useEffect(() => {
    if (bikeRig) return;
    let alive = true;
    loadBikeGltf()
      .then((gltf) => {
        if (!alive) return;
        const rig = instantiateCompactIslandBike(gltf, bikeColorHex);
        const box = new THREE.Box3().setFromObject(rig.root);
        const center = box.getCenter(new THREE.Vector3());
        rig.root.position.set(-center.x, -box.min.y, -center.z);
        setBikeRig(rig);
      })
      .catch(() => {
        // leave empty on offline error
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real glossy procedural full-face helmet + glass visor on the shelf!
  const shelfHelmet = useMemo(() => buildProceduralHelmet(helmetColorHex), []);

  const mats = useMemo(
    () => ({
      side: new THREE.MeshToonMaterial({ map: strataTex, color: '#9D8A7B', gradientMap: ramp }),
      staticGarage: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }),
      neon: new THREE.MeshBasicMaterial({ map: neonTex }),
      toolWall: new THREE.MeshBasicMaterial({ map: toolTex }),
      poster: new THREE.MeshBasicMaterial({ map: posterTex }),
      jacket: new THREE.MeshToonMaterial({ color: '#2B3034', gradientMap: ramp }),
      moon: new THREE.MeshBasicMaterial({ color: '#FFF4C8' }),
      glow: new THREE.MeshBasicMaterial({ map: glowTex, color: '#FFE08A', transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
      beam: new THREE.MeshBasicMaterial({ map: beamTex, color: '#FFE599', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }),
      moth: new THREE.MeshBasicMaterial({ color: '#FFF8D6' }),
    }),
    [beamTex, glowTex, neonTex, posterTex, ramp, strataTex, toolTex],
  );

  // Live paint-only colour updates without remounting (never touches tyres, chrome or glass!)
  useEffect(() => {
    bikeRig?.paintMaterials.forEach((m) => m.color.set(bikeColorHex));
  }, [bikeColorHex, bikeRig]);

  useEffect(() => {
    shelfHelmet.setColor(helmetColorHex);
  }, [helmetColorHex, shelfHelmet]);

  useEffect(() => {
    return () => {
      bikeRig?.dispose();
    };
  }, [bikeRig]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      staticGarageGeo.dispose();
      planeGeo.dispose();
      sphereGeo.dispose();
      jacketGeo.dispose();
      beamGeo.dispose();
      mothGeo.dispose();
      neonTex.dispose();
      toolTex.dispose();
      posterTex.dispose();
      beamTex.dispose();
      shelfHelmet.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, beamGeo, beamTex, jacketGeo, mats, mothGeo, neonTex, planeGeo, posterTex, shelfHelmet, sphereGeo, staticGarageGeo, toolTex]);

  const bikeRef = useRef<THREE.Group>(null);
  const jacketRef = useRef<THREE.Mesh>(null);
  const mothInstRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    if (!isActive) return;
    const t = state.clock.elapsedTime;

    // Gentle engine-idle shake & headlight glow when started!
    if (bikeRef.current) {
      if (engineOn) {
        bikeRef.current.position.y = 0.18 + Math.sin(t * 58) * 0.015;
        bikeRef.current.rotation.z = Math.sin(t * 42) * 0.008;
      } else {
        bikeRef.current.position.y = 0.18;
        bikeRef.current.rotation.z = 0;
      }
    }
    mats.beam.opacity = engineOn ? 0.36 + Math.sin(t * 14) * 0.04 : 0.0;

    // Riding jacket gently sways on hook
    if (jacketRef.current) {
      jacketRef.current.rotation.z = Math.sin(t * 1.6) * 0.06;
    }

    // Neon subtle breathing hum
    mats.neon.color.setScalar(0.92 + Math.sin(t * 6.5) * 0.08);

    // 6 moths orbiting the warm street lamp
    if (mothInstRef.current) {
      for (let i = 0; i < 6; i++) {
        const a = t * (2.2 + i * 0.25) + i * 1.3;
        const r = 0.38 + (i % 2) * 0.24;
        dummy.position.set(
          -3.95 + Math.cos(a) * r,
          3.85 + Math.sin(t * 3.1 + i) * 0.26,
          1.75 + Math.sin(a) * r,
        );
        dummy.scale.setScalar(0.8 + Math.sin(t * 18 + i) * 0.35);
        dummy.updateMatrix();
        mothInstRef.current.setMatrixAt(i, dummy.matrix);
      }
      mothInstRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group position={position} name="island-off-duty-garage">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.2, 0]} scale={[17.5, 15.0, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.side} />
      <mesh geometry={staticGarageGeo} material={mats.staticGarage} />

      {/* Full glowing moon clearly visible in night sky */}
      <mesh position={[-5.4, 6.7, -7.8]} scale={1.5} geometry={sphereGeo} material={mats.moon} />
      <mesh position={[-3.95, 3.6, 1.75]} scale={[4.4, 4.4, 1]} geometry={planeGeo} material={mats.glow} />

      {/* Neon sign "I love bikes" above open shutter */}
      <mesh position={[0, 5.42, 1.38]} scale={[4.5, 1.12, 1]} geometry={planeGeo} material={mats.neon} />

      {/* Tool wall & stylized night-ride poster cleanly separated from helmet */}
      <mesh position={[-0.45, 2.55, -2.92]} scale={[3.7, 1.85, 1]} geometry={planeGeo} material={mats.toolWall} />
      <mesh position={[2.95, 3.68, -2.92]} scale={[1.22, 1.48, 1]} geometry={planeGeo} material={mats.poster} />

      {/* Procedural glossy full-face helmet + glass visor on the shelf (4 live colours!) */}
      <primitive
        object={shelfHelmet.group}
        position={[2.95, 2.42, -2.55]}
        rotation={[0, -0.55, 0]}
        scale={2.4}
      />

      {/* Swaying riding jacket on hook */}
      <mesh ref={jacketRef} position={[-3.25, 2.55, -2.85]} geometry={jacketGeo} material={mats.jacket} />

      {/* LARGE THREE-QUARTER DISPLAY BIKE.GLB ON STAND (~35% screen height, tappable!) */}
      <group
        ref={bikeRef}
        position={[-0.22, 0.18, -0.22]}
        rotation={[0, Math.PI * 0.34, 0]}
        scale={2.05}
        name="garage-sports-bike"
        onPointerOver={(e) => {
          e.stopPropagation();
          if (isActive) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onTapBike();
        }}
      >
        {bikeRig && <primitive object={bikeRig.root} />}
        {/* Soft additive headlight cone pointing forward along +Z */}
        <mesh position={[0, 0.88, 2.1]} rotation={[-Math.PI / 2, 0, 0]} geometry={beamGeo} material={mats.beam} />
      </group>

      {/* Instanced moths orbiting street lamp */}
      <instancedMesh ref={mothInstRef} args={[mothGeo, mats.moth, 6]} />
    </group>
  );
});
