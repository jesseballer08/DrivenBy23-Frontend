import * as THREE from 'three';

// Kleuren [rood, groen, blauw] van 0 tot 255
const BULLS_ROOD = [206, 17, 65]; // dezelfde rood als de letters van CHICAGO BULLS
const DONKERROOD = [150, 12, 45];
const HOUT = [196, 140, 86];
const GRIJS = [120, 120, 120]; // dakblokken met de lampen + plafond
const DONKERGRIJS = [45, 45, 45]; // muren boven de tribunes
const WIT = [255, 255, 255];
const ZWART = [0, 0, 0];

// Stap 1: kleuren in het palet van het 3D-model vervangen (geldt voor de hele arena)
const KLEUR_WISSEL = [
  { oud: [38, 100, 172], nieuw: BULLS_ROOD }, // blauwe vakken onder de baskets
  { oud: [255, 102, 0], nieuw: BULLS_ROOD }, // oranje tribunes achter de baskets
  { oud: [184, 74, 0], nieuw: DONKERROOD }, // tribunes, dakblokken en ring
  { oud: [148, 59, 0], nieuw: HOUT }, // onderste rijen + stoeltjes langs het veld
  { oud: [147, 75, 0], nieuw: HOUT }, // houten vloer (lichter parket)
];
const TOLERANTIE = 6; // een pixel mag zoveel afwijken en telt nog als dezelfde kleur

// Stap 2: kleuren die alleen op een bepaalde hoogte veranderen (hoogtes opgemeten in het model).
// van = kleur na stap 1, naar = nieuwe kleur, onder/boven = hoogte in meter
// behalveSchermen = de twee schermen in de arena niet aanpassen
const TRIBUNES = { van: ZWART, naar: HOUT, onder: 0.5, boven: 6.6 }; // zwarte tribunes → hout
const MUREN = { van: ZWART, naar: DONKERGRIJS, onder: 6.6, boven: 14, behalveSchermen: true }; // muren boven de tribunes → donkergrijs
const PLAFOND = { van: ZWART, naar: GRIJS, onder: 14, boven: 30 }; // zwart plafond → grijs
const DAKBLOKKEN = { van: DONKERROOD, naar: GRIJS, onder: 12, boven: 30 }; // rode blokken op het dak → grijs
const RING = { van: WIT, naar: ZWART, onder: -1, boven: 1.2 }; // witte rand rond het veld → zwart
const BORD = { van: ZWART, naar: WIT, onder: 2.5, boven: 6 }; // basketbord → wit
const STOELEN = { van: HOUT, naar: BULLS_ROOD, onder: -5, boven: 5 }; // stoeltjes naast het veld → rood

// Welke regels gelden voor welk onderdeel van het 3D-model.
// Het veld zelf staat hier niet bij, zodat de witte veldlijnen wit blijven.
const REGELS_PER_ONDERDEEL = {
  BasketBall_Stadium_Color_0: [TRIBUNES, MUREN, PLAFOND, DAKBLOKKEN, RING], // het stadion
  BasketBall_Stadium001_Color_0: [BORD], // basket 1
  BasketBall_Stadium002_Color_0: [BORD], // basket 2
};

// De plek van de twee schermen (opgemeten in het model)
const SCHERM_ZONE =
  'abs(vWereldPos.z) > 20.5 && vWereldPos.y > 7.9 && vWereldPos.y < 12.6 && abs(vWereldPos.x) < 8.1';

// De twee lampenrekken boven de banners (aparte onderdelen in het 3D-model)
const LAMP_NAMEN = ['Object007_Color_0', 'Object008_Color_0'];

// Zoekt de regels voor een onderdeel. De stoeltjes heten Cube077, Cube078, ... in het model.
function zoekRegels(naam) {
  if (REGELS_PER_ONDERDEEL[naam]) return REGELS_PER_ONDERDEEL[naam];
  if (naam.startsWith('Cube')) return [STOELEN];
  return null;
}

