import * as THREE from 'three';
import { eindstandZichtbaar } from '../state/selection.js';

// Publiek op de tribunes (#79): eenvoudige figuurtjes (een lijf en een hoofd), zonder echte personen of logo's.
// Ze zitten op dezelfde rijen als de lichtjes van de fans uit audienceLights.js.
// Waar een lichtje van een fan zweeft, blijft die stoel leeg: zo verbergt het publiek nooit een boodschap.
// Het publiek beweegt: iedereen wiebelt een beetje, er gaat een wave rond het stadion,
// en na het winnende schot van 1998 springt iedereen recht.
// Alle figuurtjes samen zijn twee InstancedMeshes: zo blijft het licht voor de site.

// Dezelfde rijen als in audienceLights.js (opgemeten in het GLB-model door Denzel).
// Eén kwart van het stadion; de andere drie kwarten zijn spiegelbeelden.
const HOOGTES = [0.47, 0.84, 1.15, 1.46, 1.9, 2.4, 2.9, 3.42, 3.94, 4.45, 4.89, 5.36, 5.77];
const BINNEN = [[0, 18.7], [3.6, 18.7], [4.8, 18.6], [6.1, 18], [8.3, 16.2], [10.4, 13.3], [11.9, 9.5], [12.5, 5], [12.5, 0]];
const BUITEN = [[0, 23.9], [4.7, 23.9], [8.9, 23.4], [12.9, 21.6], [16.5, 18.7], [19.3, 14.8], [21.1, 10.2], [21.8, 5.2], [21.8, 0]];

const STOEL_AFSTAND = 0.9; // afstand tussen twee figuurtjes op een rij (m), breed genoeg voor de grote figuurtjes
const BEZETTING = 0.85; // 85% van de stoelen is bezet, zo lijkt het natuurlijker

// Bij de twee schermen blijft een trap vrij in de bovenste rijen,
// want daar vliegt het licht van de boodschap die op het scherm staat.
const TRAP_BREEDTE = 3; // vrij van x = -3 tot x = 3
const TRAP_VANAF_RIJ = 6;

// Hoe dicht bij een lichtje een stoel leeg blijft (m)
const VRIJ_ROND_LICHT = 1; // rond een lichtje blijft het vrij, zodat de grote figuurtjes het niet raken
const VRIJ_RIJEN_ERVOOR = 1; // ook in de rijen ervoor (tot 1 m lager) blijft het vrij, anders staat iemand ervoor
const LICHT_BOVEN_RIJ = 0.4; // zo hoog zweeft een lichtje boven zijn rij (zie audienceLights.js)

// Afmetingen van een zittend figuurtje
const LIJF_HOOGTE = 0.92;
const LIJF_BOVEN = 0.32; // breedte van de schouders (straal)
const LIJF_ONDER = 0.42; // breedte onderaan (straal)
const HOOFD_STRAAL = 0.22;
const HOOFD_Y = LIJF_HOOGTE + HOOFD_STRAAL * 0.9;

// Beweging
const WIEBEL = 0.03; // iedereen wiebelt een klein beetje op en neer (m)
const WAVE_HOOGTE = 0.48; // zo ver komt iemand recht tijdens de wave (m)
const WAVE_SNELHEID = 0.7; // hoe snel de wave rond het stadion gaat
const WAVE_SCHERPTE = 10; // hoe smal de wave is (hoger = smaller)
const SPRONG_HOOGTE = 0.4; // hoe hoog iedereen springt na het winnende schot (m)

// Kleuren van de shirts (vooral Bulls-rood) en van de hoofden
const SHIRTS = [0xce1141, 0xce1141, 0xce1141, 0x1a1a1a, 0x1a1a1a, 0xe8e8e8, 0x777777];
const HOOFDEN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0x5c3a1e];

