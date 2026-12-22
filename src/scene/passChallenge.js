import * as THREE from 'three';
import { watch } from 'vue';
import { years } from '../data/years.js';
import {
  selectedYear,
  uitdagingBezig,
  uitdagingMelding,
  voltooiUitdaging,
} from '../state/selection.js';
import { muisVast, richtpuntActief } from '../state/movement.js';
import { maakBal } from './courtTargets.js';
import { maakSpeler } from './player.js';

// De opdracht van 1991 (#34): "Who's open?"
// In wedstrijd 5 van de finale vroeg coach Phil Jackson aan Jordan wie er vrij stond: John Paxson.
// Drie ploegmaats staan bij de basket; alleen een pass naar Paxson lukt.
// Jordan leerde dat jaar zijn ploegmaats vertrouwen: 11.4 assists per wedstrijd in de finales.

const JAAR = 1991;
const TEKSTEN = years.find((item) => item.year === JAAR).uitdaging;

// De drie ploegmaats bij de basket op z = 13.65 (opgemeten in het 3D-model).
// Links en rechts gezien vanaf de top van de driepuntlijn, kijkend naar de basket.
// Alleen het rugnummer, geen naam of gezicht.
const PLOEGMAATS = [
  { x: 6.3, z: 9.5, nummer: '5', vrij: true }, // Paxson: links, achter de driepuntlijn
  { x: 0.15, z: 12.8, nummer: '54', vrij: false }, // Grant: onder de ring
  { x: -3.3, z: 9.5, nummer: '33', vrij: false }, // Pippen: rechts, binnen de driepuntlijn
];

const VLOER_Y = 0.15; // hoogte van de vloer
const HANDEN = new THREE.Vector3(0, 2.2, 0.5); // waar de bal zit als de armen omhoog zijn (t.o.v. de speler)
const ARMEN_OMHOOG = -2.4; // draaihoek van de armen als een speler de bal vraagt
const ARM_SNELHEID = 10; // hoe snel de armen omhoog en omlaag gaan
const SPRONG_DUUR = 450; // sprongetje bij het vangen (ms)
const SPRONG_HOOGTE = 0.3;
const NEE_DUUR = 700; // zo lang schudt een gedekte speler "nee" (ms)
const MELDING_DUUR = 1800; // zo lang blijft "HE'S INSIDE THE ARC!" in beeld (ms)
const PASS_DUUR = 700; // zo lang vliegt de bal (ms)
const BOOG = 1.2; // zo hoog gaat de bal extra omhoog in het midden van de pass
const NA_DE_PASS = 900; // even laten zien, daarna verschijnt de stat (ms)

const ROOD = 0xce1141;
const WIT = 0xffffff;
const GRIJS = 0x777777;
const MIDDEN = new THREE.Vector2(0, 0); // het richtpunt staat in het midden van het scherm

