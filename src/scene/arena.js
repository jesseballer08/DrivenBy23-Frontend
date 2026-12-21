import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MODEL_PATH = '/models/lowpoly_basketball_stadium.glb';
const COURT_LENGTH = 28.65;
const COURT_WIDTH = 15.24;
const COURT_MESH_NAME = 'BasketBall_Stadium003_Color_0';

export async function loadArena() {
  const gltf = await new GLTFLoader().loadAsync(MODEL_PATH);
  const arena = gltf.scene;
  let courtMesh;

  arena.updateMatrixWorld(true);
  arena.traverse((object) => {
    if (object.isMesh && object.name === COURT_MESH_NAME) {
      courtMesh = object;
    }
  });

  if (!courtMesh) {
    throw new Error(`Could not find the court mesh "${COURT_MESH_NAME}".`);
  }

  const courtBounds = new THREE.Box3().setFromObject(courtMesh);
  const courtSize = courtBounds.getSize(new THREE.Vector3());
  const courtCenter = courtBounds.getCenter(new THREE.Vector3());

  if (courtSize.x === 0 || courtSize.z === 0) {
    throw new Error('The imported court has invalid dimensions.');
  }

  const scale = (
    COURT_LENGTH / courtSize.z +
    COURT_WIDTH / courtSize.x
  ) / 2;

  arena.scale.setScalar(scale);
  arena.position.set(
    -courtCenter.x * scale,
    -courtBounds.min.y * scale,
    -courtCenter.z * scale
  );

  return arena;
}
