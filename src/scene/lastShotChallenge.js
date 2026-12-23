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
import { maakSpeler } from './player.js';

// De opdracht van 1998 (#35): "The Last Shot".
// Wedstrijd 6 in Utah: de Jazz staan 86-85 voor met nog 18.9 seconden.
// Jordan steelt de bal van Karl Malone (nr. 32) en scoort met nog 5.2 seconden: 87-86.
// De bezoeker doet hetzelfde: eerst stelen, dan aan de andere kant een tweepunter maken
// voor de klok op 0:05.2 staat.

const JAAR = 1998;
const UITDAGING = years.find((item) => item.year === JAAR).uitdaging;

const MALONE = { x: 3.0, z: -11.5, nummer: '32' }; // in de post bij de basket van de Jazz
const DOEL_RING = 0; // de basket op +z: daar moet de bezoeker scoren
const VLOER_Y = 0.15; // hoogte van de vloer
const STEEL_AFSTAND = 3.5; // zo dicht moet je bij Malone staan om te stelen (meter)
const STEEL_DUUR = 350; // zo lang vliegt de bal van Malone naar jou (ms)
const HANDEN_MET_BAL = new THREE.Vector3(0, 1.15, 0.45); // de bal voor Malone (t.o.v. Malone)
const ARMEN_MET_BAL = -1.2; // Malone houdt de bal voor zich
const SCHOT_DUUR = 900; // zo lang vliegt de bal naar de ring (ms)
const VAL_DUUR = 220; // zo lang valt de bal door het net (ms)
const NA_LAATSTE = 2500; // zo lang blijft "BULLS 87 - 86 JAZZ" op het scherm (ms)
const TE_LAAT_DUUR = 2200; // zo lang blijft "TOO LATE!" staan voor je opnieuw begint (ms)
const MELDING_DUUR = 1500; // zo lang blijft een korte melding onderaan staan (ms)
const FLITS_DUUR = 300; // zo lang flitst de ring wit na de treffer (ms)

const PAARS = 0x4b2a7b; // shirt van de Jazz
const ROOD = 0xce1141;
const WIT = 0xffffff;
const MIDDEN = new THREE.Vector2(0, 0); // het richtpunt staat in het midden van het scherm

