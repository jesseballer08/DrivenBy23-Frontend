import * as THREE from 'three';
import { watch } from 'vue';
import { selectedYear, selectYear } from '../state/selection.js';
import { unlockedYears, isUnlocked, unlockNextYear, pauzeFase } from '../state/progress.js';
import { experienceStarted } from '../state/experience.js';

// Hoe fel een banner oplicht
const GLOED_HOVER = 0.25; // muis erover
const GLOED_GEKOZEN = 0.7; // aangeklikt
const GLOED_NIEUW = 0.6; // even oplichten als een banner net vrijkomt

// Hoe helder een banner is (1 = normaal)
const HELDER_OP_SLOT = 0.2; // nog niet vrij: gedimd
const HELDER_VRIJ = 1;

// Hoe lang de fade-in van een nieuwe banner duurt (in milliseconden)
const FADE_DUUR = 1200;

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

  // Banners die net vrijkomen en even oplichten: jaar → waarde van 0 tot 1
  const highlights = new Map();

  // Elke banner krijgt een "gloed" die eerst uit staat.
  // De gloed gebruikt dezelfde afbeelding, zodat de banner gewoon feller wordt.
  // Banners die nog niet vrij zijn, worden gedimd.
  for (const banner of bannerMeshes) {
    banner.material.emissive = new THREE.Color(0xffffff);
    banner.material.emissiveMap = banner.material.map;
    banner.material.emissiveIntensity = 0;
    banner.material.color.setScalar(isUnlocked(banner.userData.year) ? HELDER_VRIJ : HELDER_OP_SLOT);
    banner.material.needsUpdate = true;
  }

  let hoverJaar = null;

  // Kan de bezoeker op deze banner klikken? Vrij, en niet tijdens de pauze (#33)
  function isKlikbaar(jaar) {
    return Boolean(jaar) && isUnlocked(jaar) && pauzeFase.value !== 'bezig';
  }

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

  // Zet de gloed van elke banner juist: gekozen = fel, hover = zacht, net vrij = even oplichten
  function updateGloed() {
    for (const banner of bannerMeshes) {
      const jaar = banner.userData.year;
      let gloed = 0;
      if (jaar === selectedYear.value) {
        gloed = GLOED_GEKOZEN;
      } else if (jaar === hoverJaar) {
        gloed = GLOED_HOVER;
      }

      // Komt de banner net vrij? Dan telt het oplichten ook mee
      const highlight = highlights.get(jaar) ?? 0;
      banner.material.emissiveIntensity = Math.max(gloed, highlight * GLOED_NIEUW);
    }
  }

  // Fade-in: de banner wordt in FADE_DUUR milliseconden helder en licht even op
  function fadeIn(jaar) {
    const banner = bannerMeshes.find((item) => item.userData.year === jaar);
    if (!banner) return;

    const start = performance.now();

    function stap(nu) {
      const voortgang = Math.min((nu - start) / FADE_DUUR, 1); // van 0 tot 1
      const zacht = 1 - (1 - voortgang) ** 3; // begint snel en eindigt rustig (ease-out)

      banner.material.color.setScalar(HELDER_OP_SLOT + (HELDER_VRIJ - HELDER_OP_SLOT) * zacht);
      highlights.set(jaar, Math.sin(voortgang * Math.PI)); // licht op en dooft weer uit
      updateGloed();

      if (voortgang < 1) {
        requestAnimationFrame(stap);
      } else {
        highlights.delete(jaar);
        updateGloed();
      }
    }

    requestAnimationFrame(stap);
  }

  // Hover: handje tonen en de banner zacht laten oplichten (alleen als hij klikbaar is)
  canvas.addEventListener('pointermove', (event) => {
    // Zolang het startscherm (#26) open is, reageert de arena niet
    if (!experienceStarted.value) {
      hoverJaar = null;
      canvas.style.cursor = '';
      updateGloed();
      return;
    }
    const jaar = zoekJaar(event);
    hoverJaar = isKlikbaar(jaar) ? jaar : null;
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

  // ...en bij loslaten alleen een jaar kiezen als er niet gesleept werd en de banner klikbaar is
  canvas.addEventListener('pointerup', (event) => {
    if (!experienceStarted.value) return; // startscherm nog open (#26)
    const afstand = Math.hypot(event.clientX - startX, event.clientY - startY);
    if (afstand > MAX_SLEEP) return;

    const jaar = zoekJaar(event);
    if (isKlikbaar(jaar)) {
      selectYear(jaar);
      unlockNextYear(jaar); // de volgende banner komt vrij
    }
  });

  // Verandert het gekozen jaar (ook later vanuit Vue), dan past de gloed zich aan
  watch(selectedYear, updateGloed);

  // Komt er een nieuw jaar vrij (ook na de pauze), dan krijgt die banner een fade-in
  watch(unlockedYears, (nieuw, oud) => {
    for (const jaar of nieuw) {
      if (!oud.includes(jaar)) {
        fadeIn(jaar);
      }
    }
  });
}