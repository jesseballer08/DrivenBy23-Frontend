import * as THREE from 'three';
import { watch } from 'vue';
import { years } from '../data/years.js';
import {
  selectedYear,
  uitdagingBezig,
  uitdagingMelding,
  uitdagingVoortgang,
  voltooiUitdaging,
} from '../state/selection.js';
import { muisVast, richtpuntActief } from '../state/movement.js';
import {
  achterDeLijn,
  maakDriepuntLijnen,
  maakRingDoelen,
  raakRing,
  maakBal,
  schietBal,
} from './courtTargets.js';

// De opdracht van 1992 (#34): "Six Threes".
// In wedstrijd 1 van de finale tegen Portland maakte Jordan zes driepunters in één helft,
// en haalde hij daarna verbaasd zijn schouders op ("The Shrug").
// De bezoeker moet zelf zes keer scoren van achter de driepuntlijn.

const JAAR = 1992;
const UITDAGING = years.find((item) => item.year === JAAR).uitdaging;

const SCHOT_DUUR = 1000; // zo lang vliegt de bal naar de ring (ms)
const VAL_DUUR = 250; // zo lang valt de bal door het net (ms)
const NA_LAATSTE = 2200; // zo lang blijft "THE SHRUG" op het scherm (ms)
const MELDING_DUUR = 1800; // zo lang blijft een melding onderaan staan (ms)
const FLITS_DUUR = 400; // zo lang flitst de ring wit na een treffer (ms)

const ROOD = 0xce1141;
const WIT = 0xffffff;

export function setupShotChallenge({ scene, camera, renderer }) {
  const canvas = renderer.domElement;
  const raycaster = new THREE.Raycaster();

  const groep = new THREE.Group();
  groep.name = 'uitdaging-1992';
  groep.visible = false;
  scene.add(groep);

  // Oplichtende driepuntlijnen en ringen om op te mikken
  const lijnMateriaal = new THREE.MeshBasicMaterial({ color: ROOD, transparent: true, opacity: 0.8 });
  groep.add(maakDriepuntLijnen(lijnMateriaal));
  const ringen = maakRingDoelen();
  groep.add(ringen.groep);

  const bal = maakBal();
  bal.name = 'schot-bal-1992';
  scene.add(bal);

  let actief = false; // loopt de opdracht van 1992?
  let schotBezig = false; // vliegt de bal?
  let klaar = false; // alle zes gemaakt?
  let flitsTijden = ringen.gloedRingen.map(() => null); // wanneer flitste elke ring wit?
  let lusId = null;
  let stopSchot = null;
  let wachtId = null;
  let meldingId = null;

  // Elke frame: lijnen en ringen pulseren, een ring flitst wit na een treffer
  function lus(nu) {
    const golf = 0.5 + 0.5 * Math.sin(nu / 250); // gaat tussen 0 en 1 op en neer
    lijnMateriaal.opacity = 0.45 + 0.45 * golf;

    ringen.gloedRingen.forEach((gloed, i) => {
      const flits = flitsTijden[i] !== null && nu - flitsTijden[i] < FLITS_DUUR;
      gloed.material.color.set(flits ? WIT : ROOD);
      gloed.material.opacity = flits ? 1 : 0.5 + 0.5 * golf;
    });

    lusId = requestAnimationFrame(lus);
  }

  // Alles klaarzetten en tonen
  function toon() {
    groep.visible = true;
    bal.visible = false;
    schotBezig = false;
    klaar = false;
    flitsTijden = ringen.gloedRingen.map(() => null);
    uitdagingVoortgang.value = 0;
    uitdagingMelding.value = '';
    lusId = requestAnimationFrame(lus);
  }

  // Alles stoppen en verbergen (opdracht gelukt, of de bezoeker koos een ander jaar)
  function verberg() {
    cancelAnimationFrame(lusId);
    if (stopSchot) stopSchot();
    clearTimeout(wachtId);
    clearTimeout(meldingId);
    groep.visible = false;
    bal.visible = false;
    schotBezig = false;
    uitdagingMelding.value = '';
    richtpuntActief.value = false;
  }

  // Start of stop de opdracht als het jaar of de knop "SEE THE STATS" verandert
  watch([uitdagingBezig, selectedYear], () => {
    const moetActief = uitdagingBezig.value && selectedYear.value === JAAR;
    if (moetActief === actief) return;
    actief = moetActief;
    if (actief) {
      toon();
    } else {
      verberg();
    }
  });

  // Toont even een melding onderaan (bijvoorbeeld: sta achter de lijn)
  function toonMelding(tekst) {
    uitdagingMelding.value = tekst;
    clearTimeout(meldingId);
    meldingId = setTimeout(() => {
      uitdagingMelding.value = '';
    }, MELDING_DUUR);
  }

  // Raak! Ring flitst, een bolletje op het scherm kleurt rood
  function raak(ringIndex) {
    schotBezig = false;
    flitsTijden[ringIndex] = performance.now();
    uitdagingVoortgang.value += 1;

    // Alle zes gemaakt: "THE SHRUG" op het scherm, daarna de stat
    if (uitdagingVoortgang.value >= UITDAGING.doel) {
      klaar = true;
      wachtId = setTimeout(() => {
        if (actief) voltooiUitdaging();
      }, NA_LAATSTE);
    }
  }

  // Rondkijken: richtpunt rood als het op een ring staat
  canvas.addEventListener('pointermove', () => {
    if (!actief || schotBezig || klaar || !muisVast.value) return;
    if (raakRing(raycaster, camera, ringen.doelwitten) !== null) {
      richtpuntActief.value = true;
    }
  });

  // Klik: schieten op de ring in het richtpunt, maar alleen van achter de driepuntlijn
  canvas.addEventListener('pointerup', () => {
    if (!actief || schotBezig || klaar || !muisVast.value) return;
    const ringIndex = raakRing(raycaster, camera, ringen.doelwitten);
    if (ringIndex === null) return;

    if (!achterDeLijn(camera.position.x, camera.position.z, ringIndex)) {
      toonMelding(UITDAGING.fout);
      return;
    }

    schotBezig = true;
    richtpuntActief.value = false;
    stopSchot = schietBal({
      bal,
      camera,
      ringIndex,
      duur: SCHOT_DUUR,
      valDuur: VAL_DUUR,
      klaar: () => raak(ringIndex),
    });
  });
}