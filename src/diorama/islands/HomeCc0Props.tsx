import { memo, Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { PALETTE, getToonRamp } from '../dioramaArt';

const HOME_MODEL_PATHS = [
  '/models/home/tree_palmDetailedTall.glb',
  '/models/home/tree_palmBend.glb',
] as const;

HOME_MODEL_PATHS.forEach((p) => useGLTF.preload(p));

function makeHomeToon(orig: THREE.Material, ramp: THREE.DataTexture): THREE.MeshToonMaterial {
  const name = (orig.name || '').toLowerCase();
  const std = orig as THREE.MeshStandardMaterial;
  let col = '#EFE6D2';
  if (name.includes('leaf') || name.includes('grass')) {
    col = '#3E8C72';
  } else if (name.includes('wood') || name.includes('bark') || name.includes('dirt')) {
    col = '#6E4C32';
  } else if (name.includes('default')) {
    col = '#7B6858';
  } else if (std.color) {
    col = `#${std.color.getHexString()}`;
  } else {
    col = PALETTE.foliageMid;
  }
  return new THREE.MeshToonMaterial({
    color: col,
    gradientMap: ramp,
  });
}

function useCenteredToonModel(url: string, ramp: THREE.DataTexture) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const wrapper = new THREE.Group();
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        obj.material = makeHomeToon(origMat, ramp);
        obj.frustumCulled = false;
      }
    });
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -box.min.y, -center.z);
    wrapper.add(clone);
    return wrapper;
  }, [ramp, scene]);
}

function HomeCc0PropsInner() {
  const ramp = useMemo(() => getToonRamp(), []);
  const palmTall = useCenteredToonModel('/models/home/tree_palmDetailedTall.glb', ramp);
  const palmBend = useCenteredToonModel('/models/home/tree_palmBend.glb', ramp);

  return (
    <group name="home-cc0-nature">
      <primitive object={palmBend} position={[-3.35, 0.04, 1.35]} scale={1.18} rotation={[0, 0.85, 0]} />
      <primitive object={palmTall} position={[3.35, 0.04, 1.15]} scale={1.08} rotation={[0, -0.5, 0]} />
    </group>
  );
}

export const HomeCc0Props = memo(function HomeCc0Props() {
  return (
    <Suspense fallback={null}>
      <HomeCc0PropsInner />
    </Suspense>
  );
});
