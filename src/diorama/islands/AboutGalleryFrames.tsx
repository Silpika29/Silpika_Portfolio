import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ABOUT_GALLERY_PHOTOS, type AboutGalleryPhoto } from '../aboutPhotosData';
import { PALETTE, getToonRamp } from '../dioramaArt';

interface FrameLayout {
  photoId: number;
  wall: 'left' | 'back' | 'right';
  localPos: [number, number, number];
  height: number; // width is derived strictly from photo's real aspect ratio!
}

// Angled side-wall geometry constants shared with AboutDeskIsland
export const GALLERY_LEFT_WALL = { pos: [-5.95, 0, -0.58] as [number, number, number], rotY: Math.PI / 2 - 0.28 };
export const GALLERY_RIGHT_WALL = { pos: [5.95, 0, -0.58] as [number, number, number], rotY: -(Math.PI / 2 - 0.28) };
export const GALLERY_BACK_Z = -2.96;

const FRAME_LAYOUTS: FrameLayout[] = [
  { photoId: 5, wall: 'left', localPos: [0.58, 3.2, 0.16], height: 2.1 },
  { photoId: 1, wall: 'back', localPos: [-1.15, 3.55, GALLERY_BACK_Z], height: 1.92 },
  { photoId: 4, wall: 'back', localPos: [0.68, 3.38, GALLERY_BACK_Z], height: 1.38 },
  { photoId: 6, wall: 'back', localPos: [3.22, 3.74, GALLERY_BACK_Z], height: 1.2 },
  { photoId: 7, wall: 'back', localPos: [3.22, 2.1, GALLERY_BACK_Z], height: 1.62 },
  { photoId: 2, wall: 'right', localPos: [-0.72, 3.55, 0.16], height: 1.48 },
  { photoId: 3, wall: 'right', localPos: [0.1, 1.82, 0.16], height: 1.54 },
];

/** Single atlas CanvasTexture holding all 4 wall title boards (1 draw call instead of 4!). */
function makeWallBoardsAtlas(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  const titles = ['CHILDHOOD', 'ME', 'RESEARCH', 'LEADERSHIP'];
  titles.forEach((title, idx) => {
    const y0 = idx * 96;
    ctx.fillStyle = '#241B17';
    ctx.fillRect(0, y0, 512, 96);
    ctx.strokeStyle = PALETTE.sun;
    ctx.lineWidth = 6;
    ctx.strokeRect(5, y0 + 5, 502, 86);
    ctx.fillStyle = '#F7C843';
    ctx.font = 'bold 50px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, y0 + 50);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build a single merged plane geometry for all 4 title boards sampling the shared atlas! */
function buildMergedTitleBoardsGeo(): THREE.BufferGeometry {
  const specs: Array<{
    pos: [number, number, number];
    rotY: number;
    w: number;
    h: number;
    row: number;
    parentPos?: [number, number, number];
    parentRotY?: number;
  }> = [
    { pos: [0.05, 4.94, 0.16], rotY: 0, w: 2.55, h: 0.44, row: 0, parentPos: GALLERY_LEFT_WALL.pos, parentRotY: GALLERY_LEFT_WALL.rotY },
    { pos: [-0.35, 4.94, GALLERY_BACK_Z], rotY: 0, w: 2.35, h: 0.44, row: 1 },
    { pos: [3.22, 4.94, GALLERY_BACK_Z], rotY: 0, w: 2.45, h: 0.44, row: 2 },
    { pos: [-0.2, 4.94, 0.16], rotY: 0, w: 2.55, h: 0.44, row: 3, parentPos: GALLERY_RIGHT_WALL.pos, parentRotY: GALLERY_RIGHT_WALL.rotY },
  ];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const parts = specs.map((sp) => {
    const g = new THREE.PlaneGeometry(sp.w, sp.h);
    // Flip V slice to match top-to-bottom canvas row order
    const vTop = 1 - sp.row * 0.25;
    const vBot = 1 - (sp.row + 1) * 0.25;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    uv.setXY(0, 0, vTop);
    uv.setXY(1, 1, vTop);
    uv.setXY(2, 0, vBot);
    uv.setXY(3, 1, vBot);
    uv.needsUpdate = true;

    g.translate(sp.pos[0], sp.pos[1], sp.pos[2]);
    if (sp.parentPos && sp.parentRotY !== undefined) {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), sp.parentRotY);
      p.set(sp.parentPos[0], sp.parentPos[1], sp.parentPos[2]);
      s.set(1, 1, 1);
      m4.compose(p, q, s);
      g.applyMatrix4(m4);
    }
    return g;
  });
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((g) => g.dispose());
  return merged;
}

/** Build ONE merged geometry holding all 7 frame backings + the left-wall trophy shelf (-7 draw calls!). */
function buildMergedFrameBackingsGeo(): THREE.BufferGeometry {
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();

  const parts = FRAME_LAYOUTS.map((l) => {
    const photo = ABOUT_GALLERY_PHOTOS.find((ph) => ph.id === l.photoId)!;
    const w = l.height * photo.aspect;
    const h = l.height;
    const g = new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.06);
    g.translate(l.localPos[0], l.localPos[1], l.localPos[2]);
    if (l.wall === 'left') {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), GALLERY_LEFT_WALL.rotY);
      p.set(...GALLERY_LEFT_WALL.pos);
      m4.compose(p, q, s);
      g.applyMatrix4(m4);
    } else if (l.wall === 'right') {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), GALLERY_RIGHT_WALL.rotY);
      p.set(...GALLERY_RIGHT_WALL.pos);
      m4.compose(p, q, s);
      g.applyMatrix4(m4);
    }
    return g;
  });

  // Also include the trophy shelf right below photo5 on the left wall!
  const shelf = new THREE.BoxGeometry(1.55, 0.1, 0.48);
  shelf.translate(0.58, 1.88, 0.34);
  q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), GALLERY_LEFT_WALL.rotY);
  p.set(...GALLERY_LEFT_WALL.pos);
  m4.compose(p, q, s);
  shelf.applyMatrix4(m4);
  parts.push(shelf);

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((g) => g.dispose());
  return merged;
}

