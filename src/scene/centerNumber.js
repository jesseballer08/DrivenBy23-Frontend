import * as THREE from 'three';

// Rugnummer in de middencirkel van het veld
const START_NUMMER = '23';
const STRAAL = 2.3; // in meter (de witte middencirkel op het veld is 1,83 m)
const HOOGTE_Y = 0.19; // net boven de veldlijnen
const LETTERGROOTTE = 580; // grootte van de cijfers in pixels op het canvas
const RAND = 48; // dikte van de witte rand rond de cijfers

// Kleuren
const ROOD = '#ce1141';
const WIT = '#ffffff';
const ZWART = '#000000';

// Tekent de rode cirkel met het rugnummer op het canvas
function tekenNummer(canvas, nummer) {
  const ctx = canvas.getContext('2d');
  const midden = canvas.width / 2;

  // Witte buitenrand (het hele canvas), daarbinnen de rode cirkel
  ctx.fillStyle = WIT;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.beginPath();
  ctx.arc(midden, midden, midden - 36, 0, Math.PI * 2);
  ctx.fillStyle = ROOD;
  ctx.fill();

  // Het nummer in sportletters-stijl: dikke zwarte cijfers met een witte rand
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'miter'; // scherpe hoeken, zoals op een rugnummer
  ctx.font = `900 ${LETTERGROOTTE}px "Arial Black", Impact, Arial, sans-serif`;
  const y = midden + 20; // iets lager, zodat het nummer optisch in het midden staat

  ctx.lineWidth = RAND;
  ctx.strokeStyle = WIT;
  ctx.strokeText(nummer, midden, y); // witte rand

  ctx.fillStyle = ZWART;
  ctx.fillText(nummer, midden, y); // de cijfers zelf
}

// Maakt een rode cirkel met rugnummer 23 in de middencirkel van het veld
export function createCenterNumber() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  tekenNummer(canvas, START_NUMMER);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  // CircleGeometry: een ronde schijf, zodat alleen de cirkel zichtbaar is
  const materiaal = new THREE.MeshStandardMaterial({ map: texture });
  const schijf = new THREE.Mesh(new THREE.CircleGeometry(STRAAL, 64), materiaal);

  // Plat op de vloer leggen: de voorkant kijkt naar boven,
  // en de bovenkant van het nummer wijst weg van de camera
  schijf.position.set(0, HOOGTE_Y, 0);
  schijf.up.set(1, 0, 0);
  schijf.lookAt(0, HOOGTE_Y + 1, 0);
  schijf.name = 'middencirkel-nummer';

  // Bewaren, zodat het nummer later kan veranderen (de pauze van #33)
  schijf.userData = { canvas, texture, nummer: START_NUMMER };

  return schijf;
}

// Verandert het nummer op de schijf, bijvoorbeeld van 23 naar 45
export function setCenterNumber(schijf, nummer) {
  tekenNummer(schijf.userData.canvas, nummer);
  schijf.userData.texture.needsUpdate = true; // Three.js laten weten dat het canvas veranderd is
  schijf.userData.nummer = nummer;
}