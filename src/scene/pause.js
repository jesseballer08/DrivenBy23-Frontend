import * as THREE from 'three';
import { watch } from 'vue';
import { pause } from '../data/pause.js';
import { pauzeFase, eindigPauze } from '../state/progress.js';
import { muisVast, richtpuntActief } from '../state/movement.js';
import { setCenterNumber } from './centerNumber.js';

const LICHT_GEDIMD = 0.2; // tijdens de pauze brandt het licht op 20%
const LICHT_DUUR = 1500; // zo lang duurt het dimmen of weer aangaan (ms)
const DRAAI_DUUR = 700; // zo lang duurt het omdraaien van het rugnummer (ms)

// Het midden van het scherm: daar staat het richtpunt (#49)
const MIDDEN = new THREE.Vector2(0, 0);

// De pauze tussen 1993 en 1996: licht dimmen, 23 → 45, en terug na een klik op de 45
// middenNummer: de schijf uit centerNumber.js, lichten: wat addLights teruggeeft
export function setupPause({ camera, renderer, middenNummer, lichten }) {
  const canvas = renderer.domElement;
  const raycaster = new THREE.Raycaster();

  // Alle lichten en hun normale sterkte
  const alleLichten = [lichten.ambientLight, ...lichten.spotLights];
  const normaleSterkte = alleLichten.map((licht) => licht.intensity);
  let lichtAnimatie = null;

  // Laat het licht vloeiend naar een sterkte gaan (1 = normaal, LICHT_GEDIMD = gedimd)
  function zetLicht(doel) {
    if (lichtAnimatie !== null) cancelAnimationFrame(lichtAnimatie);

    const startFactoren = alleLichten.map((licht, i) => licht.intensity / normaleSterkte[i]);
    const start = performance.now();

    function stap(nu) {
      const voortgang = Math.min((nu - start) / LICHT_DUUR, 1);
      const zacht = voortgang * voortgang * (3 - 2 * voortgang); // rustig begin en einde

      alleLichten.forEach((licht, i) => {
        const factor = startFactoren[i] + (doel - startFactoren[i]) * zacht;
        licht.intensity = normaleSterkte[i] * factor;
      });

      lichtAnimatie = voortgang < 1 ? requestAnimationFrame(stap) : null;
    }

    lichtAnimatie = requestAnimationFrame(stap);
  }

  // Draait de schijf om zoals een munt en wisselt halverwege het nummer
  function draaiNummer(nummer) {
    const start = performance.now();
    let gewisseld = false;

    function stap(nu) {
      const voortgang = Math.min((nu - start) / DRAAI_DUUR, 1);
      // Smal worden tot (bijna) niets en weer breed: zo lijkt hij om te draaien
      middenNummer.scale.x = Math.max(Math.abs(Math.cos(voortgang * Math.PI)), 0.01);

      if (!gewisseld && voortgang >= 0.5) {
        setCenterNumber(middenNummer, nummer);
        gewisseld = true;
      }

      if (voortgang < 1) {
        requestAnimationFrame(stap);
      } else {
        middenNummer.scale.x = 1;
      }
    }

    requestAnimationFrame(stap);
  }

  // Kijkt met een Raycaster of het richtpunt (midden van het scherm) op het rugnummer staat
  function raaktNummer() {
    raycaster.setFromCamera(MIDDEN, camera);
    return raycaster.intersectObject(middenNummer).length > 0;
  }

  // Rondkijken tijdens de pauze: richtpunt rood als het op de 45 staat
  canvas.addEventListener('pointermove', () => {
    if (pauzeFase.value === 'bezig' && muisVast.value) {
      richtpuntActief.value = raaktNummer();
    }
  });

  // Klik met het richtpunt op de 45: de pauze is voorbij
  canvas.addEventListener('pointerup', () => {
    if (pauzeFase.value !== 'bezig' || !muisVast.value) return;

    if (raaktNummer()) {
      richtpuntActief.value = false;
      eindigPauze();
    }
  });

  // Reageren op de fase van de pauze
  watch(pauzeFase, (fase) => {
    if (fase === 'bezig') {
      zetLicht(LICHT_GEDIMD);
      draaiNummer(pause.pauseNumber); // 23 → 45
    }
    if (fase === 'terug') {
      zetLicht(1);
      draaiNummer(pause.backNumber); // 45 → 23
    }
  });
}