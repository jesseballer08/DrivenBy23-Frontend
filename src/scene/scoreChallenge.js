import * as THREE from 'three';
import { watch } from 'vue';
import { years } from '../data/years.js';
import {
  selectedYear,
  uitdagingBezig,
  uitdagingMelding,
  uitdagingVoortgang,
  uitdagingKlok,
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

// De opdracht van 1993 (#34): "41 points per game".
// In de finale tegen Phoenix scoorde Jordan gemiddeld 41 punten per wedstrijd.
// De bezoeker scoort zelf 41 punten voor de klok afloopt: +2 binnen de lijn, +3 erachter.

const JAAR = 1993;
const UITDAGING = years.find((item) => item.year === JAAR).uitdaging;

const SPEELTIJD = 35; // seconden op de klok
const SCHOT_DUUR = 650; // sneller dan in 1992, want de klok loopt (ms)
const VAL_DUUR = 180; // zo lang valt de bal door het net (ms)
const NA_LAATSTE = 2200; // zo lang blijft "THREE-PEAT" op het scherm (ms)
const OPNIEUW_NA = 2200; // zo lang blijft "TIME'S UP!" staan voor je opnieuw begint (ms)
const PUNTEN_DUUR = 700; // zo lang staat "+2" of "+3" onderaan (ms)
const FLITS_DUUR = 300; // zo lang flitst de ring wit na een treffer (ms)

const ROOD = 0xce1141;
const WIT = 0xffffff;

export function setupScoreChallenge({ scene, camera, renderer }) {
  const canvas = renderer.domElement;
  const raycaster = new THREE.Raycaster();

  const groep = new THREE.Group();
  groep.name = 'uitdaging-1993';
  groep.visible = false;
  scene.add(groep);

  // Oplichtende driepuntlijnen (daarachter is het +3) en ringen om op te mikken
  const lijnMateriaal = new THREE.MeshBasicMaterial({ color: ROOD, transparent: true, opacity: 0.8 });
  groep.add(maakDriepuntLijnen(lijnMateriaal));
  const ringen = maakRingDoelen();
  groep.add(ringen.groep);

  const bal = maakBal();
  bal.name = 'schot-bal-1993';
  scene.add(bal);

  let actief = false; // loopt de opdracht van 1993?
  let schotBezig = false; // vliegt de bal?
  let klaar = false; // 41 punten gehaald?
  let tijdOp = false; // klok op 0:00?
  let klokStart = null; // wanneer startte de klok? (bij het eerste schot)
  let flitsTijden = ringen.gloedRingen.map(() => null);
  let lusId = null;
  let stopSchot = null;
  let wachtId = null;
  let meldingId = null;

  // Elke frame: lijnen en ringen pulseren, en de klok telt af
  function lus(nu) {
    const golf = 0.5 + 0.5 * Math.sin(nu / 250);
    lijnMateriaal.opacity = 0.45 + 0.45 * golf;

    ringen.gloedRingen.forEach((gloed, i) => {
      const flits = flitsTijden[i] !== null && nu - flitsTijden[i] < FLITS_DUUR;
      gloed.material.color.set(flits ? WIT : ROOD);
      gloed.material.opacity = flits ? 1 : 0.5 + 0.5 * golf;
    });

    // De klok: alleen het scherm bijwerken als er een hele seconde voorbij is
    if (klokStart !== null && !klaar && !tijdOp) {
      const rest = SPEELTIJD - (nu - klokStart) / 1000;
      const seconden = Math.max(0, Math.ceil(rest));
      if (seconden !== uitdagingKlok.value) {
        uitdagingKlok.value = seconden;
      }
      if (rest <= 0) {
        tijdIsOp();
      }
    }

    lusId = requestAnimationFrame(lus);
  }

  // Score en klok terug naar het begin
  function opnieuw() {
    tijdOp = false;
    klokStart = null;
    uitdagingVoortgang.value = 0;
    uitdagingKlok.value = SPEELTIJD;
    uitdagingMelding.value = '';
  }

  // Alles klaarzetten en tonen
  function toon() {
    groep.visible = true;
    bal.visible = false;
    schotBezig = false;
    klaar = false;
    flitsTijden = ringen.gloedRingen.map(() => null);
    opnieuw();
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
    klokStart = null;
    uitdagingMelding.value = '';
    uitdagingKlok.value = null;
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

  // Toont even een melding onderaan
  function toonMelding(tekst, duur) {
    uitdagingMelding.value = tekst;
    clearTimeout(meldingId);
    meldingId = setTimeout(() => {
      uitdagingMelding.value = '';
    }, duur);
  }

  // De klok is op 0:00: een bal in de lucht telt niet meer, daarna opnieuw beginnen
  function tijdIsOp() {
    tijdOp = true;
    if (stopSchot) stopSchot();
    bal.visible = false;
    schotBezig = false;
    uitdagingKlok.value = 0; // het scherm toont nu "TIME'S UP!"
    toonMelding(UITDAGING.fout, OPNIEUW_NA);

    wachtId = setTimeout(() => {
      if (actief) opnieuw();
    }, OPNIEUW_NA);
  }

  // Raak! Punten erbij, ring flitst
  function raak(ringIndex, punten) {
    schotBezig = false;
    if (tijdOp) return;

    flitsTijden[ringIndex] = performance.now();
    uitdagingVoortgang.value += punten;
    toonMelding(`+${punten}`, PUNTEN_DUUR);

    // 41 gehaald: "THREE-PEAT" op het scherm, daarna de stat
    if (uitdagingVoortgang.value >= UITDAGING.doel) {
      klaar = true;
      clearTimeout(meldingId);
      uitdagingMelding.value = '';
      wachtId = setTimeout(() => {
        if (actief) voltooiUitdaging();
      }, NA_LAATSTE);
    }
  }

  // Rondkijken: richtpunt rood als het op een ring staat
  canvas.addEventListener('pointermove', () => {
    if (!actief || schotBezig || klaar || tijdOp || !muisVast.value) return;
    if (raakRing(raycaster, camera, ringen.doelwitten) !== null) {
      richtpuntActief.value = true;
    }
  });

  // Klik: schieten. Het eerste schot start de klok.
  canvas.addEventListener('pointerup', () => {
    if (!actief || schotBezig || klaar || tijdOp || !muisVast.value) return;
    const ringIndex = raakRing(raycaster, camera, ringen.doelwitten);
    if (ringIndex === null) return;

    if (klokStart === null) {
      klokStart = performance.now();
    }

    // Achter de lijn = 3 punten, anders 2 (bepaald op het moment van schieten)
    const punten = achterDeLijn(camera.position.x, camera.position.z, ringIndex) ? 3 : 2;

    schotBezig = true;
    richtpuntActief.value = false;
    stopSchot = schietBal({
      bal,
      camera,
      ringIndex,
      duur: SCHOT_DUUR,
      valDuur: VAL_DUUR,
      klaar: () => raak(ringIndex, punten),
    });
  });
}