export function setupPassChallenge({ scene, camera, renderer }) {
  const canvas = renderer.domElement;
  const raycaster = new THREE.Raycaster();

  // De drie spelers (uit player.js), standaard verborgen
  const groep = new THREE.Group();
  groep.name = 'uitdaging-1991';
  groep.visible = false;
  const spelers = PLOEGMAATS.map((ploegmaat, index) => {
    const speler = maakSpeler({ nummer: ploegmaat.nummer, shirtKleur: ROOD });
    speler.position.set(ploegmaat.x, VLOER_Y, ploegmaat.z);
    // Elk deel weet bij welke speler het hoort (handig voor de Raycaster)
    speler.traverse((deel) => {
      deel.userData.spelerIndex = index;
    });
    return speler;
  });
  groep.add(...spelers);
  scene.add(groep);

  // De bal (uit courtTargets.js)
  const bal = maakBal();
  bal.name = 'pass-bal';
  scene.add(bal);

  let actief = false; // loopt de opdracht van 1991?
  let passBezig = false; // vliegt de bal of is hij net gevangen?
  let gerichtIndex = null; // op welke speler mikt de bezoeker nu?
  let vangerIndex = null; // wie krijgt de bal?
  let vangTijd = null; // wanneer werd de bal gevangen?
  let neeTijden = spelers.map(() => null); // wanneer begon elke speler "nee" te schudden?
  let vorigeTijd = null;
  let lusId = null;
  let passId = null;
  let wachtId = null;
  let meldingId = null;

  // Waar zitten de handen van deze speler nu (in de wereld)?
  function handenPositie(index) {
    const speler = spelers[index];
    speler.updateMatrixWorld();
    const punt = HANDEN.clone();
    punt.y += speler.userData.lichaam.position.y; // ook tijdens het sprongetje
    return speler.localToWorld(punt);
  }

  // Elke frame: spelers kijken naar je, armen bewegen, ringen pulseren
  function lus(nu) {
    const delta = vorigeTijd === null ? 0 : Math.min((nu - vorigeTijd) / 1000, 0.1);
    vorigeTijd = nu;
    const golf = 0.5 + 0.5 * Math.sin(nu / 250); // gaat tussen 0 en 1 op en neer

    spelers.forEach((speler, i) => {
      const deel = speler.userData;

      // Naar de bezoeker draaien (alleen links/rechts)
      speler.rotation.y = Math.atan2(
        camera.position.x - speler.position.x,
        camera.position.z - speler.position.z
      );

      // "Nee" schudden: het lichaam draait snel heen en weer en wordt rustiger
      let neeDraai = 0;
      if (neeTijden[i] !== null) {
        const voortgang = (nu - neeTijden[i]) / NEE_DUUR;
        if (voortgang < 1) {
          neeDraai = Math.sin(voortgang * Math.PI * 4) * 0.35 * (1 - voortgang);
        } else {
          neeTijden[i] = null;
          deel.ring.material.color.set(ROOD); // ring weer rood
        }
      }
      deel.lichaam.rotation.y = neeDraai;

      // Armen omhoog als je op hem mikt of als hij de bal krijgt (niet tijdens "nee")
      const vraagtBal = (i === gerichtIndex || i === vangerIndex) && neeTijden[i] === null;
      const doelHoek = vraagtBal ? ARMEN_OMHOOG : 0;
      deel.armHoek += (doelHoek - deel.armHoek) * (1 - Math.exp(-ARM_SNELHEID * delta));
      for (const schouder of deel.armen) {
        schouder.rotation.x = deel.armHoek;
      }

      // Ring pulseert zolang niemand de bal gevangen heeft
      if (vangTijd === null) {
        deel.ring.material.opacity = 0.4 + 0.5 * golf;
      }

      // Een klein beetje op en neer (ademen), plus een sprongetje bij het vangen
      let hoogte = Math.sin(nu / 400 + i * 2) * 0.015;
      if (i === vangerIndex && vangTijd !== null) {
        const voortgang = Math.min((nu - vangTijd) / SPRONG_DUUR, 1);
        hoogte += Math.sin(voortgang * Math.PI) * SPRONG_HOOGTE;
      }
      deel.lichaam.position.y = hoogte;
    });

    // Na het vangen blijft de bal in zijn handen
    if (vangTijd !== null) {
      bal.position.copy(handenPositie(vangerIndex));
    }

    lusId = requestAnimationFrame(lus);
  }

  // Alles klaarzetten en tonen
  function toon() {
    for (const speler of spelers) {
      speler.userData.ring.material.color.set(ROOD);
      speler.userData.armHoek = 0;
      speler.userData.lichaam.rotation.y = 0;
    }
    groep.visible = true;
    bal.visible = false;
    passBezig = false;
    gerichtIndex = null;
    vangerIndex = null;
    vangTijd = null;
    neeTijden = spelers.map(() => null);
    vorigeTijd = null;
    uitdagingMelding.value = '';
    lusId = requestAnimationFrame(lus);
  }

  // Alles stoppen en verbergen (opdracht gelukt, of de bezoeker koos een ander jaar)
  function verberg() {
    cancelAnimationFrame(lusId);
    cancelAnimationFrame(passId);
    clearTimeout(wachtId);
    clearTimeout(meldingId);
    groep.visible = false;
    bal.visible = false;
    passBezig = false;
    gerichtIndex = null;
    vangerIndex = null;
    vangTijd = null;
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

  // Welke speler staat in het richtpunt? Geeft het nummer terug, of null
  function raakSpeler() {
    raycaster.setFromCamera(MIDDEN, camera);
    const treffers = raycaster.intersectObjects(spelers, true);
    return treffers.length > 0 ? treffers[0].object.userData.spelerIndex : null;
  }

  // Een gedekte speler: hij schudt "nee", zijn ring wordt grijs en er komt even een melding
  function nee(index) {
    neeTijden[index] = performance.now();
    spelers[index].userData.ring.material.color.set(GRIJS);

    uitdagingMelding.value = TEKSTEN.fout;
    clearTimeout(meldingId);
    meldingId = setTimeout(() => {
      uitdagingMelding.value = '';
    }, MELDING_DUUR);
  }

  // De pass: de bal vliegt in een boog van de bezoeker naar de handen van Paxson
  function pass(index) {
    passBezig = true;
    vangerIndex = index;
    gerichtIndex = null;
    richtpuntActief.value = false;
    clearTimeout(meldingId);
    uitdagingMelding.value = '';

    const kijkrichting = camera.getWorldDirection(new THREE.Vector3());
    const start = camera.position.clone().addScaledVector(kijkrichting, 0.6);
    start.y -= 0.5; // de bal vertrekt ter hoogte van je handen

    bal.position.copy(start);
    bal.visible = true;
    const begin = performance.now();

    function stap(nu) {
      const voortgang = Math.min((nu - begin) / PASS_DUUR, 1);
      const doel = handenPositie(index); // de handen gaan nog omhoog tijdens de pass
      bal.position.lerpVectors(start, doel, voortgang); // rechte lijn van start naar doel...
      bal.position.y += Math.sin(voortgang * Math.PI) * BOOG; // ...met een boog erbovenop
      bal.rotation.x += 0.2; // de bal draait in de lucht

      if (voortgang < 1) {
        passId = requestAnimationFrame(stap);
      } else {
        gevangen(index);
      }
    }

    passId = requestAnimationFrame(stap);
  }

  // Paxson vangt de bal: sprongetje en zijn ring wordt wit
  function gevangen(index) {
    vangTijd = performance.now();
    const ring = spelers[index].userData.ring;
    ring.material.color.set(WIT);
    ring.material.opacity = 1;

    // Even laten zien, daarna verschijnt de stat (dat verbergt ook de spelers)
    wachtId = setTimeout(() => {
      if (actief) voltooiUitdaging();
    }, NA_DE_PASS);
  }

  // Rondkijken: de speler in het richtpunt vraagt de bal en het richtpunt wordt rood
  canvas.addEventListener('pointermove', () => {
    if (!actief || passBezig || !muisVast.value) {
      gerichtIndex = null;
      return;
    }
    gerichtIndex = raakSpeler();
    if (gerichtIndex !== null) {
      richtpuntActief.value = true;
    }
  });

  // Klik: pass naar Paxson, of "nee" van een gedekte ploegmaat
  canvas.addEventListener('pointerup', () => {
    if (!actief || passBezig || !muisVast.value) return;
    const index = raakSpeler();
    if (index === null) return;

    if (PLOEGMAATS[index].vrij) {
      pass(index);
    } else {
      nee(index);
    }
  });
}