// Een punt op rij `rij` tussen de binnenste en buitenste rand, voor elk gemeten hoekpunt
function rijLijn(rij) {
  const deel = rij / (HOOGTES.length - 1);
  return BINNEN.map((punt, i) => [
    THREE.MathUtils.lerp(punt[0], BUITEN[i][0], deel),
    THREE.MathUtils.lerp(punt[1], BUITEN[i][1], deel),
  ]);
}

// Alle stoelen van één kwart: elke STOEL_AFSTAND meter een plek langs de rij
function stoelenInKwart() {
  const stoelen = [];
  HOOGTES.forEach((hoogte, rij) => {
    const lijn = rijLijn(rij);
    let rest = STOEL_AFSTAND / 2; // halve afstand bij de as, zodat de kwarten netjes aansluiten
    for (let i = 0; i < lijn.length - 1; i++) {
      const [x1, z1] = lijn[i];
      const [x2, z2] = lijn[i + 1];
      const lengte = Math.hypot(x2 - x1, z2 - z1);
      let afstand = rest;
      while (afstand < lengte) {
        const t = afstand / lengte;
        stoelen.push({ x: x1 + (x2 - x1) * t, y: hoogte, z: z1 + (z2 - z1) * t, rij });
        afstand += STOEL_AFSTAND;
      }
      rest = afstand - lengte;
    }
  });
  return stoelen;
}

// Een sleutel voor een vakje van 1 bij 1 meter, om snel stoelen in de buurt te vinden
function vakje(x, z) {
  return `${Math.floor(x)},${Math.floor(z)}`;
}