/** Stylized original green sports bike poster artwork (zero logos/brand text). */
function makeBikePosterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 320);
  grad.addColorStop(0, '#132128');
  grad.addColorStop(0.65, '#1D3330');
  grad.addColorStop(1, '#2D201B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = '#F7C843';
  ctx.beginPath();
  ctx.arc(176, 78, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#221C19';
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.quadraticCurveTo(64, 152, 128, 198);
  ctx.quadraticCurveTo(196, 146, 256, 195);
  ctx.lineTo(256, 320);
  ctx.lineTo(0, 320);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#46C93A';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(82, 246, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(182, 246, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#46C93A';
  ctx.beginPath();
  ctx.moveTo(82, 232);
  ctx.lineTo(132, 200);
  ctx.lineTo(176, 196);
  ctx.lineTo(188, 224);
  ctx.lineTo(118, 238);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#EFE6D2';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 304);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Sculpted gold athletic trophy via LatheGeometry + brass hook merged (placed on left wall). */
function buildTrophyGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.2, 0.14),
    new THREE.Vector2(0.08, 0.22),
    new THREE.Vector2(0.07, 0.36),
    new THREE.Vector2(0.2, 0.48),
    new THREE.Vector2(0.25, 0.72),
    new THREE.Vector2(0.22, 0.8),
    new THREE.Vector2(0.14, 0.86),
    new THREE.Vector2(0.06, 0.94),
    new THREE.Vector2(0.01, 1.02),
  ];
  const cup = new THREE.LatheGeometry(pts, 14).toNonIndexed();
  cup.scale(0.68, 0.68, 0.68);
  cup.translate(0.58, 1.93, 0.34);

  const hook = new THREE.BoxGeometry(0.09, 0.12, 0.22).toNonIndexed();
  hook.translate(-1.4, 1.98, 0.22);

  const merged = mergeGeometries([cup, hook], false)!;
  cup.dispose();
  hook.dispose();
  return merged;
}

