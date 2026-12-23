import * as THREE from 'three';
import { watch } from 'vue';
import { afsluitingActief, bannersInBeeld } from '../state/selection.js';
import { FLOOR_EDGE, MARGIN, OBSTACLES, FLOOR_Y, EYE_HEIGHT, SPAWN } from '../data/arenaBounds.js';
import { heeftGelopen, markeerGelopen, muisVast } from '../state/movement.js';

const OVERGANG_DUUR = 1500; // van het laatste schot naar de banners (ms)
const LOOPSNELHEID = 4; // meter per seconde
const KIJK_GEVOELIGHEID = 0.0025; // hoeveel de camera draait per pixel muisbeweging
const MAX_OMHOOG = THREE.MathUtils.degToRad(85); // niet verder dan (bijna) recht omhoog of omlaag
const PIJLTJES = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

// Hoe ver mag je opzij lopen op afstand z van de middenlijn? (rechte lijn tussen de gemeten punten)
function maxOpzij(z) {
  const afstand = Math.abs(z);
  for (let i = 0; i < FLOOR_EDGE.length - 1; i++) {
    const [z1, x1] = FLOOR_EDGE[i];
    const [z2, x2] = FLOOR_EDGE[i + 1];
    if (afstand <= z2) {
      return x1 + ((afstand - z1) / (z2 - z1)) * (x2 - x1);
    }
  }
  return -1; // voorbij het laatste punt: daar staat de tribune
}

// Mag de bezoeker op deze plek staan?
function isVrij(x, z) {
  const laatsteZ = FLOOR_EDGE[FLOOR_EDGE.length - 1][0];
  if (Math.abs(z) > laatsteZ - MARGIN) return false;
  if (Math.abs(x) > maxOpzij(z) - MARGIN) return false;

  for (const obstakel of OBSTACLES) {
    if (obstakel.type === 'rect') {
      const binnen =
        x > obstakel.minX - MARGIN &&
        x < obstakel.maxX + MARGIN &&
        z > obstakel.minZ - MARGIN &&
        z < obstakel.maxZ + MARGIN;
      if (binnen) return false;
    }
    if (obstakel.type === 'circle') {
      if (Math.hypot(x - obstakel.x, z - obstakel.z) < obstakel.r + MARGIN) return false;
    }
  }
  return true;
}

