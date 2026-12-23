import * as THREE from 'three';
import { computed, watch } from 'vue';
import {
  selectedYear,
  statsOpen,
  uitdagingBezig,
  afsluitingActief,
  eindstandZichtbaar,
  openStats,
} from '../state/selection.js';
import { pauzeFase, startPauze } from '../state/progress.js';
import { pause } from '../data/pause.js';
import { experienceStarted } from '../state/experience.js';
import { muisVast, richtpuntActief } from '../state/movement.js';

// Een knop in de 3D-arena, in de opening tussen de banners van 1993 en 1996.
// Je klikt hem aan met het richtpunt, zodat de muis vast kan blijven.
// Hij toont SEE THE STATS (stats openen) of WHAT HAPPENED NEXT? (de pauze starten),
// en is onzichtbaar als er niets te klikken valt.

const KNOP_BREEDTE = 5.2; // meter
const KNOP_HOOGTE = 1.5;
const KNOP_POSITIE = new THREE.Vector3(14.1, 12.65, 0); // net voor de rand, op de hoogte van de banners
const PULS = 0.03; // de knop wordt zacht groter en kleiner, zodat hij opvalt

// Canvas in dezelfde verhouding als de knop
const CANVAS_BREEDTE = 1024;
const CANVAS_HOOGTE = Math.round(CANVAS_BREEDTE * (KNOP_HOOGTE / KNOP_BREEDTE));

const ROOD = '#ce1141';
const ROOD_FEL = '#f0245a';
const WIT = '#ffffff';
const MIDDEN = new THREE.Vector2(0, 0); // het richtpunt staat in het midden van het scherm

// Welke knop hoort er nu? Dezelfde volgorde als de hints onderaan in App.vue.
// Geeft { tekst, actie } terug, of null als er geen knop moet zijn.
const huidigeKnop = computed(() => {
  if (!experienceStarted.value || afsluitingActief.value || eindstandZichtbaar.value) return null;
  if (selectedYear.value === null) return null;
  if (pauzeFase.value === 'bezig' || pauzeFase.value === 'terug') return null;
  if (uitdagingBezig.value) return null;
  if (!statsOpen.value) return { tekst: 'SEE THE STATS', actie: openStats };
  if (selectedYear.value === pause.afterYear && pauzeFase.value === 'nog-niet') {
    return { tekst: pause.startButton, actie: startPauze };
  }
  return null;
});

// Tekent de knop: rode afgeronde rechthoek, witte rand en witte tekst (feller als je erop mikt)
function tekenKnop(canvas, tekst, gericht) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const rand = 14;

  ctx.clearRect(0, 0, width, height);

  ctx.beginPath();
  ctx.roundRect(rand / 2, rand / 2, width - rand, height - rand, height / 2);
  ctx.fillStyle = gericht ? ROOD_FEL : ROOD;
  ctx.fill();
  ctx.lineWidth = rand;
  ctx.strokeStyle = WIT;
  ctx.stroke();

  // Zo groot mogelijk, maar binnen de knop
  let grootte = 130;
  ctx.font = `bold ${grootte}px Arial, sans-serif`;
  while (ctx.measureText(tekst).width > width - 140 && grootte > 40) {
    grootte -= 4;
    ctx.font = `bold ${grootte}px Arial, sans-serif`;
  }
  ctx.fillStyle = WIT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tekst, width / 2, height / 2 + 4);
}

export function setupArenaButton({ scene, camera, renderer }) {
  const canvas = renderer.domElement;
  const raycaster = new THREE.Raycaster();

  const knopCanvas = document.createElement('canvas');
  knopCanvas.width = CANVAS_BREEDTE;
  knopCanvas.height = CANVAS_HOOGTE;
  const texture = new THREE.CanvasTexture(knopCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  // MeshBasicMaterial: de knop geeft zelf licht, dus hij blijft leesbaar als het licht dimt
  const knop = new THREE.Mesh(
    new THREE.PlaneGeometry(KNOP_BREEDTE, KNOP_HOOGTE),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false })
  );
  knop.position.copy(KNOP_POSITIE);
  knop.rotation.y = -Math.PI / 2; // de voorkant kijkt naar het veld
  knop.name = 'arena-knop';
  knop.visible = false;
  scene.add(knop);

  let gericht = false; // staat het richtpunt op de knop?
  let lusId = null;

  // Tekent de knop opnieuw met de juiste tekst en kleur
  function vernieuw() {
    if (!huidigeKnop.value) return;
    tekenKnop(knopCanvas, huidigeKnop.value.tekst, gericht);
    texture.needsUpdate = true;
  }

  // De knop pulseert zacht zolang hij zichtbaar is
  function lus(nu) {
    const schaal = 1 + Math.sin(nu / 300) * PULS;
    knop.scale.set(schaal, schaal, 1);
    lusId = requestAnimationFrame(lus);
  }

  // Tonen of verbergen als er een andere knop nodig is (of geen)
  watch(
    huidigeKnop,
    (nieuw) => {
      cancelAnimationFrame(lusId);
      if (gericht) richtpuntActief.value = false; // de knop verdwijnt onder het richtpunt
      gericht = false;
      knop.visible = Boolean(nieuw);
      if (nieuw) {
        vernieuw();
        lusId = requestAnimationFrame(lus);
      }
    },
    { immediate: true }
  );

  // Staat het richtpunt op de knop?
  function raaktKnop() {
    if (!knop.visible || !muisVast.value) return false;
    raycaster.setFromCamera(MIDDEN, camera);
    return raycaster.intersectObject(knop).length > 0;
  }

  // Rondkijken: de knop wordt feller en het richtpunt rood als je erop mikt
  canvas.addEventListener('pointermove', () => {
    const nu = raaktKnop();
    if (nu) richtpuntActief.value = true;
    if (nu !== gericht) {
      gericht = nu;
      vernieuw();
    }
  });

  // Klik met het richtpunt op de knop: stats openen of de pauze starten
  canvas.addEventListener('pointerup', (event) => {
    if (event.button !== 0 || !raaktKnop()) return;
    const actie = huidigeKnop.value.actie;
    richtpuntActief.value = false;
    actie();
  });
}