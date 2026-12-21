import * as THREE from 'three';
import { watch } from 'vue';
import { selectedYear, selectYear } from '../state/selection.js';

// Hoe fel een banner oplicht
const GLOED_HOVER = 0.25; // muis erover
const GLOED_GEKOZEN = 0.7; // aangeklikt

// Beweegt de muis meer dan zoveel pixels tussen indrukken en loslaten,
// dan was het slepen (camera draaien) en geen klik
const MAX_SLEEP = 5;

// Maakt de banners klikbaar met een Raycaster
// camera + renderer: uit setup.js, banners: de groep uit createBanners()
export function setupBannerInteraction({ camera, renderer, banners }) {
  const raycaster = new THREE.Raycaster();
  const muis = new THREE.Vector2();
  const canvas = renderer.domElement;

  // Alleen de banners zelf (niet de kabels) kunnen oplichten
  const bannerMeshes = banners.children.filter((object) => object.name.startsWith('banner-'));

  // Elke banner krijgt een "gloed" die eerst uit staat.
  // De gloed gebruikt dezelfde afbeelding, zodat de banner gewoon feller wordt.
  for (const banner of bannerMeshes) {
    banner.material.emissive = new THREE.Color(0xffffff);
    banner.material.emissiveMap = banner.material.map;
    banner.material.emissiveIntensity = 0;
    banner.material.needsUpdate = true;
  }

  let hoverJaar = null;

  // Schiet een onzichtbare straal van de camera door de muis en kijkt welke banner hij raakt.
  // Geeft het jaar van die banner terug, of null als er niets geraakt wordt.
  function zoekJaar(event) {
    const rect = canvas.getBoundingClientRect();
    // Muispositie omrekenen naar -1 tot 1 (zo verwacht de Raycaster het)
    muis.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    muis.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(muis, camera);
    const treffers = raycaster.intersectObjects(banners.children, false);

    // De eerste treffer is het dichtstbijzijnde object; banners én kabels hebben userData.year
    return treffers.length > 0 ? treffers[0].object.userData.year : null;
  }

  // Zet de gloed van elke banner juist: gekozen = fel, hover = zacht, anders uit
  function updateGloed() {
    for (const banner of bannerMeshes) {
      const jaar = banner.userData.year;
      let gloed = 0;
      if (jaar === selectedYear.value) {
        gloed = GLOED_GEKOZEN;
      } else if (jaar === hoverJaar) {
        gloed = GLOED_HOVER;
      }
      banner.material.emissiveIntensity = gloed;
    }
  }

  // Hover: handje tonen en de banner zacht laten oplichten
  canvas.addEventListener('pointermove', (event) => {
    hoverJaar = zoekJaar(event);
    canvas.style.cursor = hoverJaar ? 'pointer' : '';
    updateGloed();
  });

  // Klik: onthouden waar de muis werd ingedrukt...
  let startX = 0;
  let startY = 0;
  canvas.addEventListener('pointerdown', (event) => {
    startX = event.clientX;
    startY = event.clientY;
  });

  // ...en bij loslaten alleen een jaar kiezen als er niet gesleept werd
  canvas.addEventListener('pointerup', (event) => {
    const afstand = Math.hypot(event.clientX - startX, event.clientY - startY);
    if (afstand > MAX_SLEEP) return;

    const jaar = zoekJaar(event);
    if (jaar) {
      selectYear(jaar);
    }
  });

  // Verandert het gekozen jaar (ook later vanuit Vue), dan past de gloed zich aan
  watch(selectedYear, updateGloed);
}