interface SingleFrameProps {
  photo: AboutGalleryPhoto;
  layout: FrameLayout;
  isHovered: boolean;
  planeGeo: THREE.PlaneGeometry;
  hoverRingMat: THREE.MeshBasicMaterial;
  onHover: (photo: AboutGalleryPhoto | null) => void;
  onOpen: (id: number) => void;
}

function HangingPhotoPlane({
  photo,
  layout,
  isHovered,
  planeGeo,
  hoverRingMat,
  onHover,
  onOpen,
}: SingleFrameProps) {
  const swayRef = useRef<THREE.Group>(null);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    loader.load(photo.src, (tex) => {
      if (!alive) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      setTexture(tex);
    });
    return () => {
      alive = false;
    };
  }, [photo.src]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  const w = layout.height * photo.aspect;
  const h = layout.height;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!swayRef.current) return;
    const targetZ = isHovered ? Math.sin(state.clock.elapsedTime * 5.2) * 0.048 : 0;
    swayRef.current.rotation.z = THREE.MathUtils.damp(swayRef.current.rotation.z, targetZ, 8, dt);
    swayRef.current.position.z = THREE.MathUtils.damp(
      swayRef.current.position.z,
      layout.localPos[2] + (isHovered ? 0.08 : 0),
      10,
      dt,
    );
  });

  return (
    <group
      ref={swayRef}
      position={layout.localPos}
      name={`about-photo-frame-${photo.id}`}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(photo);
      }}
      onPointerOut={() => onHover(null)}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(photo.id);
      }}
    >
      {/* Golden hover glow highlight shown only when hovering this frame */}
      {isHovered && (
        <mesh position={[0, 0, 0.025]} scale={[w + 0.16, h + 0.16, 1]} geometry={planeGeo} material={hoverRingMat} />
      )}
      <mesh position={[0, 0, 0.038]} scale={[w, h, 1]} geometry={planeGeo}>
        {texture ? <meshBasicMaterial map={texture} color="#FFFFFF" /> : <meshBasicMaterial color="#3A312B" />}
      </mesh>
    </group>
  );
}

interface AboutGalleryFramesProps {
  isActive: boolean;
  hoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onOpenPhoto: (id: number) => void;
}

