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
  ziek,
  meterZichtbaar,
  meterPositie,
  meterZoneStart,
  meterZoneBreedte,
} from '../state/flu.js';
import {
  achterDeLijn,
  maakDriepuntLijnen,
  maakRingDoelen,
  raakRing,
  maakBal,
  schietBal,
} from './courtTargets.js';

// De opdracht van 1997 (#34): "The Flu Game".
// Ziek en uitgeput scoorde Jordan toch 38 punten in wedstrijd 5 van de finale tegen Utah.
// De bezoeker is ziek (wazig, zwaaiend beeld, trager lopen) en moet 38 punten scoren.
// Elk schot gaat in twee klikken: eerst mikken op de ring, dan op het juiste moment
// klikken als het streepje van de meter in het groen staat.

const JAAR = 1997;
const UITDAGING = years.find((item) => item.year === JAAR).uitdaging;

const SCHOT_DUUR = 900; // zo lang vliegt de bal naar de ring (ms)
const VAL_DUUR = 220; // zo lang valt de bal door het net (ms)
const NA_LAATSTE = 2200; // zo lang blijft "THE FLU GAME" op het scherm (ms)
const MELDING_DUUR = 1500; // zo lang blijft "MISSED!" onderaan staan (ms)
const PUNTEN_DUUR = 700; // zo lang staat "+2" of "+3" onderaan (ms)
const FLITS_DUUR = 300; // zo lang flitst de ring wit na een treffer (ms)

// De meter: hoe verder je bent, hoe smaller het groen en hoe sneller het streepje
const ZONE_BREED = 0.28; // breedte van het groene stuk bij het begin
const ZONE_SMAL = 0.12; // breedte van het groene stuk bij het einde
const METER_TRAAG = 3; // snelheid van het streepje bij het begin
const METER_SNEL = 6; // snelheid van het streepje bij het einde
const ONRUST = 0.35; // het streepje versnelt en vertraagt een beetje (je bent ziek)

// Ziek zijn
const ZIEK_WORDEN = 1.5; // zoveel seconden tot het beeld helemaal wazig is
const LOOPSNELHEID_ZIEK = 0.5; // je loopt half zo snel
const ZWAAI_KANTELEN = 0.05; // het beeld kantelt een beetje heen en weer
const ZWAAI_KNIKKEN = 0.025; // ...gaat een beetje op en neer
const ZWAAI_DRAAIEN = 0.035; // ...en draait een beetje links en rechts

const ROOD = 0xce1141;
const WIT = 0xffffff;

