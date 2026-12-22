import * as THREE from 'three';
import { watch } from 'vue';
import { years } from '../data/years.js';
import { RINGEN, DRIEPUNTBOOG } from '../data/court.js';
import {
  selectedYear,
  uitdagingBezig,
  uitdagingMelding,
  uitdagingVoortgang,
  voltooiUitdaging,
} from '../state/selection.js';
import { muisVast, richtpuntActief } from '../state/movement.js';
import { loadBasketballModel } from './introBasketball.js';

// De opdracht van 1992 (#34): "Six Threes".
// In wedstrijd 1 van de finale tegen Portland maakte Jordan zes driepunters in één helft,
// en haalde hij daarna verbaasd zijn schouders op ("The Shrug").
// De bezoeker moet zelf zes keer scoren van achter de driepuntlijn.

const JAAR = 1992;
const UITDAGING = years.find((item) => item.year === JAAR).uitdaging;

const SCHOT_DUUR = 1000; // zo lang vliegt de bal naar de ring (ms)
const VAL_DUUR = 250; // zo lang valt de bal door het net (ms)
const BOOG_BASIS = 1.6; // extra hoogte van de boog...
const BOOG_PER_METER = 0.08; // ...en nog wat meer per meter afstand
const BOVEN_DE_RING = 0.35; // de bal komt van net boven de ring naar beneden
const DOOR_HET_NET = 0.7; // zo ver valt de bal onder de ring
const NA_LAATSTE = 2200; // zo lang blijft "THE SHRUG" op het scherm (ms)
const MELDING_DUUR = 1800; // zo lang blijft een melding onderaan staan (ms)
const FLITS_DUUR = 400; // zo lang flitst de ring wit na een treffer (ms)
const BAL_GROOTTE = 0.24; // doorsnede van de bal in meter
const LIJN_Y = 0.18; // de oplichtende driepuntlijn ligt net boven de vloer
const LIJN_MARGE = 0.15; // je moet echt achter de lijn staan, niet erop

const ROOD = 0xce1141;
const WIT = 0xffffff;
const MIDDEN = new THREE.Vector2(0, 0); // het richtpunt staat in het midden van het scherm

// Staat (x, z) achter de driepuntlijn van deze ring?
function achterDeLijn(x, z, ringIndex) {
  const kant = Math.sign(RINGEN[ringIndex].z); // +1 of -1: welke helft van het veld
  const diepte = z * kant; // hoe dicht bij de basket (groter = dichterbij)
  const opzij = Math.abs(x);
  const hoekX = DRIEPUNTBOOG[DRIEPUNTBOOG.length - 1][0];

  // In de hoek: naast de rechte stukken van de lijn
  if (opzij >= hoekX + LIJN_MARGE) return true;

  // Elders: verder van de basket dan de boog op die plaats
  for (let i = 0; i < DRIEPUNTBOOG.length - 1; i++) {
    const [x1, z1] = DRIEPUNTBOOG[i];
    const [x2, z2] = DRIEPUNTBOOG[i + 1];
    if (opzij <= x2 && x2 > x1) {
      const lijnZ = z1 + ((opzij - x1) / (x2 - x1)) * (z2 - z1);
      return diepte < lijnZ - LIJN_MARGE;
    }
  }
  return false; // op de lijn zelf
}

// Maakt een oplichtende driepuntlijn op de vloer voor één ring
function maakDriepuntLijn(ringIndex, materiaal) {
  const kant = Math.sign(RINGEN[ringIndex].z);

  // Van de ene hoek over de top naar de andere hoek
  const helft = DRIEPUNTBOOG.map(([x, z]) => new THREE.Vector3(x, LIJN_Y, z * kant));
  const andereHelft = DRIEPUNTBOOG.slice(1).map(([x, z]) => new THREE.Vector3(-x, LIJN_Y, z * kant));
  const punten = [...andereHelft.reverse(), ...helft];

  const lijn = new THREE.CatmullRomCurve3(punten);
  return new THREE.Mesh(new THREE.TubeGeometry(lijn, 160, 0.06, 6, false), materiaal);
}

