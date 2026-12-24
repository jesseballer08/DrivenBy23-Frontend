import * as THREE from 'three';

// De truitjes van Jordan, Pippen en Rodman, hoog aan de overkant van de banners.
// Zoals echte teruggetrokken rugnummers hangen ze aan kabels onder de rand van het plafond.
// Eigen ontwerp: wit shirt met rode boord, rode naam en rood nummer, zonder officiële logo's.
// Een eigen spot zorgt dat ze zichtbaar zijn in de donkere arena; die dimt mee via lightControl.js.

const TRUITJES = [
  { naam: 'PIPPEN', nummer: 33 },
  { naam: 'JORDAN', nummer: 23 }, // in het midden
  { naam: 'RODMAN', nummer: 91 },
];

// Afmetingen van één truitje (in meter)
const TRUI_BREEDTE = 3.2; // even breed als een banner
const TRUI_HOOGTE = 4;
const AFSTAND_TUSSEN = 6; // tussen twee truitjes, zodat ze niet achter de gloed van de lampen hangen

// Dezelfde gebogen rand als in banners.js, maar aan de andere kant van het veld (-x).
// Elk punt is [z, x]: op plaats z zit de rand op afstand x van het midden van het veld
const PLAFOND_BOOG = [
  [0, 14.3],
  [4.5, 14],
  [8.9, 13],
  [12.9, 11.5],
  [16.4, 9.1],
];
const PLAFOND_ONDERKANT = 15.65; // hoogte van de onderkant van de rand
const KABEL_LENGTE = 0.6; // afstand tussen de rand en de bovenkant van een truitje
const VOOR_DE_RAND = 0.2; // een klein stukje vóór de rand
const TRUI_Y = PLAFOND_ONDERKANT - KABEL_LENGTE - TRUI_HOOGTE / 2;

// Waar de kabels vastzitten: aan de schouderbandjes (deel van de breedte, vanuit het midden)
const BANDJE = 0.17;

// De spot die de truitjes verlicht (zoals de bannerspot in lights.js, maar naar de andere kant)
const SPOT_STERKTE = 350;
const SPOT_HOEK = 0.65; // breed genoeg voor de drie grotere truitjes
const SPOT_PLEK = new THREE.Vector3(0, 13.5, 0);
const SPOT_DOEL = new THREE.Vector3(-14, 13.5, 0);

// Kleuren
const ROOD = '#ce1141';
const WIT = '#ffffff';
const ZWART = '#000000';
const STAAL = 0x2b2b2b;

// Maakt de tekst kleiner tot ze binnen maxBreedte past
function zetPassendeLetter(ctx, tekst, grootte, maxBreedte) {
  ctx.font = `bold ${grootte}px Arial, sans-serif`;
  while (ctx.measureText(tekst).width > maxBreedte && grootte > 20) {
    grootte -= 2;
    ctx.font = `bold ${grootte}px Arial, sans-serif`;
  }
}

// Tekent één truitje op een doorzichtig canvas: de vorm van een basketbalshirt,
// met de naam bovenaan en het nummer groot in het midden
function maakTruiTexture({ naam, nummer }) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  // De vorm van het shirt: schouderbandjes, een ronde hals, armsgaten en een gebogen zoom
  ctx.beginPath();
  ctx.moveTo(140, 20);
  ctx.lineTo(200, 20);
  ctx.quadraticCurveTo(256, 120, 312, 20); // de hals
  ctx.lineTo(372, 20);
  ctx.quadraticCurveTo(380, 165, 480, 200); // armsgat rechts
  ctx.lineTo(470, 620);
  ctx.quadraticCurveTo(256, 640, 42, 620); // onderkant
  ctx.lineTo(32, 200);
  ctx.quadraticCurveTo(132, 165, 140, 20); // armsgat links
  ctx.closePath();

  ctx.fillStyle = WIT;
  ctx.fill();
  ctx.lineWidth = 16;
  ctx.strokeStyle = ROOD; // rode boord, zoals bij een echt thuisshirt
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // De naam bovenaan
  ctx.fillStyle = ROOD;
  zetPassendeLetter(ctx, naam, 64, 300);
  ctx.fillText(naam, 256, 235);

  // Het nummer, groot en rood, met een dunne zwarte rand zodat het van ver leesbaar is
  ctx.font = 'bold 230px Arial, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = ZWART;
  ctx.strokeText(String(nummer), 256, 420);
  ctx.fillText(String(nummer), 256, 420);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Waar de rand zit op plaats z (rechte lijn tussen twee gemeten punten)
function getPlafondX(z) {
  const afstand = Math.abs(z);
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

// De richting waarin een truitje kijkt: loodrecht op de rand, naar het veld toe (grotere x)
function getKijkrichting(z) {
  const raaklijn = new THREE.Vector3(-(getPlafondX(z + 0.5) - getPlafondX(z - 0.5)), 0, 1).normalize();
  return new THREE.Vector3(raaklijn.z, 0, -raaklijn.x);
}

// Maakt de drie truitjes, elk met twee kabels, en de spot die ze verlicht
export function createJerseys() {
  const groep = new THREE.Group();
  groep.name = 'truitjes';

  const staal = new THREE.MeshStandardMaterial({ color: STAAL, metalness: 0.6, roughness: 0.5 });
  const truiGeometrie = new THREE.PlaneGeometry(TRUI_BREEDTE, TRUI_HOOGTE);
  const kabelGeometrie = new THREE.CylinderGeometry(0.025, 0.025, KABEL_LENGTE, 6);

  TRUITJES.forEach((trui, index) => {
    const z = (index - 1) * AFSTAND_TUSSEN; // -6, 0, 6
    const richting = getKijkrichting(z);

    const positie = new THREE.Vector3(-getPlafondX(z), TRUI_Y, z);
    positie.addScaledVector(richting, VOOR_DE_RAND);

    // MeshStandardMaterial: reageert op licht, dus het dimt mee met de pauze en 1996
    const materiaal = new THREE.MeshStandardMaterial({
      map: maakTruiTexture(trui),
      transparent: true,
      alphaTest: 0.5, // alleen de vorm van het shirt is zichtbaar, niet het vierkant rond
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(truiGeometrie, materiaal);
    mesh.position.copy(positie);
    mesh.lookAt(positie.clone().add(richting)); // de voorkant naar het veld
    mesh.updateMatrixWorld();
    mesh.name = `trui-${trui.naam.toLowerCase()}`;
    groep.add(mesh);

    // Twee kabels van de schouderbandjes naar de rand
    for (const kant of [-1, 1]) {
      const kabel = new THREE.Mesh(kabelGeometrie, staal);
      const punt = new THREE.Vector3(kant * TRUI_BREEDTE * BANDJE, TRUI_HOOGTE / 2 + KABEL_LENGTE / 2, 0);
      kabel.position.copy(mesh.localToWorld(punt));
      groep.add(kabel);
    }
  });

  // Een spot vanuit het midden van de arena naar de truitjes
  const licht = new THREE.SpotLight(0xffffff, SPOT_STERKTE, 0, SPOT_HOEK, 0.5, 2);
  licht.position.copy(SPOT_PLEK);
  licht.target.position.copy(SPOT_DOEL);
  groep.add(licht, licht.target);

  return { groep, licht };
}