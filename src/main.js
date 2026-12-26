import './style.css';
import * as THREE from 'three';
import { createApp, watch } from 'vue';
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
import { createAudienceLights } from './scene/audienceLights.js';
import { createCrowd } from './scene/crowd.js';
import { loadAudience } from './state/audience.js';
import { createBanners } from './scene/banners.js';
import { createJerseys } from './scene/jerseys.js';
import { setupBannerInteraction } from './scene/interaction.js';
import { createScreens } from './scene/screens.js';
import { setupPause } from './scene/pause.js';
import { setupPassChallenge } from './scene/passChallenge.js';
import { setupShotChallenge } from './scene/shotChallenge.js';
import { setupScoreChallenge } from './scene/scoreChallenge.js';
import { setupHoldChallenge } from './scene/holdChallenge.js';
import { setupFluChallenge } from './scene/fluChallenge.js';
import { setupLastShotChallenge } from './scene/lastShotChallenge.js';
import { setupArenaButton } from './scene/arenaButton.js';
import { addLights } from './scene/lights.js';
import { createLightControl } from './scene/lightControl.js';
import { createFirstPersonControls } from './scene/firstPerson.js';
import {
  arenaLoadStatus,
  arenaLoadError,
  setArenaRetryHandler,
  experienceStarted,
  introFading,
} from './state/experience.js';
import { createIntroBasketball } from './scene/introBasketball.js';

createApp(App).mount('#app');

// Scene, camera en renderer aanmaken in <div id="scene">
const container = document.querySelector('#scene');
const { scene, camera, renderer } = createSetup(container);
let introBasketball = createIntroBasketball();

// De telling van Render mag het laden van de arena niet vertragen.
const tribune = createAudienceLights(camera);
scene.add(tribune.groep);
loadAudience();

// Publiek op de tribunes (#79). Waar een lichtje van een fan zweeft, blijft de stoel leeg.
const publiek = createCrowd(tribune.groep);
scene.add(publiek.groep);

// First person: muis vastzetten om rond te kijken, pijltjestoetsen om te lopen (#49)
const firstPerson = createFirstPersonControls({ camera, domElement: renderer.domElement });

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
scene.add(createScreens(firstPerson.toonScherm, tribune.toonLicht));

// De truitjes van Jordan, Pippen en Rodman, aan de overkant van de banners
const truitjes = createJerseys();
scene.add(truitjes.groep);

// Lichten, en één gedeelde regeling om ze te dimmen (pauze en 1996).
// De spot van de truitjes hoort erbij, zodat hij mee dimt.
const lichten = addLights(scene);
lichten.spotLights.push(truitjes.licht);
const licht = createLightControl(lichten);

// De pauze tussen 1993 en 1996: licht dimmen, 23 → 45, en terug na een klik
setupPause({ camera, renderer, middenNummer, licht });

// Opdrachten voor de stats (#34, #35). Na de banners, zodat hun richtpunt voorrang krijgt.
setupPassChallenge({ scene, camera, renderer }); // 1991: pass naar Paxson
setupShotChallenge({ scene, camera, renderer }); // 1992: zes driepunters
setupScoreChallenge({ scene, camera, renderer }); // 1993: 41 punten tegen de klok
setupHoldChallenge({ scene, camera, renderer, middenNummer, licht }); // 1996: 72 zeges
const griep = setupFluChallenge({ scene, camera, renderer }); // 1997: drie keer raak schieten met de griep
setupLastShotChallenge({ scene, camera, renderer }); // 1998: steal en het laatste shot

// De knop tussen de banners (SEE THE STATS / WHAT HAPPENED NEXT?).
// Als laatste, zodat een klik erop niet meteen ook in een net gestarte opdracht telt.
setupArenaButton({ scene, camera, renderer });

watch(experienceStarted, (started) => {
  renderer.domElement.classList.toggle('is-arena-active', started);
  if (started) {
    firstPerson.start(); // de bezoeker staat nu op het veld
    introBasketball.dispose();
  } else {
    introBasketball = createIntroBasketball();
  }
});

watch(introFading, (isFading) => {
  renderer.domElement.classList.toggle('is-intro-fading', isFading);
});

// Klok om te meten hoeveel tijd er tussen twee frames zit (voor een gelijke loopsnelheid)
const klok = new THREE.Clock();

// Animatielus: wordt elke frame opnieuw uitgevoerd (ongeveer 60 keer per seconde)
renderer.setAnimationLoop((time) => {
  const delta = Math.min(klok.getDelta(), 0.1); // nooit een grote sprong, ook niet na een pauze

  if (experienceStarted.value) {
    firstPerson.update(delta * griep.loopFactor()); // trager lopen als je ziek bent (1997)
    griep.update(time); // het beeld zwaait als je ziek bent (1997)
    publiek.update(time); // het publiek wiebelt, doet de wave en springt na het winnende schot
    renderer.render(scene, camera);
  } else {
    introBasketball.render(renderer, time);
  }
});