// First-person besturing zoals in een game:
// bij het betreden van de arena zit de muis meteen vast (cursor weg), muis bewegen = rondkijken,
// pijltjestoetsen = lopen, Esc = muis terug (dat doet de browser zelf).
// Na Esc zet één klik in de arena de muis weer vast.
export function createFirstPersonControls({ camera, domElement }) {
  camera.rotation.order = 'YXZ'; // eerst links/rechts draaien, dan omhoog/omlaag kijken

  let actief = false;
  let yaw = SPAWN.yaw; // links/rechts
  let pitch = SPAWN.pitch; // omhoog/omlaag
  const positie = new THREE.Vector3(SPAWN.x, FLOOR_Y + EYE_HEIGHT, SPAWN.z);
  const ingedrukt = new Set(); // welke pijltjes er nu ingedrukt zijn

  // Houd alle zes banners in beeld, ook op een smal scherm.
  function bannerKijkhoek() {
    return THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(0.39, 1 / camera.aspect)));
  }

  let kijkhoek = bannerKijkhoek;

  let beweging;

  function beweegCamera(doel, klaar) {
    cancelAnimationFrame(beweging);
    const beginPositie = camera.position.clone();
    const beginRotatie = camera.quaternion.clone();
    const beginKijkhoek = camera.fov;
    const starttijd = performance.now();

    function stap(nu) {
      // Rustig vertrekken en afremmen, zonder sprong in de kijkrichting.
      const t = THREE.MathUtils.smoothstep(nu - starttijd, 0, OVERGANG_DUUR);
      camera.position.lerpVectors(beginPositie, doel.position, t);
      camera.quaternion.slerpQuaternions(beginRotatie, doel.quaternion, t);
      camera.fov = THREE.MathUtils.lerp(beginKijkhoek, kijkhoek(), t);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      if (t < 1) {
        beweging = requestAnimationFrame(stap);
      } else {
        klaar?.();
      }
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stap(starttijd + OVERGANG_DUUR);
    } else {
      beweging = requestAnimationFrame(stap);
    }
  }

  watch(afsluitingActief, (afsluiting) => {
    if (!afsluiting) {
      // Ook tijdens het inzoomen op een bericht kan de bezoeker opnieuw beginnen.
      cancelAnimationFrame(beweging);
      return;
    }
    actief = false;
    ingedrukt.clear();
    if (document.pointerLockElement === domElement) document.exitPointerLock();
    toonBanners();
  });

  function toonBanners() {
    kijkhoek = bannerKijkhoek;
    const doel = camera.clone();
    doel.position.set(-9, 9.5, 0);
    doel.lookAt(11, 12.65, 0);
    beweegCamera(doel, () => {
      bannersInBeeld.value = true;
    });
  }

  // Het scorebord én de zitrijen eronder moeten samen zichtbaar zijn.
  function toonScherm(scherm, klaar) {
    if (!afsluitingActief.value) return;
    if (!scherm) return toonBanners();
    const kant = Math.sign(scherm.position.z);
    const doel = camera.clone();
    doel.position.set(0, 7.8, kant * 10);
    doel.lookAt(0, 8.05, scherm.position.z);
    kijkhoek = () => {
      const halveHoogte = Math.max(7.6, 8.9 / camera.aspect);
      return THREE.MathUtils.radToDeg(2 * Math.atan(halveHoogte / 12.3));
    };
    beweegCamera(doel, klaar);
  }

  window.addEventListener('resize', () => {
    if (!bannersInBeeld.value) return;
    camera.fov = kijkhoek();
    camera.updateProjectionMatrix();
  });

  // --- Muis vastzetten (Pointer Lock) ---
  // De browser staat dit alleen toe kort na een klik van de bezoeker.
  // Lukt het niet, dan blijft de hint "CLICK THE ARENA TO LOOK AROUND" staan.
  function vraagMuisVast() {
    if (!actief || muisVast.value) return;
    const verzoek = domElement.requestPointerLock();
    // Chrome weigert soms (bijvoorbeeld vlak na Esc); dan gewoon nog eens klikken
    if (verzoek && typeof verzoek.catch === 'function') verzoek.catch(() => {});
  }

  // Na Esc: een klik in de arena zet de muis weer vast. Die klik kiest nog niets.
  domElement.addEventListener('click', vraagMuisVast);

  // De browser laat weten wanneer de muis vast of weer vrij is (ook na Esc)
  document.addEventListener('pointerlockchange', () => {
    muisVast.value = document.pointerLockElement === domElement;
  });

  // --- Rondkijken door de muis te bewegen ---
  document.addEventListener('mousemove', (event) => {
    if (!muisVast.value) return;
    // movementX/Y = hoeveel de muis bewoog sinds de vorige keer (werkt ook als de cursor weg is)
    yaw -= event.movementX * KIJK_GEVOELIGHEID; // muis naar rechts = naar rechts kijken
    pitch -= event.movementY * KIJK_GEVOELIGHEID; // muis omhoog = omhoog kijken
    pitch = THREE.MathUtils.clamp(pitch, -MAX_OMHOOG, MAX_OMHOOG);
  });

  // --- Lopen met de pijltjestoetsen ---
  window.addEventListener('keydown', (event) => {
    if (!actief || !PIJLTJES.includes(event.key)) return;
    event.preventDefault(); // de pagina niet laten scrollen
    ingedrukt.add(event.key);
  });

  window.addEventListener('keyup', (event) => {
    ingedrukt.delete(event.key);
  });

  // Venster verlaten (bijvoorbeeld met Cmd+Tab): niet blijven doorlopen
  window.addEventListener('blur', () => ingedrukt.clear());

  // Zet de camera op de startplek, zet de besturing aan en de muis meteen vast.
  // Dit gebeurt vlak na de klik op BETREED DE ARENA, dus de browser laat het toe.
  function start() {
    actief = true;
    heeftGelopen.value = false;
    camera.fov = 65;
    camera.updateProjectionMatrix();
    yaw = SPAWN.yaw;
    pitch = SPAWN.pitch;
    positie.set(SPAWN.x, FLOOR_Y + EYE_HEIGHT, SPAWN.z);
    camera.position.copy(positie);
    camera.rotation.set(pitch, yaw, 0);
    vraagMuisVast();
  }

  // Wordt elke frame aangeroepen; delta = seconden sinds de vorige frame
  function update(delta) {
    if (!actief) return;

    // Welke kant op? Vooruit/achteruit en opzij, ten opzichte van waar je kijkt
    let vooruit = 0;
    let opzij = 0;
    if (ingedrukt.has('ArrowUp')) vooruit += 1;
    if (ingedrukt.has('ArrowDown')) vooruit -= 1;
    if (ingedrukt.has('ArrowRight')) opzij += 1;
    if (ingedrukt.has('ArrowLeft')) opzij -= 1;

    if (vooruit !== 0 || opzij !== 0) {
      // Richting op de vloer (zonder omhoog/omlaag), zodat je niet de lucht in loopt
      const voor = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const rechts = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const richting = voor.multiplyScalar(vooruit).add(rechts.multiplyScalar(opzij)).normalize();
      const stap = LOOPSNELHEID * delta;

      const nieuweX = positie.x + richting.x * stap;
      const nieuweZ = positie.z + richting.z * stap;

      // Glijden langs de grens: lukt de hele stap niet, probeer dan alleen opzij of alleen vooruit
      if (isVrij(nieuweX, nieuweZ)) {
        positie.x = nieuweX;
        positie.z = nieuweZ;
      } else if (isVrij(nieuweX, positie.z)) {
        positie.x = nieuweX;
      } else if (isVrij(positie.x, nieuweZ)) {
        positie.z = nieuweZ;
      }

      if (!heeftGelopen.value) markeerGelopen();
    }

    camera.position.copy(positie);
    camera.rotation.set(pitch, yaw, 0);
  }

  return { start, update, toonScherm };
}