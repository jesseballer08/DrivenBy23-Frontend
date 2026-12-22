import './style.css';
import * as THREE from 'three';
import { createApp } from 'vue';
import App from './ui/App.vue';
import { createSetup } from './scene/setup.js';
import { loadArena } from './scene/arena.js';
import {
  applyBullsColors,
  createCourtText,
  createMirroredLights,
  createRoof,
} from './scene/bullsStyle.js';
import { createCenterNumber } from './scene/centerNumber.js';
import { createCourt } from './scene/court.js';
import { createStands } from './scene/stands.js';
import { createBanners } from './scene/banners.js';
import { setupBannerInteraction } from './scene/interaction.js';
import { createScreens } from './scene/screens.js';
import { setupPause } from './scene/pause.js';
import { addLights } from './scene/lights.js';
import {
  arenaLoadStatus,
  arenaLoadError,
  setArenaRetryHandler,
  experienceStarted,
  introFading,
} from './state/experience.js';
import { watch } from 'vue';
import { createIntroBasketball } from './scene/introBasketball.js';

createApp(App).mount('#app');

// Scene, camera, renderer en besturing aanmaken in <div id="scene">
const container = document.querySelector('#scene');
const { scene, camera, renderer, controls } = createSetup(container);
controls.enabled = false;
const introBasketball = createIntroBasketball();

let fallbackGroup = null;
let loadedArena = null;
let loadedExtras = null;

async function addArena() {
  arenaLoadStatus.value = 'loading';
  arenaLoadError.value = '';

  try {
    const arena = await loadArena();
    if (fallbackGroup) {
      scene.remove(fallbackGroup);
      fallbackGroup = null;
    }
    if (loadedArena) {
      scene.remove(loadedArena);
    }
    if (loadedExtras) {
      scene.remove(loadedExtras);
    }
    applyBullsColors(arena); // de arena in de kleuren van de Chicago Bulls
    loadedArena = arena;
    scene.add(arena);
    loadedExtras = new THREE.Group();
    loadedExtras.name = 'loaded-arena-extras';
    loadedExtras.add(
      createMirroredLights(arena), // lampenrekken ook aan de andere kant
      createCourtText(),
      createRoof()
    );
    scene.add(loadedExtras);
    arenaLoadStatus.value = 'ready';
  } catch (error) {
    console.error('Could not load the arena model; using the original scene.', error);
    arenaLoadError.value = 'De arena kon niet worden geladen. De reservearena wordt nu gebruikt.';
    if (!fallbackGroup) {
      fallbackGroup = new THREE.Group();
      fallbackGroup.name = 'fallback-arena';
      fallbackGroup.add(createCourt(), createStands());
      scene.add(fallbackGroup);
    }
    arenaLoadStatus.value = 'fallback';
  }
}

setArenaRetryHandler(() => addArena());
addArena();

// Rugnummer in de middencirkel (verandert tijdens de pauze van #33)
const middenNummer = createCenterNumber();
scene.add(middenNummer);

// De zes kampioensbanners, klikbaar gemaakt met een Raycaster
const banners = createBanners();
scene.add(banners);
setupBannerInteraction({ camera, renderer, banners });

// De twee schermen in de arena: links jaartal en titel, rechts de stat
scene.add(createScreens());

// Lichten (bewaard, zodat de pauze ze kan dimmen)
const lichten = addLights(scene);

// De pauze tussen 1993 en 1996: licht dimmen, 23 → 45, en terug na een klik
setupPause({ camera, renderer, middenNummer, lichten });

camera.fov = 65;
camera.updateProjectionMatrix();
camera.position.set(-18, 15, 0);
controls.target.set(0, 7.5, 0);
controls.update();

watch(experienceStarted, (started) => {
  controls.enabled = started;
  renderer.domElement.classList.toggle('is-arena-active', started);
  if (started) {
    introBasketball.dispose();
  }
});

watch(introFading, (isFading) => {
  renderer.domElement.classList.toggle('is-intro-fading', isFading);
});

// Animatielus: wordt elke frame opnieuw uitgevoerd (ongeveer 60 keer per seconde)
renderer.setAnimationLoop((time) => {
  if (experienceStarted.value) {
    controls.update();
    renderer.render(scene, camera);
  } else {
    introBasketball.render(renderer, time);
  }
});