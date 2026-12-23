import * as THREE from 'three';
import { watch } from 'vue';
import { years } from '../data/years.js';
import { RINGEN } from '../data/court.js';
import {
  selectedYear,
  uitdagingBezig,
  uitdagingMelding,
  uitdagingVoortgang,
  uitdagingReeks,
  voltooiUitdaging,
} from '../state/selection.js';
import { muisVast, richtpuntActief } from '../state/movement.js';
import { maakRingDoelen, raakRing, maakBal, schietBal } from './courtTargets.js';

// De opdracht van 1993 (#34, aangepast in de bug over de te lange challenge): "On fire".
// In de finale tegen Phoenix scoorde Jordan gemiddeld 41 punten per wedstrijd.
// Elke treffer na elkaar is meer waard (+2, +3, +4...), zodat je met ongeveer 8 snelle
// treffers aan 41 zit. Schiet je te lang niet, dan valt je reeks terug naar +2.

const JAAR = 1993;
const UITDAGING = years.find((item) => item.year === JAAR).uitdaging;

const SCHOT_DUUR = 550; // korter dan in 1992: het moet snel gaan (ms)
const VAL_DUUR = 160; // zo lang valt de bal door het net (ms)
const EERSTE_TREFFER = 2; // de eerste treffer van een reeks is +2, daarna +3, +4...
const REEKS_TIJD = 3000; // zo lang mag je wachten na een treffer, anders is de reeks weg (ms)
const HEATING_UP = 3; // vanaf zoveel treffers op rij: "HEATING UP"
const ON_FIRE = 5; // vanaf zoveel treffers op rij: "ON FIRE" en vlammen
const NA_LAATSTE = 2200; // zo lang blijft "THREE-PEAT" op het scherm (ms)
const PUNTEN_DUUR = 900; // zo lang staat "+5 ON FIRE!" onderaan (ms)
const FOUT_DUUR = 1500; // zo lang staat "TOO SLOW!" onderaan (ms)
const FLITS_DUUR = 300; // zo lang flitst de ring wit na een treffer (ms)

// Vlammen rond de ring
const AANTAL_VLAMMEN = 10;
const VLAM_STRAAL = 0.32; // net zo groot als de ring

const ROOD = 0xce1141;
const ORANJE = 0xff7a00;
const WIT = 0xffffff;

// Maakt een krans van kleine oranje kegels rond een ring: de "vlammen" als je on fire bent
function maakVlammen(ring) {
  const groep = new THREE.Group();
  groep.position.set(ring.x, ring.y, ring.z);

  for (let i = 0; i < AANTAL_VLAMMEN; i++) {
    const hoek = (i / AANTAL_VLAMMEN) * Math.PI * 2;
    const vlam = new THREE.Mesh(
      new THREE.ConeGeometry(0.07, 0.4, 8),
      new THREE.MeshBasicMaterial({
        color: ORANJE,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending, // licht telt op, zoals vuur
        depthWrite: false,
      })
    );
    vlam.position.set(Math.cos(hoek) * VLAM_STRAAL, 0.2, Math.sin(hoek) * VLAM_STRAAL);
    vlam.userData.fase = Math.random() * Math.PI * 2; // elke vlam flikkert anders
    groep.add(vlam);
  }

  groep.visible = false;
  return groep;
}