export function setupFluChallenge({ scene, camera, renderer }) {
  const canvas = renderer.domElement;
  const raycaster = new THREE.Raycaster();

  const groep = new THREE.Group();
  groep.name = 'uitdaging-1997';
  groep.visible = false;
  scene.add(groep);

  // Oplichtende driepuntlijnen (daarachter is het +3) en ringen om op te mikken
  const lijnMateriaal = new THREE.MeshBasicMaterial({ color: ROOD, transparent: true, opacity: 0.8 });
  groep.add(maakDriepuntLijnen(lijnMateriaal));
  const ringen = maakRingDoelen();
  groep.add(ringen.groep);

  const bal = maakBal();
  bal.name = 'schot-bal-1997';
  scene.add(bal);

  let actief = false; // loopt de opdracht van 1997?
  let fase = 'mikken'; // 'mikken' → 'meter' → 'schot' → weer 'mikken'
  let klaar = false; // 38 punten gehaald?
  let gekozenRing = null; // op welke ring werd gemikt
  let punten = 2; // 2 of 3, bepaald bij het mikken
  let meterHoek = 0; // waar het streepje is in zijn heen-en-weer-beweging
  let flitsTijden = ringen.gloedRingen.map(() => null);
  let vorigeTijd = null;
  let lusId = null;
  let stopSchot = null;
  let wachtId = null;
  let meldingId = null;

  // Hoe ver is de bezoeker? 0 = begin, 1 = 38 punten
  function moeilijkheid() {
    return Math.min(uitdagingVoortgang.value / UITDAGING.doel, 1);
  }

  // Elke frame: ziek worden, de meter laten bewegen, lijnen en ringen laten pulseren
  function lus(nu) {
    const delta = vorigeTijd === null ? 0 : Math.min((nu - vorigeTijd) / 1000, 0.1);
    vorigeTijd = nu;

    // Langzaam ziek worden
    if (ziek.value < 1) {
      ziek.value = Math.min(1, ziek.value + delta / ZIEK_WORDEN);
    }

    // Het streepje van de meter schuift heen en weer, sneller en onrustiger naarmate je verder bent
    if (fase === 'meter') {
      const snelheid = METER_TRAAG + (METER_SNEL - METER_TRAAG) * moeilijkheid();
      const onrust = 1 + Math.sin(nu / 130) * ONRUST * (0.5 + moeilijkheid());
      meterHoek += delta * snelheid * onrust;
      meterPositie.value = 0.5 + 0.5 * Math.sin(meterHoek);
    }

    const golf = 0.5 + 0.5 * Math.sin(nu / 250);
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
    fase = 'mikken';
    klaar = false;
    gekozenRing = null;
    flitsTijden = ringen.gloedRingen.map(() => null);
    vorigeTijd = null;
    ziek.value = 0; // wordt in de lus langzaam 1
    meterZichtbaar.value = false;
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
    fase = 'mikken';
    ziek.value = 0; // weer gezond
    meterZichtbaar.value = false;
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

  // Toont even een melding onderaan
  function toonMelding(tekst, duur) {
    uitdagingMelding.value = tekst;
    clearTimeout(meldingId);
    meldingId = setTimeout(() => {
      uitdagingMelding.value = '';
    }, duur);
  }

  // Eerste klik: de meter verschijnt, met een groen stuk op een willekeurige plaats
  function startMeter() {
    const breedte = ZONE_BREED + (ZONE_SMAL - ZONE_BREED) * moeilijkheid();
    meterZoneBreedte.value = breedte;
    meterZoneStart.value = 0.1 + Math.random() * (0.8 - breedte);
    meterHoek = Math.random() * Math.PI * 2; // het streepje begint op een willekeurige plaats
    meterZichtbaar.value = true;
    richtpuntActief.value = false;
    fase = 'meter';
  }

  // Tweede klik: stond het streepje in het groen? Dan raak, anders ketst de bal af
  function stopMeterEnSchiet() {
    const positie = meterPositie.value;
    const raak =
      positie >= meterZoneStart.value && positie <= meterZoneStart.value + meterZoneBreedte.value;
    meterZichtbaar.value = false;
    fase = 'schot';

    const ringIndex = gekozenRing;
    const waarde = punten;
    stopSchot = schietBal({
      bal,
      camera,
      ringIndex,
      duur: SCHOT_DUUR,
      valDuur: VAL_DUUR,
      mis: !raak,
      klaar: () => (raak ? gescoord(ringIndex, waarde) : gemist()),
    });
  }

  // Raak: punten erbij, ring flitst
  function gescoord(ringIndex, waarde) {
    fase = 'mikken';
    flitsTijden[ringIndex] = performance.now();
    uitdagingVoortgang.value += waarde;
    toonMelding(`+${waarde}`, PUNTEN_DUUR);

    // 38 gehaald: "THE FLU GAME" op het scherm, daarna de stat
    if (uitdagingVoortgang.value >= UITDAGING.doel) {
      klaar = true;
      clearTimeout(meldingId);
      uitdagingMelding.value = '';
      wachtId = setTimeout(() => {
        if (actief) voltooiUitdaging();
      }, NA_LAATSTE);
    }
  }

  // Mis: de bal ketste af, opnieuw proberen
  function gemist() {
    fase = 'mikken';
    toonMelding(UITDAGING.fout, MELDING_DUUR);
  }

  // Rondkijken: richtpunt rood als het op een ring staat (alleen tijdens het mikken)
  canvas.addEventListener('pointermove', () => {
    if (!actief || klaar || fase !== 'mikken' || !muisVast.value) return;
    if (raakRing(raycaster, camera, ringen.doelwitten) !== null) {
      richtpuntActief.value = true;
    }
  });

  // Klikken: eerst mikken (meter verschijnt), dan op het juiste moment schieten
  canvas.addEventListener('pointerup', () => {
    if (!actief || klaar || fase === 'schot' || !muisVast.value) return;

    if (fase === 'mikken') {
      const ringIndex = raakRing(raycaster, camera, ringen.doelwitten);
      if (ringIndex === null) return;
      gekozenRing = ringIndex;
      punten = achterDeLijn(camera.position.x, camera.position.z, ringIndex) ? 3 : 2;
      startMeter();
      return;
    }

    if (fase === 'meter') {
      stopMeterEnSchiet();
    }
  });

  // Wordt elke frame aangeroepen na de first-person besturing: het beeld zwaait als je ziek bent
  function update(tijd) {
    const sterkte = ziek.value;
    if (sterkte <= 0) return;
    const t = tijd / 1000;
    camera.rotation.z += Math.sin(t * 0.7) * ZWAAI_KANTELEN * sterkte;
    camera.rotation.x += Math.sin(t * 1.1) * ZWAAI_KNIKKEN * sterkte;
    camera.rotation.y += Math.sin(t * 0.5 + 1) * ZWAAI_DRAAIEN * sterkte;
  }

  // Hoe snel de bezoeker loopt: trager als hij ziek is
  function loopFactor() {
    return 1 - (1 - LOOPSNELHEID_ZIEK) * ziek.value;
  }

  return { update, loopFactor };
}