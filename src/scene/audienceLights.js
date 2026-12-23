import * as THREE from 'three';
import { watch } from 'vue';
import { messageCount, shownMessage } from '../state/audience.js';
import { savedMessage } from '../state/selection.js';

// Hoogte van de rijen en de binnenste en buitenste rij van één kwart van het stadion.
// Opgemeten in het GLB-model. De andere vakken zijn elkaars spiegelbeeld.
const hoogtes = [0.47, 0.84, 1.15, 1.46, 1.90, 2.40, 2.90, 3.42, 3.94, 4.45, 4.89, 5.36, 5.77];
const binnen = [[0, 18.7], [3.6, 18.7], [4.8, 18.6], [6.1, 18], [8.3, 16.2], [10.4, 13.3], [11.9, 9.5], [12.5, 5], [12.5, 0]];
const buiten = [[0, 23.9], [4.7, 23.9], [8.9, 23.4], [12.9, 21.6], [16.5, 18.7], [19.3, 14.8], [21.1, 10.2], [21.8, 5.2], [21.8, 0]];

function plek(index) {
  // Eerst een paar plekken vlak bij de twee schermen en tegenover de startplek.
  if (index === 0) return [-4, 4.35, 22.15];
  if (index === 1) return [3.6, 5.15, -23.05];
  if (index === 2) return [18.6, 4.35, -2.7];

  // Dezelfde spreiding bij elke start, zonder elke stoel apart bij te houden.
  const rij = index % hoogtes.length;
  const hoek = THREE.MathUtils.seededRandom(index) * 4;
  const vak = Math.floor(hoek);
  const t = (hoek - vak) * (binnen.length - 1);
  const i = Math.floor(t);
  const coordinaat = (as) => {
    const punt = (rand) => THREE.MathUtils.lerp(rand[i][as], rand[i + 1][as], t - i);
    return THREE.MathUtils.lerp(punt(binnen), punt(buiten), rij / (hoogtes.length - 1));
  };
  // Laat in het midden van de bovenste rijen ruimte voor het eigen licht.
  const x = rij >= 8 && i === 0 ? 1.15 + coordinaat(0) * 0.73 : coordinaat(0);
  return [x * (vak < 2 ? 1 : -1), hoogtes[rij] + 0.4, coordinaat(1) * (vak % 2 ? -1 : 1)];
}