export function setupShotChallenge({ scene, camera, renderer }) {
  const canvas = renderer.domElement;
  const raycaster = new THREE.Raycaster();

  const groep = new THREE.Group();
  groep.name = 'uitdaging-1992';
  groep.visible = false;
  scene.add(groep);

  // Oplichtende driepuntlijnen (één materiaal, zodat ze samen pulseren)
  const lijnMateriaal = new THREE.MeshBasicMaterial({ color: ROOD, transparent: true, opacity: 0.8 });
  RINGEN.forEach((_, index) => groep.add(maakDriepuntLijn(index, lijnMateriaal)));

  // Per ring: een gloeiende rand en een onzichtbaar doelwit om op te mikken
  const gloedRingen = [];
  const doelwitten = [];
  RINGEN.forEach((ring, index) => {
    const gloed = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.035, 8, 32),
      new THREE.MeshBasicMaterial({ color: ROOD, transparent: true, opacity: 0.9 })
    );
    gloed.rotation.x = Math.PI / 2; // plat, zoals de ring
    gloed.position.set(ring.x, ring.y + 0.02, ring.z);

    // Een onzichtbare doos rond de ring: makkelijker mikken dan op de dunne ring zelf
    const doelwit = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.9, 0.9),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    doelwit.position.set(ring.x, ring.y + 0.05, ring.z - Math.sign(ring.z) * 0.05);
    doelwit.userData.ringIndex = index;

    groep.add(gloed, doelwit);
    gloedRingen.push(gloed);
    doelwitten.push(doelwit);
  });

  // De bal: het basketbalmodel van het startscherm (#46), veel kleiner gemaakt
  const bal = new THREE.Group();
  bal.name = 'schot-bal';
  bal.visible = false;
  scene.add(bal);

  loadBasketballModel()
    .then((model) => {
      const verkleind = new THREE.Group();
      verkleind.scale.setScalar(BAL_GROOTTE / 2); // het model is 2 eenheden groot
      verkleind.add(model);
      bal.add(verkleind);
    })
    .catch(() => {
      // Lukt het laden niet, dan een simpele oranje bol
      const bol = new THREE.Mesh(
        new THREE.SphereGeometry(BAL_GROOTTE / 2, 24, 16),
        new THREE.MeshStandardMaterial({ color: 0xe2701f })
      );
      bal.add(bol);
    });

  let actief = false; // loopt de opdracht van 1992?
  let schotBezig = false; // vliegt de bal?
  let klaar = false; // alle zes gemaakt?
  let flitsTijden = RINGEN.map(() => null); // wanneer flitste elke ring wit?
  let lusId = null;
  let schotId = null;
  let wachtId = null;
  let meldingId = null;

  // Elke frame: lijnen en ringen pulseren, een ring flitst wit na een treffer
  function lus(nu) {
    const golf = 0.5 + 0.5 * Math.sin(nu / 250); // gaat tussen 0 en 1 op en neer
    lijnMateriaal.opacity = 0.45 + 0.45 * golf;

    gloedRingen.forEach((gloed, i) => {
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
    flitsTijden = RINGEN.map(() => null);
    uitdagingVoortgang.value = 0;
    uitdagingMelding.value = '';
    lusId = requestAnimationFrame(lus);
  }

  // Alles stoppen en verbergen (opdracht gelukt, of de bezoeker koos een ander jaar)
  function verberg() {
    cancelAnimationFrame(lusId);
    cancelAnimationFrame(schotId);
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

  // Op welke ring mikt de bezoeker? Geeft het nummer terug, of null
  function raakRing() {
    raycaster.setFromCamera(MIDDEN, camera);
    const treffers = raycaster.intersectObjects(doelwitten, false);
    return treffers.length > 0 ? treffers[0].object.userData.ringIndex : null;
  }

  // Toont even een melding onderaan (bijvoorbeeld: sta achter de lijn)
  function toonMelding(tekst) {
    uitdagingMelding.value = tekst;
    clearTimeout(meldingId);
    meldingId = setTimeout(() => {
      uitdagingMelding.value = '';
    }, MELDING_DUUR);
  }

  // Het schot: een hoge boog tot net boven de ring, en dan door het net
  function schiet(ringIndex) {
    schotBezig = true;
    richtpuntActief.value = false;

    const ring = new THREE.Vector3(RINGEN[ringIndex].x, RINGEN[ringIndex].y, RINGEN[ringIndex].z);
    const boven = ring.clone();
    boven.y += BOVEN_DE_RING;
    const onder = ring.clone();
    onder.y -= DOOR_HET_NET;

    const kijkrichting = camera.getWorldDirection(new THREE.Vector3());
    const start = camera.position.clone().addScaledVector(kijkrichting, 0.6);
    start.y -= 0.3; // de bal vertrekt net onder je ogen

    const boog = BOOG_BASIS + start.distanceTo(boven) * BOOG_PER_METER;
    bal.position.copy(start);
    bal.visible = true;
    const begin = performance.now();

    function stap(nu) {
      const tijd = nu - begin;

      if (tijd < SCHOT_DUUR) {
        // In de lucht: rechte lijn naar boven de ring, met een boog erbovenop
        const voortgang = tijd / SCHOT_DUUR;
        bal.position.lerpVectors(start, boven, voortgang);
        bal.position.y += Math.sin(voortgang * Math.PI) * boog;
        bal.rotation.x -= 0.15; // backspin
      } else if (tijd < SCHOT_DUUR + VAL_DUUR) {
        // Door het net naar beneden
        const voortgang = (tijd - SCHOT_DUUR) / VAL_DUUR;
        bal.position.lerpVectors(boven, onder, voortgang);
      } else {
        raak(ringIndex);
        return;
      }

      schotId = requestAnimationFrame(stap);
    }

    schotId = requestAnimationFrame(stap);
  }

  // Raak! Ring flitst, een bolletje op het scherm kleurt rood
  function raak(ringIndex) {
    bal.visible = false;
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
    if (raakRing() !== null) {
      richtpuntActief.value = true;
    }
  });

  // Klik: schieten op de ring in het richtpunt, maar alleen van achter de driepuntlijn
  canvas.addEventListener('pointerup', () => {
    if (!actief || schotBezig || klaar || !muisVast.value) return;
    const ringIndex = raakRing();
    if (ringIndex === null) return;

    if (achterDeLijn(camera.position.x, camera.position.z, ringIndex)) {
      schiet(ringIndex);
    } else {
      toonMelding(UITDAGING.fout);
    }
  });
}