export function setupScoreChallenge({ scene, camera, renderer }) {
  const canvas = renderer.domElement;
  const raycaster = new THREE.Raycaster();

  const groep = new THREE.Group();
  groep.name = 'uitdaging-1993';
  groep.visible = false;
  scene.add(groep);

  // Ringen om op te mikken (geen driepuntlijn: afstand telt hier niet)
  const ringen = maakRingDoelen();
  groep.add(ringen.groep);

  // Vlammen rond elke ring, alleen zichtbaar als je on fire bent
  const vlammen = RINGEN.map((ring) => maakVlammen(ring));
  groep.add(...vlammen);

  const bal = maakBal();
  bal.name = 'schot-bal-1993';
  scene.add(bal);

  let actief = false; // loopt de opdracht van 1993?
  let schotBezig = false; // vliegt de bal?
  let klaar = false; // 41 punten gehaald?
  let reeks = 0; // aantal treffers na elkaar
  let laatsteTreffer = null; // wanneer was de laatste treffer?
  let flitsTijden = ringen.gloedRingen.map(() => null);
  let lusId = null;
  let stopSchot = null;
  let wachtId = null;
  let meldingId = null;

  // Hoeveel is de volgende treffer waard?
  function volgendePunten() {
    return EERSTE_TREFFER + reeks;
  }

  // Toont even een melding onderaan
  function toonMelding(tekst, duur) {
    uitdagingMelding.value = tekst;
    clearTimeout(meldingId);
    meldingId = setTimeout(() => {
      uitdagingMelding.value = '';
    }, duur);
  }

  // Reeks kwijt: terug naar +2 (de punten blijf je houden)
  function reeksKwijt() {
    reeks = 0;
    laatsteTreffer = null;
    uitdagingReeks.value = volgendePunten();
    toonMelding(UITDAGING.fout, FOUT_DUUR);
  }

  // Elke frame: ringen pulseren (oranje als je on fire bent), vlammen flikkeren,
  // en de reeks valt weg als je te lang wacht
  function lus(nu) {
    const golf = 0.5 + 0.5 * Math.sin(nu / 250);
    const onFire = reeks >= ON_FIRE;

    ringen.gloedRingen.forEach((gloed, i) => {
      const flits = flitsTijden[i] !== null && nu - flitsTijden[i] < FLITS_DUUR;
      gloed.material.color.set(flits ? WIT : onFire ? ORANJE : ROOD);
      gloed.material.opacity = flits ? 1 : 0.5 + 0.5 * golf;
    });

    for (const krans of vlammen) {
      krans.visible = onFire;
      if (!onFire) continue;
      for (const vlam of krans.children) {
        vlam.scale.y = 0.6 + 0.7 * Math.abs(Math.sin(nu / 90 + vlam.userData.fase));
      }
    }

    // Te lang gewacht na de laatste treffer? (niet terwijl de bal nog vliegt)
    if (!klaar && !schotBezig && laatsteTreffer !== null && nu - laatsteTreffer > REEKS_TIJD) {
      reeksKwijt();
    }

    lusId = requestAnimationFrame(lus);
  }

  // Alles klaarzetten en tonen
  function toon() {
    groep.visible = true;
    bal.visible = false;
    schotBezig = false;
    klaar = false;
    reeks = 0;
    laatsteTreffer = null;
    flitsTijden = ringen.gloedRingen.map(() => null);
    uitdagingVoortgang.value = 0;
    uitdagingReeks.value = volgendePunten();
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
    uitdagingReeks.value = null;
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

  // Raak! Punten volgens de reeks, de reeks gaat omhoog
  function raak(ringIndex) {
    schotBezig = false;
    flitsTijden[ringIndex] = performance.now();

    const punten = volgendePunten();
    reeks += 1;
    laatsteTreffer = performance.now();
    uitdagingVoortgang.value += punten;
    uitdagingReeks.value = volgendePunten();

    // 41 gehaald: "THREE-PEAT" op het scherm, daarna de stat
    if (uitdagingVoortgang.value >= UITDAGING.doel) {
      klaar = true;
      clearTimeout(meldingId);
      uitdagingMelding.value = '';
      wachtId = setTimeout(() => {
        if (actief) voltooiUitdaging();
      }, NA_LAATSTE);
      return;
    }

    let tekst = `+${punten}`;
    if (reeks >= ON_FIRE) tekst += ' ON FIRE!';
    else if (reeks >= HEATING_UP) tekst += ' HEATING UP';
    toonMelding(tekst, PUNTEN_DUUR);
  }

  // Rondkijken: richtpunt rood als het op een ring staat
  canvas.addEventListener('pointermove', () => {
    if (!actief || schotBezig || klaar || !muisVast.value) return;
    if (raakRing(raycaster, camera, ringen.doelwitten) !== null) {
      richtpuntActief.value = true;
    }
  });

  // Klik: schieten op de ring in het richtpunt
  canvas.addEventListener('pointerup', () => {
    if (!actief || schotBezig || klaar || !muisVast.value) return;
    const ringIndex = raakRing(raycaster, camera, ringen.doelwitten);
    if (ringIndex === null) return;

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