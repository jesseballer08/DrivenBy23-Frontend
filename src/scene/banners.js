import * as THREE from 'three';
import { years } from '../data/years.js';

// Afmetingen van één banner (in meter, zoals het veld)
const BANNER_BREEDTE = 3.2;
const BANNER_HOOGTE = 4.8;
const AFSTAND_TUSSEN = 4.0; // afstand van het midden van de ene banner tot de volgende
const MIDDEN_OPENING = 6.5; // eerste banner naast de opening (1993 links, 1996 rechts)

// Het "plafond": een gebogen rand boven de overkant van het veld (gemeten in het 3D-model)
// Elk punt is [z, x]: op plaats z zit de rand op afstand x van het midden van het veld
const PLAFOND_BOOG = [
  [0, 14.3],
  [4.5, 14],
  [8.9, 13],
  [12.9, 11.5],
  [16.4, 9.1],
];
const PLAFOND_ONDERKANT = 15.65; // hoogte van de onderkant van de rand
const KABEL_LENGTE = 0.6; // afstand tussen de rand en de bovenkant van een banner
const VOOR_DE_RAND = 0.2; // banners hangen een klein stukje vóór de rand

// Hoogte van het midden van een banner
const BANNER_Y = PLAFOND_ONDERKANT - KABEL_LENGTE - BANNER_HOOGTE / 2;

// Kleuren
const ROOD = '#ce1141';
const ZWART = '#000000';
const WIT = '#ffffff';
const STAAL = 0x2b2b2b;

// Tekent de tekst van één banner op een canvas en maakt er een texture van
function createBannerTexture(jaar) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  // Rode achtergrond
  ctx.fillStyle = ROOD;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Zwarte rand met een witte lijn erbinnen
  ctx.lineWidth = 24;
  ctx.strokeStyle = ZWART;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
  ctx.lineWidth = 6;
  ctx.strokeStyle = WIT;
  ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);

  ctx.fillStyle = WIT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Bovenaan: "WORLD CHAMPIONS"
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.fillText('WORLD', canvas.width / 2, 150);
  ctx.fillText('CHAMPIONS', canvas.width / 2, 205);

  // In het midden: het jaartal, groot
  ctx.font = 'bold 150px Arial, sans-serif';
  ctx.fillText(String(jaar.year), canvas.width / 2, 390);

  // Onderaan: de Engelse titel uit years.js, in hoofdletters.
  // Eerst omzetten naar hoofdletters en dán meten, want hoofdletters zijn breder.
  const titel = jaar.bannerTitle.toUpperCase();
  const maxBreedte = canvas.width - 110; // binnen de witte lijn blijven
  let tekstgrootte = 44;
  ctx.font = `bold ${tekstgrootte}px Arial, sans-serif`;
  while (ctx.measureText(titel).width > maxBreedte && tekstgrootte > 16) {
    tekstgrootte -= 2;
    ctx.font = `bold ${tekstgrootte}px Arial, sans-serif`;
  }
  ctx.fillText(titel, canvas.width / 2, 580);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; // zodat de kleuren juist zijn
  return texture;
}

// Berekent waar een banner hangt (z-positie)
// De eerste drie jaren hangen links, de laatste drie rechts.
// De opening in het midden is de pauze tussen 1993 en 1996.
function getBannerZ(index) {
  const helft = years.length / 2;
  if (index < helft) {
    return -MIDDEN_OPENING - (helft - 1 - index) * AFSTAND_TUSSEN;
  }
  return MIDDEN_OPENING + (index - helft) * AFSTAND_TUSSEN;
}

// Zoekt waar de gebogen rand zit op plaats z (rechte lijn tussen twee gemeten punten)
function getPlafondX(z) {
  const afstand = Math.abs(z); // de boog is links en rechts hetzelfde
  for (let i = 0; i < PLAFOND_BOOG.length - 1; i++) {
    const [z1, x1] = PLAFOND_BOOG[i];
    const [z2, x2] = PLAFOND_BOOG[i + 1];
    if (afstand <= z2) {
      const deel = (afstand - z1) / (z2 - z1);
      return x1 + deel * (x2 - x1);
    }
  }
  return PLAFOND_BOOG[PLAFOND_BOOG.length - 1][1];
}

// Geeft de richting waarin een banner moet kijken: loodrecht op de rand, naar het veld toe
function getKijkrichting(z) {
  // Richting van de rand op die plek (een klein stukje links en rechts meten)
  const raaklijn = new THREE.Vector3(getPlafondX(z + 0.5) - getPlafondX(z - 0.5), 0, 1).normalize();
  // Loodrecht daarop, naar het veld toe (kleinere x)
  return new THREE.Vector3(-raaklijn.z, 0, raaklijn.x);
}

// Maakt twee dunne kabels van de bovenkant van een banner tot aan de rand
function createKabels(banner, materiaal) {
  const kabels = [];
  const geometrie = new THREE.CylinderGeometry(0.025, 0.025, KABEL_LENGTE, 6);

  for (const kant of [-1, 1]) {
    const kabel = new THREE.Mesh(geometrie, materiaal);
    // Plaats ten opzichte van de banner: links en rechts bovenaan
    const punt = new THREE.Vector3(
      kant * (BANNER_BREEDTE / 2 - 0.25),
      BANNER_HOOGTE / 2 + KABEL_LENGTE / 2,
      0
    );
    kabel.position.copy(banner.localToWorld(punt));
    kabels.push(kabel);
  }
  return kabels;
}

// Maakt de zes kampioensbanners, elk met twee kabels aan het plafond
export function createBanners() {
  const groep = new THREE.Group();
  groep.name = 'banners';

  const staal = new THREE.MeshStandardMaterial({ color: STAAL, metalness: 0.6, roughness: 0.5 });
  const bannerGeometrie = new THREE.PlaneGeometry(BANNER_BREEDTE, BANNER_HOOGTE);

  years.forEach((jaar, index) => {
    const z = getBannerZ(index);
    const richting = getKijkrichting(z);

    // Punt op de rand, en dan een klein stukje naar het veld toe
    const positie = new THREE.Vector3(getPlafondX(z), BANNER_Y, z);
    positie.addScaledVector(richting, VOOR_DE_RAND);

    const materiaal = new THREE.MeshStandardMaterial({
      map: createBannerTexture(jaar),
      side: THREE.DoubleSide,
    });

    const banner = new THREE.Mesh(bannerGeometrie, materiaal);
    banner.position.copy(positie);

    // De banner hangt evenwijdig aan de rand, met de voorkant naar het veld
    banner.lookAt(positie.clone().add(richting));
    banner.updateMatrixWorld();

    // Zo is elke banner afzonderlijk herkenbaar in de code
    banner.name = `banner-${jaar.year}`;
    banner.userData.year = jaar.year;
    groep.add(banner);

    // De kabels krijgen hetzelfde jaar, zodat een klik erop later ook werkt (#22)
    for (const kabel of createKabels(banner, staal)) {
      kabel.userData.year = jaar.year;
      groep.add(kabel);
    }
  });

  return groep;
}

// De voorkant van de banner wijst naar het veld. Zet de spot vijf meter
// ervoor, zodat de lichtbundel ook bij de buitenste banners goed gericht is.
export function belichtMoment(banner) {
  let spot = banner.parent.getObjectByName('moment-spotlight');
  if (!spot) {
    spot = new THREE.SpotLight(0xfff4df, 145, 8, 0.53, 0.35);
    spot.name = 'moment-spotlight';
    banner.parent.add(spot);
  }
  spot.position.set(0, 1, 5).applyQuaternion(banner.quaternion).add(banner.position);
  spot.target = banner;
}
