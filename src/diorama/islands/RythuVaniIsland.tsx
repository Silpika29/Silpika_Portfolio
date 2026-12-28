import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  PALETTE,
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedPlasterTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
  mulberry32,
  sculptGeometry,
} from '../dioramaArt';

function buildThatchRoofGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-1.05, 0);
  s.lineTo(1.05, 0);
  s.lineTo(0, 0.85);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.55, bevelEnabled: false });
  g.translate(0, 0, -0.775);
  g.computeVertexNormals();
  return g;
}

function buildBushClusterGeo(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.42, 1);
  return sculptGeometry(g, 0.22, 2.9, 6.2, -0.05);
}

interface RythuVaniIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  /** Skip redundant round base & bottom shadow when mounted flush inside Project City */
  embedded?: boolean;
  /** Lightweight detail mode when not the focused area (keeps Project City < 150 draw calls) */
  simplified?: boolean;
}

export const RythuVaniIsland = memo(function RythuVaniIsland({
  position,
  isMobile,
  embedded = false,
  simplified = false,
}: RythuVaniIslandProps) {
  const waveRefs = useRef<Array<THREE.Mesh | null>>([]);
  const stalkInstRef = useRef<THREE.InstancedMesh>(null);
  const flagRef = useRef<THREE.Mesh>(null);
  const phoneGlowRef = useRef<THREE.Mesh>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(5.8, 1.95, 3.8, isMobile ? 28 : 38), [isMobile]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const wheelGeo = useMemo(() => new THREE.TorusGeometry(0.42, 0.06, 6, 16), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.45, 0.04, 6, 24), []);
  const roofGeo = useMemo(() => buildThatchRoofGeo(), []);
  const bushGeo = useMemo(() => buildBushClusterGeo(), []);
  const stalkGeo = useMemo(() => new THREE.BoxGeometry(0.035, 0.34, 0.035), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  // Instanced green paddy stalks (160 desktop / 80 mobile)
  const stalks = useMemo(() => {
    const rand = mulberry32(5512);
    const count = isMobile ? 80 : 160;
    const list: Array<{ x: number; z: number; h: number; col: string; rot: number }> = [];
    const greens = ['#4DA369', '#3E8C62', '#64B871', '#2E7250'];
    for (let i = 0; i < count; i++) {
      const plot = i % 2;
      const x = plot === 0 ? -4.25 + rand() * 3.1 : -4.05 + rand() * 2.8;
      const z = plot === 0 ? 0.55 + rand() * 2.55 : -2.65 + rand() * 2.15;
      if (Math.hypot(x, z) > 5.1) continue;
      list.push({
        x,
        z,
        h: 0.72 + rand() * 0.55,
        col: greens[Math.floor(rand() * greens.length)],
        rot: rand() * Math.PI,
      });
    }
    return list;
  }, [isMobile]);

  const mats = useMemo(() => ({
    islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#D2C0A6', gradientMap: ramp }),
    islandTop: new THREE.MeshToonMaterial({ color: '#5A4634', gradientMap: ramp }),
    paddyWater: new THREE.MeshToonMaterial({ color: '#2F6E57', gradientMap: ramp }),
    paddyLight: new THREE.MeshToonMaterial({ color: '#4B9660', gradientMap: ramp }),
    bund: new THREE.MeshToonMaterial({ color: '#6E553D', gradientMap: ramp }),
    stalk: new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: ramp }),
    hutWall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#D9A97E', gradientMap: ramp }),
    thatch: new THREE.MeshToonMaterial({ color: '#C99848', gradientMap: ramp }),
    wood: new THREE.MeshToonMaterial({ color: '#6D4325', gradientMap: ramp }),
    rope: new THREE.MeshToonMaterial({ color: '#E3CFA6', gradientMap: ramp }),
    officeWall: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.cream, gradientMap: ramp }),
    officeTrim: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    officeRoof: new THREE.MeshToonMaterial({ color: PALETTE.terracotta, gradientMap: ramp }),
    winGlow: new THREE.MeshBasicMaterial({ color: '#FFD970' }),
    phoneGlow: new THREE.MeshBasicMaterial({ color: '#FFF4B8' }),
    metal: new THREE.MeshToonMaterial({ color: '#7D8280', gradientMap: ramp }),
    water: new THREE.MeshToonMaterial({ color: '#48A9A6', gradientMap: ramp }),
    sack: new THREE.MeshToonMaterial({ color: '#C2A378', gradientMap: ramp }),
    farmerKurta: new THREE.MeshToonMaterial({ color: PALETTE.cream, gradientMap: ramp }),
    farmerDhoti: new THREE.MeshToonMaterial({ color: PALETTE.terracotta, gradientMap: ramp }),
    turban: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
    skin: new THREE.MeshToonMaterial({ color: '#A36B46', gradientMap: ramp }),
    bush: new THREE.MeshToonMaterial({ color: '#3E8C62', gradientMap: ramp }),
    flag: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp, side: THREE.DoubleSide }),
    glow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  }), [glowTex, plasterTex, ramp, strataTex]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      wheelGeo.dispose();
      ringGeo.dispose();
      roofGeo.dispose();
      bushGeo.dispose();
      stalkGeo.dispose();
      planeGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, boxEdges, boxGeo, bushGeo, cylGeo, mats, planeGeo, ringGeo, roofGeo, sphereGeo, stalkGeo, wheelGeo]);

  useEffect(() => {
    const mesh = stalkInstRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    stalks.forEach((s, i) => {
      dummy.position.set(s.x, 0.22 * s.h, s.z);
      dummy.rotation.set(0, s.rot, 0.08);
      dummy.scale.set(1, s.h, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      col.set(s.col);
      mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [stalks]);

  useFrame((state) => {
    if (simplified) return;
    const t = state.clock.elapsedTime;

    // Sound-wave rings expanding smoothly from the farmer's phone
    waveRefs.current.forEach((ring, i) => {
      if (!ring) return;
      const cyc = (t * 0.55 + i / 3) % 1;
      const sc = 0.35 + cyc * 2.6;
      ring.scale.set(sc, sc, sc);
      ring.position.set(0, 0.1 + cyc * 0.85, 0);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - cyc) * 0.72;
    });

    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(t * 2.8) * 0.24;
    }
    if (phoneGlowRef.current) {
      const p = 0.8 + Math.sin(t * 3.5) * 0.2;
      phoneGlowRef.current.scale.setScalar(p * 0.72);
    }
  });

  return (
    <group position={position} name="island-rythuvani-finished">
      {/* Fake painted contact shadow (skipped when flush inside Project City) */}
      {!embedded && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.15, 0]} scale={[13.2, 12.2, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
        </mesh>
      )}

      {/* ============ ROUND LAYERED BASE (skipped when embedded in Project City) ============ */}
      {!embedded && (
        <>
          <mesh geometry={baseGeo.sideGeo} material={mats.islandSide} />
          <mesh geometry={baseGeo.sideGeo} material={inkMat} scale={[1.018, 1.018, 1.018]} />
          <mesh geometry={baseGeo.topGeo} material={mats.islandTop} />
        </>
      )}

      {/* ============ GREEN PADDY FIELDS + INSTANCED RICE STALKS ============ */}
      <group name="paddy-fields">
        <mesh position={[-2.65, 0.08, 1.78]} scale={[3.45, 0.12, 2.85]} geometry={boxGeo} material={mats.paddyLight} />
        {!simplified && (
          <>
            <mesh position={[-2.65, 0.15, 1.78]} scale={[3.55, 0.08, 0.14]} geometry={boxGeo} material={mats.bund} />
            <mesh position={[-2.65, 0.15, 0.36]} scale={[3.55, 0.08, 0.14]} geometry={boxGeo} material={mats.bund} />
          </>
        )}
        <mesh position={[-2.65, 0.08, -1.55]} scale={[3.25, 0.12, 2.45]} geometry={boxGeo} material={mats.paddyWater} />
        {!simplified && (
          <>
            <mesh position={[-2.65, 0.15, -0.32]} scale={[3.35, 0.08, 0.14]} geometry={boxGeo} material={mats.bund} />
            <mesh position={[-0.78, 0.09, 0.1]} scale={[0.38, 0.11, 5.8]} geometry={boxGeo} material={mats.water} />
          </>
        )}
        <instancedMesh ref={stalkInstRef} args={[stalkGeo, mats.stalk, stalks.length]} />
      </group>

      {/* ============ FARMER ON A CHARPAI HOLDING A PHONE + SOUND WAVES ============ */}
      <group position={[0.75, 0.08, 2.15]} rotation={[0, -0.22, 0]} name="farmer-charpai">
        {!simplified && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} scale={[2.4, 1.8, 1]} geometry={planeGeo} material={mats.glow} />
        )}
        <mesh position={[0, 0.42, 0]} scale={[1.75, 0.12, 1.02]} geometry={boxGeo} material={mats.rope} />
        {!simplified && (
          <>
            <lineSegments position={[0, 0.42, 0]} scale={[1.75, 0.12, 1.02]} geometry={boxEdges} material={edgeMat} />
            {[
              [-0.82, -0.44],
              [0.82, -0.44],
              [-0.82, 0.44],
              [0.82, 0.44],
            ].map(([lx, lz], i) => (
              <mesh key={i} position={[lx, 0.22, lz]} scale={[0.1, 0.48, 0.1]} geometry={cylGeo} material={mats.wood} />
            ))}
          </>
        )}
        <group position={[0, 0.48, 0]}>
          {!simplified && <mesh position={[0, 0.14, 0.08]} scale={[0.56, 0.22, 0.42]} geometry={boxGeo} material={mats.farmerDhoti} />}
          <mesh position={[0, 0.46, -0.02]} scale={[0.44, 0.48, 0.3]} geometry={boxGeo} material={mats.farmerKurta} />
          <mesh position={[0, 0.88, 0]} scale={[0.32, 0.32, 0.32]} geometry={sphereGeo} material={mats.skin} />
          <mesh position={[0, 0.99, -0.02]} scale={[0.4, 0.22, 0.4]} geometry={sphereGeo} material={mats.turban} />
          {!simplified && (
            <>
              <mesh position={[0.28, 0.56, 0.18]} rotation={[0.9, 0, -0.3]} scale={[0.1, 0.4, 0.1]} geometry={cylGeo} material={mats.farmerKurta} />
              <group position={[0.36, 0.72, 0.36]}>
                <mesh scale={[0.12, 0.2, 0.035]} geometry={boxGeo} material={mats.phoneGlow} />
                <mesh ref={phoneGlowRef} position={[0, 0, 0.04]} geometry={planeGeo} material={mats.glow} />
                <group position={[0, 0.12, 0.08]} rotation={[0.4, 0.2, 0]}>
                  {[0, 1, 2].map((wi) => (
                    <mesh
                      key={wi}
                      ref={(el) => { waveRefs.current[wi] = el; }}
                      geometry={ringGeo}
                    >
                      <meshBasicMaterial
                        color={wi === 1 ? PALETTE.teal : PALETTE.sun}
                        transparent
                        opacity={0.6}
                        depthWrite={false}
                      />
                    </mesh>
                  ))}
                </group>
              </group>
            </>
          )}
        </group>
      </group>

      {/* ============ VILLAGE HUT (THATCH ROOF) ============ */}
      <group position={[0.75, 0.08, -1.55]} name="village-hut">
        <mesh position={[0, 0.65, 0]} scale={[1.85, 1.3, 1.4]} geometry={boxGeo} material={mats.hutWall} />
        {!simplified && <lineSegments position={[0, 0.65, 0]} scale={[1.85, 1.3, 1.4]} geometry={boxEdges} material={edgeMat} />}
        <mesh position={[0, 1.3, 0]} rotation={[0, Math.PI / 2, 0]} geometry={roofGeo} material={mats.thatch} />
        {!simplified && (
          <>
            <mesh position={[0, 1.3, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1.04, 1.04, 1.04]} geometry={roofGeo} material={inkMat} />
            <mesh position={[-0.25, 0.42, 0.72]} scale={[0.44, 0.78, 0.06]} geometry={boxGeo} material={mats.wood} />
            <mesh position={[0.48, 0.68, 0.72]} scale={[0.38, 0.34, 0.05]} geometry={boxGeo} material={mats.winGlow} />
          </>
        )}
      </group>

      {/* ============ BOREWELL + HAND-PUMP ============ */}
      {!simplified && (
        <group position={[-0.35, 0.08, 1.25]} name="borewell">
          <mesh position={[0, 0.1, 0]} scale={[0.95, 0.2, 0.95]} geometry={cylGeo} material={mats.officeWall} />
          <mesh position={[0, 0.5, 0]} scale={[0.14, 0.78, 0.14]} geometry={cylGeo} material={mats.metal} />
          <mesh position={[0.18, 0.62, 0]} rotation={[0, 0, -0.5]} scale={[0.06, 0.48, 0.06]} geometry={cylGeo} material={mats.metal} />
          <mesh position={[-0.14, 0.18, 0.28]} scale={[0.46, 0.12, 0.34]} geometry={boxGeo} material={mats.water} />
        </group>
      )}

      {/* ============ BULLOCK CART ============ */}
      {!simplified && (
        <group position={[2.85, 0.08, 2.05]} rotation={[0, 0.45, 0]} name="bullock-cart">
          <mesh position={[0, 0.48, 0]} scale={[1.5, 0.14, 0.98]} geometry={boxGeo} material={mats.wood} />
          <mesh position={[0, 0.64, 0.44]} scale={[1.5, 0.24, 0.08]} geometry={boxGeo} material={mats.wood} />
          <mesh position={[0, 0.64, -0.44]} scale={[1.5, 0.24, 0.08]} geometry={boxGeo} material={mats.wood} />
          <mesh position={[-0.25, 0.72, 0]} scale={[0.58, 0.36, 0.66]} geometry={sphereGeo} material={mats.sack} />
          <mesh position={[0.25, 0.68, 0.04]} scale={[0.5, 0.32, 0.6]} geometry={sphereGeo} material={mats.sack} />
          <mesh position={[1.15, 0.48, 0]} scale={[1.05, 0.07, 0.08]} geometry={boxGeo} material={mats.wood} />
          <mesh position={[1.65, 0.48, 0]} scale={[0.08, 0.08, 0.92]} geometry={boxGeo} material={mats.wood} />
          {[-0.56, 0.56].map((wz, wi) => (
            <group key={wi} position={[0, 0.44, wz]}>
              <mesh geometry={wheelGeo} material={mats.wood} />
              <mesh scale={[0.06, 0.82, 0.06]} geometry={boxGeo} material={mats.wood} />
              <mesh rotation={[0, 0, Math.PI / 2]} scale={[0.06, 0.82, 0.06]} geometry={boxGeo} material={mats.wood} />
            </group>
          ))}
        </group>
      )}

      {/* ============ PANCHAYAT OFFICE ============ */}
      <group position={[3.15, 0.08, -1.25]} name="panchayat-office">
        <mesh position={[0, 0.14, 0]} scale={[2.65, 0.28, 2.05]} geometry={boxGeo} material={mats.bund} />
        <mesh position={[0, 1.02, -0.05]} scale={[2.45, 1.5, 1.72]} geometry={boxGeo} material={mats.officeWall} />
        {!simplified && <lineSegments position={[0, 1.02, -0.05]} scale={[2.45, 1.5, 1.72]} geometry={boxEdges} material={edgeMat} />}
        <mesh position={[0, 0.45, 0.82]} scale={[2.46, 0.34, 0.04]} geometry={boxGeo} material={mats.officeTrim} />
        <mesh position={[0, 1.84, 0.05]} scale={[2.75, 0.18, 2.1]} geometry={boxGeo} material={mats.officeRoof} />
        {!simplified && (
          <>
            <lineSegments position={[0, 1.84, 0.05]} scale={[2.75, 0.18, 2.1]} geometry={boxEdges} material={edgeMat} />
            <mesh position={[0, 0.72, 0.83]} scale={[0.52, 0.9, 0.05]} geometry={boxGeo} material={mats.wood} />
            <mesh position={[-0.74, 1.05, 0.83]} scale={[0.45, 0.42, 0.05]} geometry={boxGeo} material={mats.winGlow} />
            <mesh position={[0.74, 1.05, 0.83]} scale={[0.45, 0.42, 0.05]} geometry={boxGeo} material={mats.winGlow} />
            <mesh position={[-1.08, 2.55, 0.75]} scale={[0.06, 1.45, 0.06]} geometry={cylGeo} material={mats.metal} />
            <mesh ref={flagRef} position={[-0.84, 3.1, 0.75]} scale={[0.46, 0.24, 0.03]} geometry={boxGeo} material={mats.flag} />
          </>
        )}
      </group>

      {/* ============ ORGANIC SHADE BUSHES ============ */}
      {!simplified && [
        [-0.35, 0.28, -2.55, 1.15],
        [4.25, 0.24, 0.65, 1.0],
        [-4.15, 0.24, -0.3, 0.9],
      ].map(([bx, by, bz, bs], i) => (
        <group key={i} position={[bx, by, bz]} scale={bs}>
          <mesh geometry={bushGeo} material={mats.bush} />
          <mesh geometry={bushGeo} material={inkMat} scale={[1.07, 1.07, 1.07]} />
        </group>
      ))}
    </group>
  );
});