export function setupLastShotChallenge({ scene, camera, renderer }) {
  const canvas = renderer.domElement;
  const raycaster = new THREE.Raycaster();

  const groep = new THREE.Group();
  groep.name = 'uitdaging-1998';
  groep.visible = false;
  scene.add(groep);

  // Malone met de bal
  const malone = maakSpeler({ nummer: MALONE.nummer, shirtKleur: PAARS });
  malone.position.set(MALONE.x, VLOER_Y, MALONE.z);
  groep.add(malone);

  // Driepuntlijnen en de ring waar je moet scoren (pas zichtbaar na het stelen)
  const lijnMateriaal = new THREE.MeshBasicMaterial({ color: ROOD, transparent: true, opacity: 0.8 });
  const lijnen = maakDriepuntLijnen(lijnMateriaal);
  const ringen = maakRingDoelen();
  ringen.gloedRingen.forEach((gloed, i) => {
    gloed.visible = i === DOEL_RING; // alleen de goede basket licht op
  });
  const doelwit = [ringen.doelwitten[DOEL_RING]]; // alleen op die ring kan je schieten
  groep.add(lijnen, ringen.groep);

  const bal = maakBal();
  bal.name = 'laatste-bal';
  scene.add(bal);

  let actief = false; // loopt de opdracht van 1998?
  let fase = 'stelen'; // 'stelen' → 'steal-vlucht' → 'schot' → 'schieten' → 'klaar' (of 'te-laat')
  let klokStart = null; // wanneer begon de klok te lopen (na het stelen)
  let flitsTijd = null;
  let lusId = null;
  let stealId = null;
  let stopSchot = null;
  let wachtId = null;
  let meldingId = null;

  // Waar is de bal als Malone hem vasthoudt?
  function maloneHanden() {
    malone.updateMatrixWorld();
    return malone.localToWorld(HANDEN_MET_BAL.clone());
  }

  // De hint die bij deze fase hoort (na het stelen: scoor aan de andere kant)
  function faseHint() {
    return fase === 'schot' || fase === 'schieten' ? UITDAGING.schotHint : '';
  }

  // Toont even een melding onderaan, daarna weer de hint van deze fase
  function toonMelding(tekst) {
    uitdagingMelding.value = tekst;
    clearTimeout(meldingId);
    meldingId = setTimeout(() => {
      uitdagingMelding.value = faseHint();
    }, MELDING_DUUR);
  }

  // Elke frame: Malone kijkt naar je, de klok loopt, de ring pulseert
  function lus(nu) {
    malone.rotation.y = Math.atan2(
      camera.position.x - malone.position.x,
      camera.position.z - malone.position.z
    );

    // Zolang Malone de bal heeft, houdt hij hem voor zich
    const metBal = fase === 'stelen';
    for (const schouder of malone.userData.armen) {
      schouder.rotation.x = metBal ? ARMEN_MET_BAL : 0;
    }
    if (metBal) {
      bal.position.copy(maloneHanden());
    }

    // Lijnen en ring pulseren; de ring flitst wit na de treffer
    const golf = 0.5 + 0.5 * Math.sin(nu / 250);
    lijnMateriaal.opacity = 0.45 + 0.45 * golf;
    const gloed = ringen.gloedRingen[DOEL_RING];
    const flits = flitsTijd !== null && nu - flitsTijd < FLITS_DUUR;
    gloed.material.color.set(flits ? WIT : ROOD);
    gloed.material.opacity = flits ? 1 : 0.5 + 0.5 * golf;

    // De klok loopt af in tienden van seconden (naar boven afgerond, zoals een echt scorebord)
    if ((fase === 'schot' || fase === 'schieten') && klokStart !== null) {
      const rest = UITDAGING.klokStart - (nu - klokStart) / 1000;
      const tiende = Math.ceil(rest * 10) / 10;
      if (tiende !== uitdagingKlok.value) {
        uitdagingKlok.value = tiende;
      }
      if (rest <= UITDAGING.klokEinde) {
        teLaat();
      }
    }

    lusId = requestAnimationFrame(lus);
  }

  // Terug naar het begin: Malone heeft de bal, 85-86, 0:18.9
  function beginOpnieuw() {
    fase = 'stelen';
    klokStart = null;
    uitdagingVoortgang.value = UITDAGING.beginScore;
    uitdagingKlok.value = UITDAGING.klokStart;
    uitdagingMelding.value = '';
    lijnen.visible = false;
    ringen.groep.visible = false;
    bal.visible = true; // in de handen van Malone
  }

  // Alles klaarzetten en tonen
  function toon() {
    groep.visible = true;
    flitsTijd = null;
    beginOpnieuw();
    lusId = requestAnimationFrame(lus);
  }

  // Alles stoppen en verbergen (opdracht gelukt, of de bezoeker koos een ander jaar)
  function verberg() {
    cancelAnimationFrame(lusId);
    cancelAnimationFrame(stealId);
    if (stopSchot) stopSchot();
    clearTimeout(wachtId);
    clearTimeout(meldingId);
    groep.visible = false;
    bal.visible = false;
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

  // Staat het richtpunt op Malone?
  function raaktMalone() {
    raycaster.setFromCamera(MIDDEN, camera);
    return raycaster.intersectObject(malone, true).length > 0;
  }

  // De steal: de bal vliegt van Malone naar jou, daarna begint de klok te lopen
  function steel() {
    fase = 'steal-vlucht';
    richtpuntActief.value = false;
    const start = bal.position.clone();
    const begin = performance.now();

    function stap(nu) {
      const voortgang = Math.min((nu - begin) / STEEL_DUUR, 1);
      const doel = camera.position.clone();
      doel.y -= 0.5; // ter hoogte van je handen
      bal.position.lerpVectors(start, doel, voortgang);

      if (voortgang < 1) {
        stealId = requestAnimationFrame(stap);
      } else {
        bal.visible = false; // je hebt de bal
        startSchotFase();
      }
    }

    stealId = requestAnimationFrame(stap);
  }

  // Na de steal: de klok loopt, de ring aan de andere kant licht op
  function startSchotFase() {
    fase = 'schot';
    klokStart = performance.now();
    lijnen.visible = true;
    ringen.groep.visible = true;
    uitdagingMelding.value = UITDAGING.schotHint;
  }

  // De klok staat op 0:05.2 en je hebt nog niet gescoord: opnieuw
  function teLaat() {
    fase = 'te-laat';
    if (stopSchot) stopSchot();
    bal.visible = false;
    uitdagingKlok.value = UITDAGING.klokEinde; // het scherm toont nu "TOO LATE!"
    clearTimeout(meldingId);
    uitdagingMelding.value = UITDAGING.teLaatMelding;

    wachtId = setTimeout(() => {
      if (actief) beginOpnieuw();
    }, TE_LAAT_DUUR);
  }

  // Raak! 87-86, daarna de stat
  function gescoord() {
    if (fase !== 'schieten') return; // de klok was intussen al op
    fase = 'klaar';
    flitsTijd = performance.now();
    clearTimeout(meldingId);
    uitdagingMelding.value = '';
    uitdagingVoortgang.value = UITDAGING.doel; // 87: het scherm toont "BULLS 87 - 86 JAZZ"

    wachtId = setTimeout(() => {
      if (actief) voltooiUitdaging();
    }, NA_LAATSTE);
  }

  // Rondkijken: richtpunt rood op Malone (eerst) of op de ring (na het stelen)
  canvas.addEventListener('pointermove', () => {
    if (!actief || !muisVast.value) return;
    if (fase === 'stelen' && raaktMalone()) {
      richtpuntActief.value = true;
    }
    if (fase === 'schot' && raakRing(raycaster, camera, doelwit) !== null) {
      richtpuntActief.value = true;
    }
  });

  // Klikken: eerst stelen (dicht genoeg bij Malone), dan een tweepunter maken
  canvas.addEventListener('pointerup', () => {
    if (!actief || !muisVast.value) return;

    if (fase === 'stelen') {
      if (!raaktMalone()) return;
      const afstand = Math.hypot(
        camera.position.x - malone.position.x,
        camera.position.z - malone.position.z
      );
      if (afstand > STEEL_AFSTAND) {
        toonMelding(UITDAGING.fout);
        return;
      }
      steel();
      return;
    }

    if (fase === 'schot') {
      if (raakRing(raycaster, camera, doelwit) === null) return;

      // Jordans laatste shot was een tweepunter: binnen de lijn schieten
      if (achterDeLijn(camera.position.x, camera.position.z, DOEL_RING)) {
        toonMelding(UITDAGING.schotFout);
        return;
      }

      fase = 'schieten';
      richtpuntActief.value = false;
      bal.visible = true;
      stopSchot = schietBal({
        bal,
        camera,
        ringIndex: DOEL_RING,
        duur: SCHOT_DUUR,
        valDuur: VAL_DUUR,
        klaar: gescoord,
      });
    }
  });
}