import { ref } from 'vue';
import { years } from '../data/years.js';
import { pause } from '../data/pause.js';

// Na dit jaar volgt de pauze in Jordans carrière (#33).
// Het volgende jaar komt dan niet vanzelf vrij, maar pas na de pauze.
export const PAUZE_NA_JAAR = pause.afterYear;

// De jaren die de bezoeker al kan openen. Bij de start is dat alleen het eerste jaar.
export const unlockedYears = ref([years[0].year]);

// Waar de bezoeker staat in de pauze:
// 'nog-niet' → 'bezig' (licht gedimd, 45 op het veld) → 'terug' ("I'M BACK.") → 'klaar'
export const pauzeFase = ref('nog-niet');

// Kan de bezoeker dit jaar al openen?
export function isUnlocked(year) {
  return unlockedYears.value.includes(year);
}

// Geeft één jaar vrij
export function unlockYear(year) {
  if (!isUnlocked(year)) {
    // Een nieuwe lijst maken, zodat Vue (en de banners) de verandering opmerken
    unlockedYears.value = [...unlockedYears.value, year];
  }
}

// Geeft het jaar na dit jaar vrij, behalve na de pauze
export function unlockNextYear(year) {
  if (year === PAUZE_NA_JAAR) return;

  const index = years.findIndex((item) => item.year === year);
  const volgende = years[index + 1];
  if (volgende) {
    unlockYear(volgende.year);
  }
}

// Start de pauze (knop "WHAT HAPPENED NEXT?")
export function startPauze() {
  if (pauzeFase.value === 'nog-niet') {
    pauzeFase.value = 'bezig';
  }
}

// Beëindigt de pauze (klik op de 45): Jordan is terug en het volgende jaar komt vrij
export function eindigPauze() {
  if (pauzeFase.value !== 'bezig') return;
  pauzeFase.value = 'terug';
  unlockYear(pause.nextYear);
}

// Sluit de pauze helemaal af, zodra de bezoeker een ander jaar kiest
export function sluitPauzeAf() {
  if (pauzeFase.value === 'terug') {
    pauzeFase.value = 'klaar';
  }
}