export const AboutGalleryFrames = memo(function AboutGalleryFrames({
  isActive,
  hoverLabelRef,
  onOpenPhoto,
}: AboutGalleryFramesProps) {
  const { camera, size } = useThree();
  const [hoveredPhoto, setHoveredPhoto] = useState<AboutGalleryPhoto | null>(null);
  const projTmp = useMemo(() => new THREE.Vector3(), []);

  const ramp = useMemo(() => getToonRamp(), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.32, 1), []);
  const mergedBoardsGeo = useMemo(() => buildMergedTitleBoardsGeo(), []);
  const mergedBackingsGeo = useMemo(() => buildMergedFrameBackingsGeo(), []);
  const trophyAndHookGeo = useMemo(() => buildTrophyGeo(), []);

  const boardsAtlasTex = useMemo(() => makeWallBoardsAtlas(), []);
  const bikePosterTex = useMemo(() => makeBikePosterTexture(), []);

  const mats = useMemo(
    () => ({
      frame: new THREE.MeshToonMaterial({ color: '#4A2E1A', gradientMap: ramp }),
      hoverGlow: new THREE.MeshBasicMaterial({ color: '#F7C843' }),
      trophyGold: new THREE.MeshToonMaterial({ color: PALETTE.gold, emissive: PALETTE.saffron, emissiveIntensity: 0.35, gradientMap: ramp }),
      helmetGreen: new THREE.MeshToonMaterial({ color: '#46C93A', gradientMap: ramp }),
      boardsAtlas: new THREE.MeshBasicMaterial({ map: boardsAtlasTex }),
      bikePoster: new THREE.MeshBasicMaterial({ map: bikePosterTex }),
    }),
    [bikePosterTex, boardsAtlasTex, ramp],
  );

  useEffect(() => {
    document.body.style.cursor = hoveredPhoto && isActive ? 'pointer' : '';
    if (!hoveredPhoto && hoverLabelRef?.current) {
      hoverLabelRef.current.style.opacity = '0';
    }
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredPhoto, hoverLabelRef, isActive]);

  useEffect(() => {
    return () => {
      planeGeo.dispose();
      sphereGeo.dispose();
      mergedBoardsGeo.dispose();
      mergedBackingsGeo.dispose();
      trophyAndHookGeo.dispose();
      boardsAtlasTex.dispose();
      bikePosterTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [bikePosterTex, boardsAtlasTex, mats, mergedBackingsGeo, mergedBoardsGeo, planeGeo, sphereGeo, trophyAndHookGeo]);

  useFrame(() => {
    const lblEl = hoverLabelRef?.current;
    if (!lblEl || !hoveredPhoto || !isActive) return;
    const worldBase = new THREE.Vector3(152, 2.68, -12);
    const l = FRAME_LAYOUTS.find((f) => f.photoId === hoveredPhoto.id);
    if (l) {
      if (l.wall === 'back') {
        projTmp.set(worldBase.x + l.localPos[0], worldBase.y + l.localPos[1] + l.height * 0.52, worldBase.z + l.localPos[2]);
      } else if (l.wall === 'left') {
        projTmp.set(worldBase.x + GALLERY_LEFT_WALL.pos[0] + 0.5, worldBase.y + l.localPos[1] + l.height * 0.52, worldBase.z + GALLERY_LEFT_WALL.pos[2]);
      } else {
        projTmp.set(worldBase.x + GALLERY_RIGHT_WALL.pos[0] - 0.5, worldBase.y + l.localPos[1] + l.height * 0.52, worldBase.z + GALLERY_RIGHT_WALL.pos[2]);
      }
      projTmp.project(camera);
      const sx = (projTmp.x * 0.5 + 0.5) * size.width;
      const sy = (-projTmp.y * 0.5 + 0.5) * size.height;
      lblEl.textContent = `${hoveredPhoto.caption} · Tap to enlarge`;
      lblEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      lblEl.style.opacity = '1';
    }
  });

  const renderWallFrames = (wall: 'left' | 'back' | 'right') =>
    FRAME_LAYOUTS.filter((l) => l.wall === wall).map((layout) => {
      const photo = ABOUT_GALLERY_PHOTOS.find((p) => p.id === layout.photoId);
      if (!photo) return null;
      return (
        <HangingPhotoPlane
          key={photo.id}
          photo={photo}
          layout={layout}
          isHovered={hoveredPhoto?.id === photo.id}
          planeGeo={planeGeo}
          hoverRingMat={mats.hoverGlow}
          onHover={setHoveredPhoto}
          onOpen={onOpenPhoto}
        />
      );
    });

  return (
    <group name="about-gallery-walls">
      {/* 1 draw call for all 4 title boards + 1 draw call for all 7 frame backings & shelf! */}
      <mesh geometry={mergedBoardsGeo} material={mats.boardsAtlas} />
      <mesh geometry={mergedBackingsGeo} material={mats.frame} />

      {renderWallFrames('back')}

      <group position={GALLERY_LEFT_WALL.pos} rotation={[0, GALLERY_LEFT_WALL.rotY, 0]} name="wall-childhood">
        {renderWallFrames('left')}
        {/* Gold trophy + brass hook merged (1 draw call!) */}
        <mesh geometry={trophyAndHookGeo} material={mats.trophyGold} />
        <mesh position={[-1.4, 3.25, 0.16]} scale={[1.38, 1.72, 1]} geometry={planeGeo} material={mats.bikePoster} />
        <mesh position={[-1.4, 1.76, 0.34]} scale={[1.15, 0.95, 1.05]} geometry={sphereGeo} material={mats.helmetGreen} />
      </group>

      <group position={GALLERY_RIGHT_WALL.pos} rotation={[0, GALLERY_RIGHT_WALL.rotY, 0]} name="wall-leadership">
        {renderWallFrames('right')}
      </group>
    </group>
  );
});
