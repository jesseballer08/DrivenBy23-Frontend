import * as THREE from 'three';
import { watch } from 'vue';
import { years } from '../data/years.js';
import { selectedYear } from '../state/selection.js';

// Het middenstuk van elk scherm in de arena (opgemeten in het 3D-model)
const SCHERM_BREEDTE = 9.6;
const SCHERM_HOOGTE = 3.7;
const SCHERM_MIDDEN_Y = 10.1; // hoogte van het midden van het scherm
const SCHERM_AFSTAND_Z = 22.3; // afstand van het midden van het veld tot het scherm
const SCHERM_KANTELING = THREE.MathUtils.degToRad(24); // de schermen hellen voorover naar het veld
const VOOR_HET_SCHERM = 0.05; // tekst net vóór het zwarte vlak, zodat ze niet door elkaar flikkeren

// Canvas in dezelfde verhouding als het scherm
const CANVAS_BREEDTE = 1040;
const CANVAS_HOOGTE = Math.round(CANVAS_BREEDTE * (SCHERM_HOOGTE / SCHERM_BREEDTE));
const MARGE = 60; // ruimte links en rechts van de tekst

// Teksten als er nog geen banner gekozen is
const START_LINKS = 'DRIVEN BY 23';
const START_RECHTS = 'CHOOSE A BANNER';

// Kleuren
const ROOD = '#ce1141';
const WIT = '#ffffff';
const GRIJS = '#cccccc';
const ZWART = '#000000';

// Maakt de tekst kleiner tot ze binnen maxBreedte past
// (de tekst moet al in hoofdletters staan, want hoofdletters zijn breder)
function zetPassendeLetter(ctx, tekst, grootte, minimum, maxBreedte) {
  ctx.font = `bold ${grootte}px Arial, sans-serif`;
  while (ctx.measureText(tekst).width > maxBreedte && grootte > minimum) {
    grootte -= 2;
    ctx.font = `bold ${grootte}px Arial, sans-serif`;
  }
}

// Toont getallen op z'n Engels: 11.4 blijft 11.4
function formatGetal(getal) {
  return getal.toLocaleString('en-US');
}

// Maakt een leeg scherm: een canvas, een texture en een vlak in de arena
// kant = -1 voor het scherm links (kant 1991), 1 voor het scherm rechts (kant 1998)
function createScherm(kant) {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_BREEDTE;
  canvas.height = CANVAS_HOOGTE;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  // MeshBasicMaterial: het scherm geeft zelf licht, net als een echt scherm
  const materiaal = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const vlak = new THREE.Mesh(new THREE.PlaneGeometry(SCHERM_BREEDTE, SCHERM_HOOGTE), materiaal);

  // "Omhoog" langs het schuine scherm, en de richting waarin het scherm kijkt (naar het veld)
  const omhoog = new THREE.Vector3(0, Math.cos(SCHERM_KANTELING), -kant * Math.sin(SCHERM_KANTELING));
  const kijkrichting = new THREE.Vector3(0, -Math.sin(SCHERM_KANTELING), -kant * Math.cos(SCHERM_KANTELING));

  const positie = new THREE.Vector3(0, SCHERM_MIDDEN_Y, kant * SCHERM_AFSTAND_Z);
  positie.addScaledVector(kijkrichting, VOOR_HET_SCHERM);

  vlak.position.copy(positie);
  vlak.up.copy(omhoog);
  vlak.lookAt(positie.clone().add(kijkrichting));
  vlak.name = kant < 0 ? 'scherm-links' : 'scherm-rechts';

  return { vlak, canvas, texture };
}

// Maakt het canvas zwart en zet de tekst klaar om gecentreerd te tekenen
function maakLeeg(ctx, canvas) {
  ctx.fillStyle = ZWART;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
}

// Tekent het linkerscherm: jaartal en Engelse titel
function tekenLinks(scherm, jaar) {
  const ctx = scherm.canvas.getContext('2d');
  const { width, height } = scherm.canvas;
  const midden = width / 2;
  const maxBreedte = width - MARGE * 2;

  maakLeeg(ctx, scherm.canvas);

  if (!jaar) {
    ctx.fillStyle = ROOD;
    zetPassendeLetter(ctx, START_LINKS, 140, 40, maxBreedte);
    ctx.fillText(START_LINKS, midden, height / 2);
  } else {
    ctx.fillStyle = ROOD;
    ctx.font = 'bold 170px Arial, sans-serif';
    ctx.fillText(String(jaar.year), midden, height * 0.37);

    const titel = jaar.bannerTitle.toUpperCase();
    ctx.fillStyle = WIT;
    zetPassendeLetter(ctx, titel, 84, 32, maxBreedte);
    ctx.fillText(titel, midden, height * 0.78);
  }

  scherm.texture.needsUpdate = true; // Three.js laten weten dat het canvas veranderd is
}

// Tekent het rechterscherm: de stat met Engelse uitleg
function tekenRechts(scherm, jaar) {
  const ctx = scherm.canvas.getContext('2d');
  const { width, height } = scherm.canvas;
  const midden = width / 2;
  const maxBreedte = width - MARGE * 2;

  maakLeeg(ctx, scherm.canvas);

  if (!jaar) {
    ctx.fillStyle = WIT;
    zetPassendeLetter(ctx, START_RECHTS, 110, 40, maxBreedte);
    ctx.fillText(START_RECHTS, midden, height / 2);
  } else {
    ctx.fillStyle = WIT;
    ctx.font = 'bold 180px Arial, sans-serif';
    ctx.fillText(formatGetal(jaar.stat.value), midden, height * 0.38);

    const uitleg = jaar.stat.labelEn.toUpperCase();
    ctx.fillStyle = GRIJS;
    zetPassendeLetter(ctx, uitleg, 72, 30, maxBreedte);
    ctx.fillText(uitleg, midden, height * 0.8);
  }

  scherm.texture.needsUpdate = true;
}

// Maakt de twee schermen en laat ze meeveranderen met het gekozen jaar
export function createScreens() {
  const groep = new THREE.Group();
  groep.name = 'schermen';

  const links = createScherm(-1);
  const rechts = createScherm(1);
  groep.add(links.vlak, rechts.vlak);

  function tekenAlles() {
    const jaar = years.find((item) => item.year === selectedYear.value) ?? null;
    tekenLinks(links, jaar);
    tekenRechts(rechts, jaar);
  }

  tekenAlles(); // meteen iets tonen bij het opstarten
  watch(selectedYear, tekenAlles); // opnieuw tekenen bij elke klik op een banner

  return groep;
}