// Zet een kleur [r, g, b] om naar een Three.js-kleur
function naarThreeKleur([r, g, b]) {
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

// Koepel over het stadion (opgemeten: het stadion is ongeveer 26 m breed vanaf het midden)
const KOEPEL_STRAAL = 26; // in meter
const KOEPEL_HOOGTE = 8; // in meter, van de onderkant tot de top
const KOEPEL_BEGIN_Y = 15; // hoogte waar de koepel begint
const KOEPEL_KLEUR = naarThreeKleur(ZWART); // zwart

// Tekst naast het veld (buiten de bovenste zijlijn, zoals in de echte arena)
const VELD_TEKST = 'CHICAGO BULLS';
const TEKST_X = 9.6; // tussen de zijlijn (7,6 m) en de tribune
const TEKST_HOOGTE_Y = 0.2; // net boven de vloer, zodat het niet flikkert
const TEKST_BREEDTE = 22; // in meter, langs de zijlijn
const TEKST_DIEPTE = 3; // in meter
const TEKST_ROOD = '#ce1141';
const TEKST_RAND = '#000000';

// Rugnummer 23 in de middencirkel
const NUMMER = '23';
const NUMMER_STRAAL = 2.3; // in meter (de witte middencirkel op het veld is 1,83 m)
const NUMMER_HOOGTE_Y = 0.19; // net boven de veldlijnen
const NUMMER_LETTER = 580; // grootte van de cijfers in pixels op het canvas
const NUMMER_RAND = 48; // dikte van de witte rand rond de cijfers

// Kijkt of een pixel (bijna) dezelfde kleur heeft als een kleur uit de lijst
function isZelfdeKleur(data, i, kleur) {
  return (
    Math.abs(data[i] - kleur[0]) <= TOLERANTIE &&
    Math.abs(data[i + 1] - kleur[1]) <= TOLERANTIE &&
    Math.abs(data[i + 2] - kleur[2]) <= TOLERANTIE
  );
}

// Maakt een kopie van het kleurenpalet met de Bulls-kleuren erin (stap 1)
function kleurTextureOm(texture) {
  const { width, height } = texture.image;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  // Het originele palet op het canvas tekenen en alle pixels uitlezen
  ctx.drawImage(texture.image, 0, 0);
  const pixels = ctx.getImageData(0, 0, width, height);
  const data = pixels.data; // per pixel 4 waarden: rood, groen, blauw, doorzichtigheid

  for (let i = 0; i < data.length; i += 4) {
    for (const { oud, nieuw } of KLEUR_WISSEL) {
      if (isZelfdeKleur(data, i, oud)) {
        data[i] = nieuw[0];
        data[i + 1] = nieuw[1];
        data[i + 2] = nieuw[2];
        break;
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);

  // Nieuwe texture met dezelfde instellingen als het origineel
  const nieuweTexture = new THREE.CanvasTexture(canvas);
  nieuweTexture.colorSpace = texture.colorSpace;
  nieuweTexture.flipY = texture.flipY;
  nieuweTexture.wrapS = texture.wrapS;
  nieuweTexture.wrapT = texture.wrapT;
  nieuweTexture.magFilter = texture.magFilter;
  nieuweTexture.minFilter = texture.minFilter;
  return nieuweTexture;
}

// Zet een kleur om naar shader-code (de shader rekent met "lineaire" kleuren van 0 tot 1)
function naarShaderKleur(kleur) {
  const { r, g, b } = naarThreeKleur(kleur);
  return `vec3(${r.toFixed(5)}, ${g.toFixed(5)}, ${b.toFixed(5)})`;
}

// Past een materiaal aan zodat kleuren op een bepaalde hoogte veranderen (stap 2).
// Dat gebeurt in de shader: het kleine programma op de grafische kaart dat elke pixel kleurt.
function pasRegelsToe(materiaal, regels) {
  const regelCode = regels
    .map(({ van, naar, onder, boven, behalveSchermen }) => {
      const nietOpScherm = behalveSchermen ? ` && !(${SCHERM_ZONE})` : '';
      return `
        if (distance(origineel, ${naarShaderKleur(van)}) < 0.02 &&
            vWereldPos.y > ${onder.toFixed(2)} && vWereldPos.y < ${boven.toFixed(2)}${nietOpScherm}) {
          diffuseColor.rgb = ${naarShaderKleur(naar)};
        }`;
    })
    .join('\n');

  materiaal.onBeforeCompile = (shader) => {
    // Vertex shader: de positie in de wereld doorgeven aan de fragment shader
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWereldPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWereldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );

    // Fragment shader: elke regel vergelijkt met de originele kleur van de pixel
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWereldPos;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>\nvec3 origineel = diffuseColor.rgb;\n${regelCode}`
      );
  };

  // Elk aangepast materiaal krijgt een eigen sleutel voor de shader-cache van Three.js
  materiaal.customProgramCacheKey = () => regelCode;
  materiaal.needsUpdate = true;
}

// Geeft de hele arena de kleuren van de Chicago Bulls
export function applyBullsColors(arena) {
  const omgekleurd = new Map(); // elke texture maar één keer omkleuren

  arena.traverse((object) => {
    if (!object.isMesh || !object.material.map) return;

    const origineel = object.material.map;
    if (!omgekleurd.has(origineel)) {
      omgekleurd.set(origineel, kleurTextureOm(origineel));
    }

    const regels = zoekRegels(object.name);
    if (regels) {
      // Dit onderdeel krijgt een eigen kopie van het materiaal met zijn eigen regels
      object.material = object.material.clone();
      object.material.map = omgekleurd.get(origineel);
      pasRegelsToe(object.material, regels);
    } else {
      object.material.map = omgekleurd.get(origineel);
    }
  });
}

// Maakt een kopie van de lampenrekken boven de banners voor de andere kant van de arena.
// Elke kopie wordt een halve slag (180°) rond het midden gedraaid, zodat ze ook naar het veld kijken.
export function createMirroredLights(arena) {
  const groep = new THREE.Group();
  groep.name = 'lampen-andere-kant';

  arena.updateMatrixWorld(true); // zeker zijn dat de posities van de arena berekend zijn
  const halveSlag = new THREE.Matrix4().makeRotationY(Math.PI);

  arena.traverse((object) => {
    if (!object.isMesh || !LAMP_NAMEN.includes(object.name)) return;

    const kopie = object.clone();
    // Nieuwe plek = de plek van het origineel in de wereld, een halve slag gedraaid
    const nieuweMatrix = halveSlag.clone().multiply(object.matrixWorld);
    nieuweMatrix.decompose(kopie.position, kopie.quaternion, kopie.scale);
    kopie.name = `${object.name}-kopie`;
    groep.add(kopie);
  });

  return groep;
}

// Maakt een zwarte koepel die het open dak van het stadion afsluit
export function createRoof() {
  // Een halve bol: thetaLength = PI / 2 betekent alleen de bovenste helft
  const geometrie = new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const materiaal = new THREE.MeshStandardMaterial({
    color: KOEPEL_KLEUR,
    roughness: 1,
    side: THREE.DoubleSide, // zichtbaar van binnen (en van buiten als je de camera wegdraait)
  });

  const koepel = new THREE.Mesh(geometrie, materiaal);
  koepel.scale.set(KOEPEL_STRAAL, KOEPEL_HOOGTE, KOEPEL_STRAAL); // breed en plat, zoals een echt dak
  koepel.position.y = KOEPEL_BEGIN_Y;
  koepel.name = 'koepel';
  return koepel;
}

// Legt een plat vlak op de vloer, leesbaar vanaf de camera
// (de voorkant kijkt naar boven, de bovenkant van de tekst wijst weg van de camera)
function legPlatOpVloer(vlak, x, y, z) {
  vlak.position.set(x, y, z);
  vlak.up.set(1, 0, 0);
  vlak.lookAt(x, y + 1, z);
}

// Maakt de woorden CHICAGO BULLS, plat op de vloer naast het veld
export function createCourtText() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = Math.round(2048 * (TEKST_DIEPTE / TEKST_BREEDTE));
  const ctx = canvas.getContext('2d');

  // Lettergrootte zoeken die in de breedte past
  let grootte = Math.round(canvas.height * 0.85);
  ctx.font = `bold ${grootte}px Arial, sans-serif`;
  while (ctx.measureText(VELD_TEKST).width > canvas.width - 60 && grootte > 40) {
    grootte -= 4;
    ctx.font = `bold ${grootte}px Arial, sans-serif`;
  }

  // Doorzichtige achtergrond: alleen de letters zijn zichtbaar
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(6, grootte * 0.06);
  ctx.strokeStyle = TEKST_RAND;
  ctx.strokeText(VELD_TEKST, canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = TEKST_ROOD;
  ctx.fillText(VELD_TEKST, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const materiaal = new THREE.MeshStandardMaterial({
    map: texture,
    transparent: true,
    depthWrite: false, // de doorzichtige delen mogen de vloer niet verbergen
  });
  const vlak = new THREE.Mesh(new THREE.PlaneGeometry(TEKST_BREEDTE, TEKST_DIEPTE), materiaal);
  legPlatOpVloer(vlak, TEKST_X, TEKST_HOOGTE_Y, 0);
  vlak.name = 'veld-tekst';

  return vlak;
}

// Maakt een rode cirkel met rugnummer 23 in de middencirkel van het veld
export function createCenterNumber() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const midden = canvas.width / 2;

  // Witte buitenrand (het hele canvas), daarbinnen de rode cirkel
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.beginPath();
  ctx.arc(midden, midden, midden - 36, 0, Math.PI * 2);
  ctx.fillStyle = TEKST_ROOD;
  ctx.fill();

  // Het nummer in sportletters-stijl: dikke zwarte cijfers met een witte rand
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'miter'; // scherpe hoeken, zoals op een rugnummer
  ctx.font = `900 ${NUMMER_LETTER}px "Arial Black", Impact, Arial, sans-serif`;
  const y = midden + 20; // iets lager, zodat het nummer optisch in het midden staat

  ctx.lineWidth = NUMMER_RAND;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(NUMMER, midden, y); // witte rand

  ctx.fillStyle = '#000000';
  ctx.fillText(NUMMER, midden, y); // de cijfers zelf

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  // CircleGeometry: een ronde schijf, zodat alleen de cirkel zichtbaar is
  const materiaal = new THREE.MeshStandardMaterial({ map: texture });
  const schijf = new THREE.Mesh(new THREE.CircleGeometry(NUMMER_STRAAL, 64), materiaal);
  legPlatOpVloer(schijf, 0, NUMMER_HOOGTE_Y, 0);
  schijf.name = 'middencirkel-23';

  return schijf;
}