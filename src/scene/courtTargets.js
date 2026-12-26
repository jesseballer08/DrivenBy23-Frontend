import * as THREE from 'three';
import { RINGEN, DRIEPUNTBOOG } from '../data/court.js';
import { playScoreSound } from '../state/sound.js';
import { loadBasketballModel } from './introBasketball.js';

// Gedeelde onderdelen voor de schiet-opdrachten van 1992, 1993, 1997 en 1998:
// de oplichtende driepuntlijn, de ringen om op te mikken, de bal en het schot zelf.

const LIJN_Y = 0.18; // de oplichtende driepuntlijn ligt net boven de vloer
const LIJN_MARGE = 0.15; // je moet echt achter de lijn staan, niet erop
const BAL_GROOTTE = 0.24; // doorsnede van de bal in meter
const VLOER_Y = 0.15; // hoogte van de vloer
const BOVEN_DE_RING = 0.35; // de bal komt van net boven de ring naar beneden
const DOOR_HET_NET = 0.7; // zo ver valt de bal onder de ring
const BOOG_BASIS = 1.6; // extra hoogte van de boog...
const BOOG_PER_METER = 0.08; // ...en nog wat meer per meter afstand
const AFKETS_DUUR = 600; // bij een mis: zo lang duurt het afketsen tot op de vloer (ms)
const AFKETS_AFSTAND = 2.2; // zo ver ketst de bal terug naar het veld
const AFKETS_OPZIJ = 1.0; // ...en zo ver opzij
const AFKETS_BOOG = 0.9; // de bal springt nog een beetje omhoog
const ROOD = 0xce1141;
const MIDDEN = new THREE.Vector2(0, 0); // het richtpunt staat in het midden van het scherm

// Staat (x, z) achter de driepuntlijn van deze ring?
export function achterDeLijn(x, z, ringIndex) {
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

// Maakt de oplichtende driepuntlijnen bij beide baskets (met één gedeeld materiaal)
export function maakDriepuntLijnen(materiaal) {
  const groep = new THREE.Group();

  for (const ring of RINGEN) {
    const kant = Math.sign(ring.z);

    // Van de ene hoek over de top naar de andere hoek
    const helft = DRIEPUNTBOOG.map(([x, z]) => new THREE.Vector3(x, LIJN_Y, z * kant));
    const andereHelft = DRIEPUNTBOOG.slice(1).map(
      ([x, z]) => new THREE.Vector3(-x, LIJN_Y, z * kant)
    );
    const punten = [...andereHelft.reverse(), ...helft];

    const lijn = new THREE.CatmullRomCurve3(punten);
    groep.add(new THREE.Mesh(new THREE.TubeGeometry(lijn, 160, 0.06, 6, false), materiaal));
  }

  return groep;
}

// Maakt per ring een gloeiende rand en een onzichtbaar doelwit om op te mikken
export function maakRingDoelen() {
  const groep = new THREE.Group();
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

  return { groep, gloedRingen, doelwitten };
}

// Op welke ring mikt de bezoeker? Geeft het nummer terug, of null
export function raakRing(raycaster, camera, doelwitten) {
  raycaster.setFromCamera(MIDDEN, camera);
  const treffers = raycaster.intersectObjects(doelwitten, false);
  return treffers.length > 0 ? treffers[0].object.userData.ringIndex : null;
}

// Maakt een kleine bal: het basketbalmodel van het startscherm (#46)
export function maakBal() {
  const bal = new THREE.Group();
  bal.visible = false;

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

  return bal;
}

// Het schot: een hoge boog tot net boven de ring, en dan door het net.
// Met mis: true ketst de bal af op de ring en valt hij terug op het veld.
// Roept klaar() aan als de bal klaar is. Geeft een functie terug om het schot te stoppen.
export function schietBal({ bal, camera, ringIndex, duur, valDuur, mis = false, klaar }) {
  const ring = new THREE.Vector3(RINGEN[ringIndex].x, RINGEN[ringIndex].y, RINGEN[ringIndex].z);
  const boven = ring.clone();
  boven.y += BOVEN_DE_RING;
  const onder = ring.clone();
  onder.y -= DOOR_HET_NET;

  const kijkrichting = camera.getWorldDirection(new THREE.Vector3());
  const start = camera.position.clone().addScaledVector(kijkrichting, 0.6);
  start.y -= 0.3; // de bal vertrekt net onder je ogen

  // Bij een mis: de bal ketst af, terug naar het veld en een beetje opzij (links of rechts)
  const terug = new THREE.Vector3(start.x - ring.x, 0, start.z - ring.z).normalize();
  const opzij = new THREE.Vector3(-terug.z, 0, terug.x).multiplyScalar(Math.random() < 0.5 ? -1 : 1);
  const afgeketst = ring
    .clone()
    .addScaledVector(terug, AFKETS_AFSTAND)
    .addScaledVector(opzij, AFKETS_OPZIJ);
  afgeketst.y = VLOER_Y + BAL_GROOTTE / 2;

  const boog = BOOG_BASIS + start.distanceTo(boven) * BOOG_PER_METER;
  const tweedeDeel = mis ? AFKETS_DUUR : valDuur;
  bal.position.copy(start);
  bal.visible = true;
  const begin = performance.now();
  let id = null;

  function stap(nu) {
    const tijd = nu - begin;

    if (tijd < duur) {
      // In de lucht: rechte lijn naar boven de ring, met een boog erbovenop
      const voortgang = tijd / duur;
      bal.position.lerpVectors(start, boven, voortgang);
      bal.position.y += Math.sin(voortgang * Math.PI) * boog;
      bal.rotation.x -= 0.15; // backspin
    } else if (tijd < duur + tweedeDeel) {
      const voortgang = (tijd - duur) / tweedeDeel;
      if (mis) {
        // Afketsen: met een klein boogje terug naar het veld
        bal.position.lerpVectors(boven, afgeketst, voortgang);
        bal.position.y += Math.sin(voortgang * Math.PI) * AFKETS_BOOG;
        bal.rotation.z += 0.2;
      } else {
        // Door het net naar beneden
        bal.position.lerpVectors(boven, onder, voortgang);
      }
    } else {
      bal.visible = false;
      // Pas bij het verlaten van het net is het schot definitief, ook tegen de klok in 1998.
      if (!mis) playScoreSound();
      klaar();
      return;
    }

    id = requestAnimationFrame(stap);
  }

  id = requestAnimationFrame(stap);
  return () => cancelAnimationFrame(id);
}