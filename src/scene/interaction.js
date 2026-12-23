import * as THREE from 'three';
import { watch } from 'vue';
import {
  selectedYear,
  selectYear,
  eindstandZichtbaar,
  afsluitingActief,
  momentWijzigbaar,
  momentYear,
  kiesMoment,
} from '../state/selection.js';
import { belichtMoment } from './banners.js';
import { unlockedYears, isUnlocked, pauzeFase } from '../state/progress.js';
import { experienceStarted } from '../state/experience.js';
import { muisVast, richtpuntActief } from '../state/movement.js';

// Hoe fel een banner oplicht
const GLOED_HOVER = 0.25; // richtpunt erop
const GLOED_GEKOZEN = 0.7; // aangeklikt
const GLOED_NIEUW = 0.6; // even oplichten als een banner net vrijkomt

// Hoe helder een banner is (1 = normaal)
const HELDER_OP_SLOT = 0.2; // nog niet vrij: gedimd
const HELDER_VRIJ = 1;

// Hoe lang de fade-in van een nieuwe banner duurt (in milliseconden)
const FADE_DUUR = 1200;

// Het midden van het scherm: daar staat het richtpunt (#49)
const MIDDEN = new THREE.Vector2(0, 0);

// Maakt de banners klikbaar met een Raycaster
// camera + renderer: uit setup.js, banners: de groep uit createBanners()
export function setupBannerInteraction({ camera, renderer, banners }) {
  const raycaster = new THREE.Raycaster();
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
    return Boolean(jaar) && isUnlocked(jaar) && pauzeFase.value !== 'bezig' && !eindstandZichtbaar.value;
  }

  // Tijdens het verhaal mik je met het richtpunt, in de afsluiting met de vrije muis.
  function zoekJaar(event) {
    let punt = MIDDEN;
    if (afsluitingActief.value) {
      const vak = canvas.getBoundingClientRect();
      punt = new THREE.Vector2(
        ((event.clientX - vak.left) / vak.width) * 2 - 1,
        1 - ((event.clientY - vak.top) / vak.height) * 2
      );
    }
    raycaster.setFromCamera(punt, camera);
    const treffers = raycaster.intersectObjects(banners.children, false);

    // De eerste treffer is het dichtstbijzijnde object. Banners én kabels hebben userData.year.
    return treffers.length > 0 ? treffers[0].object.userData.year : null;
  }

  // Zet de gloed van elke banner juist: gekozen = fel, hover = zacht, net vrij = even oplichten
  function updateGloed() {
    for (const banner of bannerMeshes) {
      const jaar = banner.userData.year;
      let gloed = 0;
      if (!afsluitingActief.value && jaar === selectedYear.value) {
        gloed = GLOED_GEKOZEN;
      } else if (jaar === hoverJaar) {
        gloed = GLOED_HOVER;
      }

      // Komt de banner net vrij? Dan telt het oplichten ook mee
      const highlight = highlights.get(jaar) ?? 0;
      banner.material.emissiveIntensity = Math.max(gloed, highlight * GLOED_NIEUW);
    }
  }

  // Geen banner meer in het richtpunt
  function wisHover() {
    hoverJaar = null;
    canvas.style.cursor = '';
    richtpuntActief.value = false;
    updateGloed();
  }

  // Fade-in: de banner wordt in FADE_DUUR milliseconden helder en licht even op
  function fadeIn(jaar) {
    const banner = bannerMeshes.find((item) => item.userData.year === jaar);
    if (!banner) return;

    const start = performance.now();

    function stap(nu) {
      // Een lopende animatie mag een banner na de herstart niet weer oplichten.
      if (afsluitingActief.value || !isUnlocked(jaar)) return;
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

  // Rondkijken: staat het richtpunt op een klikbare banner? Dan licht die zacht op
  canvas.addEventListener('pointermove', (event) => {
    if (afsluitingActief.value) {
      if (!momentWijzigbaar.value) return;
      hoverJaar = zoekJaar(event);
      canvas.style.cursor = hoverJaar ? 'pointer' : '';
      updateGloed();
      return;
    }
    // Startscherm (#26) nog open of muis niet vast: de arena reageert niet
    if (!experienceStarted.value || !muisVast.value) {
      if (hoverJaar !== null) wisHover();
      return;
    }
    const jaar = zoekJaar(event);
    hoverJaar = isKlikbaar(jaar) ? jaar : null;
    richtpuntActief.value = hoverJaar !== null;
    updateGloed();
  });

  // Een klik kiest in de afsluiting één moment, tijdens het verhaal opent hij een jaar.
  canvas.addEventListener('pointerup', (event) => {
    if (afsluitingActief.value) {
      if (event.button === 0 && momentWijzigbaar.value) kiesMoment(zoekJaar(event));
      return;
    }
    if (!experienceStarted.value || !muisVast.value) return;

    const jaar = zoekJaar(event);
    if (isKlikbaar(jaar)) {
      selectYear(jaar);
      wisHover();
      // De muis blijft vast: SEE THE STATS is nu een knop in de arena (arenaButton.js)
    }
  });

  canvas.addEventListener('pointerleave', wisHover);
  watch(momentWijzigbaar, wisHover);

  // Zonder gekozen moment tonen we alle vrije jaren. Na de herstart is dat alleen 1991.
  watch([afsluitingActief, momentYear], ([afsluiting, jaar]) => {
    highlights.clear();
    wisHover();
    if (!afsluiting) banners.getObjectByName('moment-spotlight')?.removeFromParent();

    for (const banner of bannerMeshes) {
      const gekozen = banner.userData.year === jaar;
      const helder = jaar ? gekozen : isUnlocked(banner.userData.year);
      banner.material.color.setScalar(helder ? HELDER_VRIJ : HELDER_OP_SLOT);
      if (gekozen) belichtMoment(banner);
    }
  });

  // Muis weer vrij (Esc of na een keuze): geen hover meer
  watch(muisVast, (vast) => {
    if (!vast) wisHover();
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