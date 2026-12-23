import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

// Het licht in de arena (#59).
// Zoals bij een echte wedstrijdavond: bijna geen algemeen licht (de tribunes zijn donker),
// en één groot vlak licht boven het veld, zodat het veld gelijkmatig verlicht is (zonder lichtvlekken).
// Bij de vier lampenrekken in het plafond zie je een gloed en zachte lichtbundels die naar onder vervagen.
// Een extra spot verlicht de banners, zodat ze leesbaar blijven.
// Alles wat hier gemaakt wordt, dimt mee met lightControl.js (de pauze en 1996).

const ALGEMEEN_LICHT = 0.04; // bijna geen algemeen licht: tribunes en muren zijn donker

// Het vlakke licht boven het veld (even groot als het veld zelf: 15.2 x 28.7 meter)
const VELD_LICHT_STERKTE = 2.2;
const VELD_LICHT_BREEDTE = 15.5;
const VELD_LICHT_LENGTE = 29;
const VELD_LICHT_HOOGTE = 15.5;

const BANNER_SPOT_STERKTE = 350; // de spot die de banners verlicht
const BANNER_SPOT_HOEK = 0.95;
const BANNER_SPOT_PLEK = new THREE.Vector3(0, 13.5, 0); // hoog boven het midden van het veld
const BANNER_SPOT_DOEL = new THREE.Vector3(14.1, 12.65, 0); // de rij banners

// De zichtbare lichtbundels (alleen voor het zicht, ze verlichten zelf niets)
const BUNDEL_HOEK = 0.42; // hoe breed een bundel is (radialen)
const BUNDEL_BREEDTE = 0.55; // de bundel wordt naar onder toe niet té breed
const BUNDEL_DEKKING = 0.05; // hoe zichtbaar de bundel is bij de lamp
const BUNDEL_LENGTE = 0.75; // de bundel stopt op 75% van de weg naar de vloer (geen ring op het veld)
const LAMP_GLOED_GROOTTE = 3; // grootte van de gloed bij elke lamp

// De vier lampenrekken in het plafond (opgemeten in het 3D-model).
// Twee zitten in het model, de andere twee zijn de kopieën uit bullsStyle.js (createMirroredLights).
const LAMPEN = [
  { x: 12.9, y: 16.1, z: 2.9 },
  { x: 12.9, y: 16.1, z: -2.9 },
  { x: -12.9, y: 16.1, z: 2.9 },
  { x: -12.9, y: 16.1, z: -2.9 },
];

// Elke lamp heeft twee bundels naar zijn helft van het veld:
// één naar de basket toe en één naar het midden
function doelenVoor(lamp) {
  const kantX = Math.sign(lamp.x);
  const kantZ = Math.sign(lamp.z);
  return [
    new THREE.Vector3(-kantX * 2, 0, kantZ * 10),
    new THREE.Vector3(kantX * 2, 0, kantZ * 2),
  ];
}

// Een zachte witte gloed (voor bij de lampen)
function maakGloedTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const verloop = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  verloop.addColorStop(0, 'rgba(255, 255, 255, 1)');
  verloop.addColorStop(0.2, 'rgba(255, 250, 230, 0.8)');
  verloop.addColorStop(0.5, 'rgba(255, 240, 200, 0.2)');
  verloop.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = verloop;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Een verloop van wit (boven, bij de lamp) naar zwart (onder): de bundel vervaagt naar onder.
// Three.js gebruikt dit als alphaMap: wit = zichtbaar, zwart = onzichtbaar.
function maakVervaagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const verloop = ctx.createLinearGradient(0, 0, 0, 128);
  verloop.addColorStop(0, '#ffffff');
  verloop.addColorStop(0.4, '#666666');
  verloop.addColorStop(1, '#000000');
  ctx.fillStyle = verloop;
  ctx.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(canvas);
}

// Een zichtbare lichtbundel: een open kegel met de punt bij de lamp.
// Hij stopt boven de vloer en vervaagt naar onder (via de alphaMap van het materiaal).
function maakBundel(van, naar, materiaal) {
  const eind = van.clone().lerp(naar, BUNDEL_LENGTE); // niet tot op de vloer
  const lengte = van.distanceTo(eind);
  const straal = Math.tan(BUNDEL_HOEK) * van.distanceTo(naar) * BUNDEL_BREEDTE * BUNDEL_LENGTE;
  const bundel = new THREE.Mesh(new THREE.ConeGeometry(straal, lengte, 32, 1, true), materiaal);

  // De kegel staat standaard rechtop met de punt boven: draai hem van het einde naar de lamp
  const richting = van.clone().sub(eind).normalize();
  bundel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), richting);
  bundel.position.copy(van).add(eind).multiplyScalar(0.5); // midden tussen lamp en einde
  return bundel;
}

export function addLights(scene) {
  // Nodig voor het vlakke licht (RectAreaLight), één keer per pagina
  RectAreaLightUniformsLib.init();

  const ambientLight = new THREE.AmbientLight(0xffffff, ALGEMEEN_LICHT);
  scene.add(ambientLight);

  // spotLights = alle lichten die mee dimmen (de naam blijft zo voor lightControl.js)
  const spotLights = [];
  const zichtbaar = []; // materialen van de bundels en gloed, zodat ze mee dimmen

  const groep = new THREE.Group();
  groep.name = 'arena-licht';
  scene.add(groep);

  // Eén groot vlak licht boven het veld dat recht naar beneden schijnt: gelijkmatig, zonder vlekken
  const veldLicht = new THREE.RectAreaLight(
    0xfff4dd,
    VELD_LICHT_STERKTE,
    VELD_LICHT_BREEDTE,
    VELD_LICHT_LENGTE
  );
  veldLicht.position.set(0, VELD_LICHT_HOOGTE, 0);
  veldLicht.lookAt(0, 0, 0);
  groep.add(veldLicht);
  spotLights.push(veldLicht);

  // Zichtbare bundels (vervagen naar onder) en een gloed bij elke lamp
  const bundelMateriaal = new THREE.MeshBasicMaterial({
    color: 0xfff4dd,
    alphaMap: maakVervaagTexture(), // fel bij de lamp, onzichtbaar onderaan
    transparent: true,
    opacity: BUNDEL_DEKKING,
    blending: THREE.AdditiveBlending, // licht telt op, zoals echt licht
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const gloedMateriaal = new THREE.SpriteMaterial({
    map: maakGloedTexture(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  zichtbaar.push(bundelMateriaal, gloedMateriaal);

  for (const lamp of LAMPEN) {
    const plek = new THREE.Vector3(lamp.x, lamp.y, lamp.z);

    for (const doel of doelenVoor(lamp)) {
      groep.add(maakBundel(plek, doel, bundelMateriaal));
    }

    const gloed = new THREE.Sprite(gloedMateriaal);
    gloed.position.copy(plek);
    gloed.scale.setScalar(LAMP_GLOED_GROOTTE);
    groep.add(gloed);
  }

  // Een spot op de banners, zodat ze leesbaar blijven in de donkere arena
  const bannerSpot = new THREE.SpotLight(0xffffff, BANNER_SPOT_STERKTE, 0, BANNER_SPOT_HOEK, 0.5, 2);
  bannerSpot.position.copy(BANNER_SPOT_PLEK);
  bannerSpot.target.position.copy(BANNER_SPOT_DOEL);
  groep.add(bannerSpot, bannerSpot.target);
  spotLights.push(bannerSpot);

  return { ambientLight, spotLights, zichtbaar };
}