import * as THREE from 'three';
import { watch } from 'vue';
import { years } from '../data/years.js';
import {
  selectedYear,
  uitdagingBezig,
  uitdagingVoortgang,
  voltooiUitdaging,
} from '../state/selection.js';
import { muisVast, richtpuntActief } from '../state/movement.js';

// De opdracht van 1996 (#34): "Back on the Court".
// Na zijn terugkeer wonnen Jordan en de Bulls 72 van de 82 wedstrijden: 72-10.
// De arena wordt donker, een spotlight valt op de 23, en de bezoeker telt de zeges
// door de muisknop ingedrukt te houden terwijl hij op de 23 mikt. Volhouden dus.

const JAAR = 1996;
const UITDAGING = years.find((item) => item.year === JAAR).uitdaging;

const LICHT_GEDIMD = 0.15; // de arena brandt op 15%
const ZEGES_PER_SECONDE = 12; // 72 zeges in ongeveer 6 seconden vasthouden
const NA_LAATSTE = 2200; // zo lang blijft "72-10" op het scherm (ms)

const NUMMER_Y = 0.19; // hoogte van de 23 in de middencirkel
const SPOT_HOOGTE = 14; // de spotlight hangt hoog boven het midden
const SPOT_STRAAL = 2.6; // zo breed is de lichtcirkel op de vloer (net groter dan de 23)
const SPOT_STERKTE = 600; // sterkte van de spotlight
const FELLER_BIJ_VASTHOUDEN = 1.4; // de spot wordt feller zolang je vasthoudt
const SPOT_SNELHEID = 4; // hoe snel de spot feller of zachter wordt

const MIDDEN = new THREE.Vector2(0, 0); // het richtpunt staat in het midden van het scherm

// middenNummer: de schijf met de 23 (centerNumber.js), licht: uit createLightControl()
export function setupHoldChallenge({ scene, camera, renderer, middenNummer, licht }) {
  const canvas = renderer.domElement;
  const raycaster = new THREE.Raycaster();

  // De spotlight staat altijd in de scène (sterkte 0 als hij uit is).
  // Zo hoeft Three.js de materialen niet opnieuw op te bouwen bij elke start.
  const spot = new THREE.SpotLight(0xffffff, 0, 0, Math.atan(SPOT_STRAAL / SPOT_HOOGTE), 0.4, 2);
  spot.position.set(0, SPOT_HOOGTE, 0);
  spot.target.position.set(0, NUMMER_Y, 0);
  scene.add(spot, spot.target);

  // Een zachte lichtbundel van de spot naar de vloer (alleen zichtbaar tijdens de opdracht)
  const bundelHoogte = SPOT_HOOGTE - NUMMER_Y;
  const bundel = new THREE.Mesh(
    new THREE.ConeGeometry(SPOT_STRAAL, bundelHoogte, 48, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.06,
      blending: THREE.AdditiveBlending, // licht telt op, zoals echt licht
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  bundel.position.y = NUMMER_Y + bundelHoogte / 2; // punt boven, brede kant op de vloer
  bundel.visible = false;
  bundel.name = 'spotlight-bundel-1996';
  scene.add(bundel);

  let actief = false; // loopt de opdracht van 1996?
  let vasthouden = false; // houdt de bezoeker de muisknop ingedrukt?
  let klaar = false; // 72 gehaald?
  let teller = 0; // aantal zeges (met komma, zodat het vloeiend optelt)
  let wasGericht = false; // stond het richtpunt vorige frame op de 23?
  let vorigeTijd = null;
  let lusId = null;
  let wachtId = null;

  // Staat het richtpunt op de 23?
  function raaktNummer() {
    raycaster.setFromCamera(MIDDEN, camera);
    return raycaster.intersectObject(middenNummer).length > 0;
  }

  // Elke frame: kijken of de bezoeker mikt en vasthoudt, de teller laten oplopen, de spot bijwerken
  function lus(nu) {
    const delta = vorigeTijd === null ? 0 : Math.min((nu - vorigeTijd) / 1000, 0.1);
    vorigeTijd = nu;

    const gericht = muisVast.value && !klaar && raaktNummer();

    // Richtpunt rood zolang je op de 23 mikt
    if (gericht !== wasGericht) {
      richtpuntActief.value = gericht;
      wasGericht = gericht;
    }

    // Tellen zolang je vasthoudt en op de 23 mikt
    const telt = vasthouden && gericht;
    if (telt) {
      teller = Math.min(teller + ZEGES_PER_SECONDE * delta, UITDAGING.doel);
      const zeges = Math.floor(teller);
      if (zeges !== uitdagingVoortgang.value) {
        uitdagingVoortgang.value = zeges;
      }
      if (zeges >= UITDAGING.doel) {
        klaarMet();
      }
    }

    // De spot gaat vloeiend aan, en wordt feller zolang je telt
    const doelSterkte = SPOT_STERKTE * (telt ? FELLER_BIJ_VASTHOUDEN : 1);
    spot.intensity += (doelSterkte - spot.intensity) * (1 - Math.exp(-SPOT_SNELHEID * delta));
    bundel.material.opacity = 0.04 + 0.04 * (spot.intensity / SPOT_STERKTE);

    lusId = requestAnimationFrame(lus);
  }

  // Alles klaarzetten: licht dimmen, spot aan
  function toon() {
    vasthouden = false;
    klaar = false;
    teller = 0;
    wasGericht = false;
    vorigeTijd = null;
    uitdagingVoortgang.value = 0;
    spot.intensity = 0;
    bundel.visible = true;
    licht.zetLicht(LICHT_GEDIMD);
    lusId = requestAnimationFrame(lus);
  }

  // Alles stoppen: spot uit, licht weer aan
  function verberg() {
    cancelAnimationFrame(lusId);
    clearTimeout(wachtId);
    vasthouden = false;
    spot.intensity = 0;
    bundel.visible = false;
    licht.zetLicht(1);
    if (wasGericht) {
      richtpuntActief.value = false;
      wasGericht = false;
    }
  }

  // 72 gehaald: "72-10" op het scherm, daarna de stat (en het licht gaat weer aan)
  function klaarMet() {
    klaar = true;
    vasthouden = false;
    wachtId = setTimeout(() => {
      if (actief) voltooiUitdaging();
    }, NA_LAATSTE);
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

  // Muisknop ingedrukt: beginnen met vasthouden
  canvas.addEventListener('pointerdown', (event) => {
    if (!actief || klaar || !muisVast.value || event.button !== 0) return;
    vasthouden = true;
  });

  // Muisknop los: stoppen met tellen
  function loslaten() {
    vasthouden = false;
  }
  canvas.addEventListener('pointerup', loslaten);
  canvas.addEventListener('pointercancel', loslaten);

  // Muis niet meer vast (Esc): ook stoppen met tellen
  watch(muisVast, (vast) => {
    if (!vast) loslaten();
  });
}