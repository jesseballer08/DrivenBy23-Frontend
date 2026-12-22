import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MODEL_PATH = '/models/basketball.glb';
const ROTATION_PERIOD_SECONDS = 12;
const MAX_POINTER_ROTATION = THREE.MathUtils.degToRad(8);
const POINTER_SMOOTHING = 5;

function disposeModel(model) {
  const textures = new Set();

  model.traverse((object) => {
    if (!object.isMesh) return;

    object.geometry.dispose();
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];

    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value && value.isTexture) textures.add(value);
      }
      material.dispose();
    }
  });

  for (const texture of textures) {
    texture.dispose();
  }
}

export async function loadBasketballModel() {
  const gltf = await new GLTFLoader().loadAsync(MODEL_PATH);
  const bounds = new THREE.Box3().setFromObject(gltf.scene);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const maxDimension = Math.max(size.x, size.y, size.z);

  if (!Number.isFinite(maxDimension) || maxDimension <= 0) {
    disposeModel(gltf.scene);
    throw new Error('The intro basketball model has invalid dimensions.');
  }

  const modelRoot = new THREE.Group();
  modelRoot.scale.setScalar(2 / maxDimension);
  modelRoot.position.copy(center).multiplyScalar(-2 / maxDimension);
  modelRoot.add(gltf.scene);
  return modelRoot;
}

export function createIntroBasketball() {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);

  const ambientLight = new THREE.AmbientLight(0xffead5, 0.72);
  const keyLight = new THREE.DirectionalLight(0xffd19a, 1.9);
  keyLight.position.set(-3, 4, 5);
  const rimLight = new THREE.PointLight(0xce1141, 3.2, 0, 2);
  rimLight.position.set(1.5, 0.8, -1.5);
  scene.add(ambientLight, keyLight, rimLight);

  const placement = new THREE.Group();
  scene.add(placement);

  const pointerRotation = new THREE.Group();
  const automaticRotation = new THREE.Group();
  const naturalTilt = new THREE.Group();
  naturalTilt.rotation.z = -0.07;
  placement.add(pointerRotation);
  pointerRotation.add(automaticRotation);
  automaticRotation.add(naturalTilt);

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointerPreference = window.matchMedia('(hover: hover) and (pointer: fine)');
  let disposed = false;
  let reducedMotion = motionPreference.matches;
  let modelRoot = null;
  let animationStartTime = null;
  let previousFrameTime = null;
  let pointerListenersAttached = false;
  const pointerTarget = { x: 0, y: 0 };
  const pointerCurrent = { x: 0, y: 0 };

  function resize() {
    const width = Math.max(window.innerWidth, 1);
    const height = Math.max(window.innerHeight, 1);
    const aspect = width / height;

    camera.left = -aspect;
    camera.right = aspect;
    camera.top = 1;
    camera.bottom = -1;
    camera.updateProjectionMatrix();

    const mobile = width <= 768;
    const centerX = mobile ? 0.82 : 0.72;
    const centerY = mobile ? 0.55 : 0.48;
    const diameter = mobile
      ? Math.min(width * 0.225, height * 0.405)
      : Math.min(width * 0.315, height * 0.585);

    placement.position.set((centerX * 2 - 1) * aspect, 1 - centerY * 2, 0);
    placement.scale.setScalar(diameter / height);
  }

  function onPointerMove(event) {
    if (event.pointerType !== 'mouse') return;

    const width = Math.max(window.innerWidth, 1);
    const height = Math.max(window.innerHeight, 1);
    pointerTarget.x = THREE.MathUtils.clamp(
      (event.clientY / height * 2 - 1) * MAX_POINTER_ROTATION,
      -MAX_POINTER_ROTATION,
      MAX_POINTER_ROTATION
    );
    pointerTarget.y = THREE.MathUtils.clamp(
      (event.clientX / width * 2 - 1) * MAX_POINTER_ROTATION,
      -MAX_POINTER_ROTATION,
      MAX_POINTER_ROTATION
    );
  }

  function resetPointerTarget() {
    pointerTarget.x = 0;
    pointerTarget.y = 0;
  }

  function syncPointerListeners() {
    const shouldListen = pointerPreference.matches && !reducedMotion && !disposed;
    if (shouldListen === pointerListenersAttached) return;

    if (shouldListen) {
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerleave', resetPointerTarget);
      window.addEventListener('pointercancel', resetPointerTarget);
    } else {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', resetPointerTarget);
      window.removeEventListener('pointercancel', resetPointerTarget);
      resetPointerTarget();
    }

    pointerListenersAttached = shouldListen;
  }

  function onMotionPreferenceChange(event) {
    reducedMotion = event.matches;
    animationStartTime = null;
    previousFrameTime = null;
    syncPointerListeners();
  }

  window.addEventListener('resize', resize);
  motionPreference.addEventListener('change', onMotionPreferenceChange);
  pointerPreference.addEventListener('change', syncPointerListeners);
  syncPointerListeners();
  resize();

  loadBasketballModel().then((model) => {
    if (disposed) {
      disposeModel(model);
      return;
    }

    modelRoot = model;
    naturalTilt.add(modelRoot);
    animationStartTime = null;
    previousFrameTime = null;
    resize();
  }).catch((error) => {
    console.error('Could not load the intro basketball model.', error);
  });

  return {
    render(renderer, time) {
      if (disposed) return;

      const frameTime = Number.isFinite(time) ? time : performance.now();
      let elapsedSeconds = 0;
      let deltaSeconds = 0;

      if (reducedMotion) {
        pointerCurrent.x = 0;
        pointerCurrent.y = 0;
        automaticRotation.rotation.y = 0;
        animationStartTime = null;
        previousFrameTime = null;
      } else if (modelRoot) {
        if (animationStartTime === null) {
          animationStartTime = frameTime;
          previousFrameTime = frameTime;
        }

        elapsedSeconds = (frameTime - animationStartTime) / 1000;
        deltaSeconds = Math.min(
          Math.max((frameTime - previousFrameTime) / 1000, 0),
          0.1
        );
        previousFrameTime = frameTime;

        const interpolation = 1 - Math.exp(-POINTER_SMOOTHING * deltaSeconds);
        pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * interpolation;
        pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * interpolation;
        automaticRotation.rotation.y = elapsedSeconds * (Math.PI * 2 / ROTATION_PERIOD_SECONDS);
      }

      pointerRotation.rotation.set(pointerCurrent.x, pointerCurrent.y, 0);
      renderer.setClearColor(0x000000, 0);
      renderer.render(scene, camera);
    },
    dispose() {
      if (disposed) return;

      disposed = true;
      window.removeEventListener('resize', resize);
      motionPreference.removeEventListener('change', onMotionPreferenceChange);
      pointerPreference.removeEventListener('change', syncPointerListeners);
      syncPointerListeners();
      if (modelRoot) {
        naturalTilt.remove(modelRoot);
        disposeModel(modelRoot);
        modelRoot = null;
      }
    },
  };
}