// Eén zachte lichtvlek voor alle bezoekers. Deze lichtjes verlichten de scène zelf niet.
function maakGloed(soort) {
  const eigen = soort === 'eigen';
  const fan = soort === 'fan';
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gloed = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gloed.addColorStop(0, '#fff');
  gloed.addColorStop(0.13, fan ? '#f0fcff' : '#fffbe6');
  gloed.addColorStop(0.22, fan ? '#8beaff' : eigen ? '#ffbd40' : '#ffe3ad');
  gloed.addColorStop(0.4, fan ? '#21abffa0' : eigen ? '#ff901c80' : '#ffd28a55');
  gloed.addColorStop(1, fan ? '#2b97ff00' : '#ffb53600');
  ctx.fillStyle = gloed;
  ctx.fillRect(0, 0, 128, 128);
  if (eigen) {
    ctx.strokeStyle = '#ffdb87';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(64, 64, 44, 0, Math.PI * 2);
    ctx.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function createAudienceLights(camera) {
  const groep = new THREE.Group();
  groep.name = 'tribunelichtjes';
  const materiaal = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const publiek = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.PointsMaterial({ ...materiaal, map: maakGloed('publiek') })
  );
  publiek.frustumCulled = false;
  groep.add(publiek);
  const eigenGloed = maakGloed('eigen');
  const fanGloed = maakGloed('fan');

  // Twee herbruikbare lichtjes zodat het vorige nog rechts uit beeld kan vliegen.
  function maakLicht() {
    const licht = new THREE.Sprite(new THREE.SpriteMaterial(materiaal));
    licht.visible = false;
    groep.add(licht);
    return licht;
  }
  let huidig = maakLicht();
  let vorig = maakLicht();

  // Three.js berekent de puntgrootte met de schermhoogte. Houd op een
  // smal scherm ook rekening met de breedte, zodat het eigen licht opvalt.
  function pasGrootteAan() {
    const n = publiek.geometry.getAttribute('position').count;
    const breedteFactor = Math.min(1, window.innerWidth / window.innerHeight);
    publiek.material.size = breedteFactor * THREE.MathUtils.clamp(22 / Math.sqrt(n || 1), 0.3, 1.15);
  }
  window.addEventListener('resize', pasGrootteAan);

  // Alle bestaande boodschappen samen in één tekenopdracht, ook bij duizenden lichtjes.
  watch([messageCount, shownMessage], ([aantal, bericht]) => {
    // Beperk de hoeveelheid overlappende punten bij een volle arena. De teller blijft exact.
    const n = Math.min(20000, aantal ?? 0);
    if (publiek.geometry.getAttribute('position')?.count !== n) {
      const posities = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) posities.set(plek(i), i * 3);
      publiek.geometry.dispose();
      publiek.geometry = new THREE.BufferGeometry();
      publiek.geometry.setAttribute('position', new THREE.BufferAttribute(posities, 3));
      pasGrootteAan();
    }
    // Het licht bij de tekst neemt de plaats van één gewoon lichtje in.
    const zichtbaar = Math.max(0, n - (bericht ? 1 : 0));
    publiek.geometry.setDrawRange(0, zichtbaar);
    publiek.visible = zichtbaar > 0;
  }, { immediate: true });

  let animatie;
  function toonLicht(scherm, bericht) {
    cancelAnimationFrame(animatie);
    if (!scherm) {
      huidig.visible = vorig.visible = false;
      return;
    }

    [vorig, huidig] = [huidig, vorig];
    // Alleen de zojuist opgeslagen boodschap van deze bezoeker krijgt de ring.
    const eigen = bericht === savedMessage.value;
    huidig.material.map = eigen ? eigenGloed : fanGloed;
    huidig.name = eigen ? 'mijn-licht' : 'fan-licht';
    huidig.visible = true;

    const kant = Math.sign(scherm.position.z);
    const startX = vorig.position.x;
    const startY = vorig.position.y;
    const startSchaal = vorig.scale.x;
    const eersteEigenLicht = eigen && !vorig.visible;
    const begin = performance.now();
    const rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function beweeg(nu) {
      const t = rustig ? 1 : THREE.MathUtils.clamp((nu - begin) / 950, 0, 1);
      // Van beide kanten van het veld moet links ook op het scherm links zijn.
      const breedte = Math.abs(camera.position.z - scherm.position.z) / camera.projectionMatrix.elements[0] + 1;
      const uit = Math.min(1, t / 0.65);
      if (vorig.visible) {
        vorig.position.x = THREE.MathUtils.lerp(startX, -kant * breedte, uit ** 2);
        vorig.position.y = startY + Math.sin(uit * Math.PI) * 0.65;
        vorig.scale.setScalar(startSchaal * (1 - 0.5 * uit));
        vorig.material.opacity = 1 - uit ** 3;
        vorig.visible = uit < 1;
      }

      // De eerste bevestiging pulseert. Bij het bladeren buigt het nieuwe
      // licht van links naar het midden en remt daar rustig af.
      const binnen = eersteEigenLicht ? 1 : 1 - (1 - t) ** 3;
      const boog = Math.sin(binnen * Math.PI);
      huidig.position.set(kant * breedte * (1 - binnen), 5.18 - boog * 0.65, kant * (22.05 - boog * 1.8));
      huidig.material.opacity = THREE.MathUtils.smoothstep(t, 0, 0.22);
      const puls = eersteEigenLicht ? Math.sin(t * Math.PI * 2) ** 2 : Math.sin(t * Math.PI) ** 2;
      huidig.scale.setScalar((eigen ? 1.45 : 1.65) + puls * (eersteEigenLicht ? 0.85 : 0.32));
      if (t < 1) animatie = requestAnimationFrame(beweeg);
    }
    beweeg(begin);
  }
  return { groep, toonLicht };
}