// tribunelichtjes = de groep van createAudienceLights(): daaruit lezen we waar de lichtjes zweven
export function createCrowd(tribunelichtjes) {
  const groep = new THREE.Group();
  groep.name = 'publiek';

  // Alle stoelen in de vier kwarten, behalve de trap bij de schermen
  const plekken = [];
  const kwart = stoelenInKwart();
  for (const [kantX, kantZ] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    for (const stoel of kwart) {
      const x = stoel.x * kantX;
      const z = stoel.z * kantZ;
      if (stoel.rij >= TRAP_VANAF_RIJ && Math.abs(x) < TRAP_BREEDTE) continue;
      plekken.push({ x, y: stoel.y, z });
    }
  }

  // Elke keer dezelfde verdeling (seededRandom), zodat het publiek niet verspringt na herladen
  const mensen = plekken
    .filter((_, i) => THREE.MathUtils.seededRandom(i + 1) < BEZETTING)
    .map((plek, i) => ({
      ...plek,
      lengte: 0.92 + THREE.MathUtils.seededRandom(i + 5000) * 0.12, // niet iedereen is even groot
      fase: THREE.MathUtils.seededRandom(i + 7000) * Math.PI * 2, // iedereen beweegt op zijn eigen moment
      hoek: Math.atan2(plek.z, plek.x), // waar in het stadion (voor de wave)
      leeg: false, // true = hier zweeft een lichtje, de stoel blijft leeg
    }));

  // Per vakje van 1 m: welke mensen zitten daar (om snel de stoelen bij een lichtje te vinden)
  const perVakje = new Map();
  mensen.forEach((mens, i) => {
    const sleutel = vakje(mens.x, mens.z);
    if (!perVakje.has(sleutel)) perVakje.set(sleutel, []);
    perVakje.get(sleutel).push(i);
  });

  // MeshStandardMaterial: het publiek reageert op het licht, dus het wordt mee donker in de pauze en 1996
  const lijven = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(LIJF_BOVEN, LIJF_ONDER, LIJF_HOOGTE, 10),
    new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    mensen.length
  );
  const hoofden = new THREE.InstancedMesh(
    new THREE.SphereGeometry(HOOFD_STRAAL, 12, 10),
    new THREE.MeshStandardMaterial({ roughness: 0.8 }),
    mensen.length
  );

  const kleur = new THREE.Color();
  mensen.forEach((_, i) => {
    kleur.setHex(SHIRTS[Math.floor(THREE.MathUtils.seededRandom(i + 9000) * SHIRTS.length)]);
    lijven.setColorAt(i, kleur);
    kleur.setHex(HOOFDEN[Math.floor(THREE.MathUtils.seededRandom(i + 13000) * HOOFDEN.length)]);
    hoofden.setColorAt(i, kleur);
  });

  // Het publiek staat rondom: nooit wegfilteren omdat het "buiten beeld" zou zijn
  lijven.frustumCulled = false;
  hoofden.frustumCulled = false;
  lijven.name = 'publiek-lijven';
  hoofden.name = 'publiek-hoofden';
  groep.add(lijven, hoofden);

  // Maakt de stoelen leeg waar een lichtje zweeft (opnieuw als er boodschappen bijkomen)
  let gekendeLichtjes = null;
  function maakStoelenVrij() {
    const lichtjes = tribunelichtjes?.children.find((kind) => kind.isPoints);
    const posities = lichtjes?.geometry.getAttribute('position');
    if (!posities || posities === gekendeLichtjes) return;
    gekendeLichtjes = posities;

    mensen.forEach((mens) => (mens.leeg = false));
    for (let l = 0; l < posities.count; l++) {
      const lx = posities.getX(l);
      const rijY = posities.getY(l) - LICHT_BOVEN_RIJ;
      const lz = posities.getZ(l);
      // Alleen de vakjes rond het lichtje bekijken
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          for (const i of perVakje.get(vakje(lx + dx, lz + dz)) ?? []) {
            const mens = mensen[i];
            const dichtbij = Math.hypot(mens.x - lx, mens.z - lz) < VRIJ_ROND_LICHT;
            // Dezelfde rij, of een rij ervoor (lager): die figuurtjes zouden voor het lichtje staan
            const opRijOfErvoor = mens.y - rijY < 0.25 && rijY - mens.y < VRIJ_RIJEN_ERVOOR;
            if (dichtbij && opRijOfErvoor) mens.leeg = true;
          }
        }
      }
    }
  }

  const matrix = new THREE.Matrix4();
  const rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Elke frame: iedereen op zijn plek zetten, met wiebelen, de wave of springen
  function update(tijd) {
    maakStoelenVrij();
    const t = tijd / 1000;
    const springen = eindstandZichtbaar.value;

    mensen.forEach((mens, i) => {
      if (mens.leeg) {
        matrix.makeScale(0, 0, 0); // onzichtbaar: hier zweeft een lichtje
        lijven.setMatrixAt(i, matrix);
        hoofden.setMatrixAt(i, matrix);
        return;
      }

      let omhoog = 0;
      if (!rustig) {
        omhoog = WIEBEL * Math.sin(t * 2 + mens.fase);
        if (springen) {
          // Na het winnende schot: iedereen springt, elk op zijn eigen ritme
          omhoog += SPRONG_HOOGTE * Math.abs(Math.sin(t * 6 + mens.fase));
        } else {
          // De wave: een golf die rond het stadion loopt
          const golf = Math.cos(mens.hoek - t * WAVE_SNELHEID);
          omhoog += WAVE_HOOGTE * Math.max(0, golf) ** WAVE_SCHERPTE;
        }
      }

      matrix
        .makeScale(1, mens.lengte, 1)
        .setPosition(mens.x, mens.y + omhoog + (LIJF_HOOGTE * mens.lengte) / 2, mens.z);
      lijven.setMatrixAt(i, matrix);
      matrix.makeTranslation(mens.x, mens.y + omhoog + HOOFD_Y * mens.lengte, mens.z);
      hoofden.setMatrixAt(i, matrix);
    });

    lijven.instanceMatrix.needsUpdate = true;
    hoofden.instanceMatrix.needsUpdate = true;
  }

  update(0); // meteen iedereen op zijn plek zetten
  return { groep, update };
}