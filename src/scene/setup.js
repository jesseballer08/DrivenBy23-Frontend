import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Maakt de scène, camera, renderer en camerabesturing aan.
// container = het HTML-element waarin het canvas komt.
export function createSetup(container) {
  // Scene: de 3D-ruimte waarin alle objecten staan
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111111);

  // Camera: kijkhoek 60°, verhouding van het scherm, zichtbaar van 0.1 tot 1000 units ver
  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, 2, 5);

  // Renderer: tekent de scène op een <canvas>
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  // OrbitControls: met de muis rond de scène draaien en zoomen (handig tijdens het bouwen)
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  // Als het venster van grootte verandert, passen camera en renderer zich aan
  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize);

  return { scene, camera, renderer, controls };
}