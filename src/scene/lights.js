import * as THREE from 'three';

const AMBIENT_INTENSITY = 1.12;
const SPOTLIGHT_INTENSITY = 320;
const SPOTLIGHT_HEIGHT = 26;
const SPOTLIGHT_ANGLE = 0.48;

export function addLights(scene) {
  const ambientLight = new THREE.AmbientLight(0xffffff, AMBIENT_INTENSITY);
  scene.add(ambientLight);

  const spotLights = [];

  for (const x of [-7, 7]) {
    for (const z of [-3.5, 3.5]) {
      const target = new THREE.Object3D();
      target.position.set(x * 0.7, 0, z * 0.7);
      scene.add(target);

      const spotLight = new THREE.SpotLight(
        0xffffff,
        SPOTLIGHT_INTENSITY,
        0,
        SPOTLIGHT_ANGLE,
        0.55,
        2
      );
      spotLight.position.set(x, SPOTLIGHT_HEIGHT, z);
      spotLight.target = target;
      scene.add(spotLight);
      spotLights.push(spotLight);
    }
  }

  return { ambientLight, spotLights };
}
