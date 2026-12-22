import { ref } from 'vue';
import { years } from '../data/years.js';

// Na dit jaar volgt de pauze in Jordans carrière (#33).
// Het volgende jaar komt dan niet vanzelf vrij, maar pas na de pauze.
export const PAUZE_NA_JAAR = 1993;

// De jaren die de bezoeker al kan openen. Bij de start is dat alleen het eerste jaar.
export const unlockedYears = ref([years[0].year]);

// Kan de bezoeker dit jaar al openen?
export function isUnlocked(year) {
  return unlockedYears.value.includes(year);
}

// Geeft één jaar vrij (de pauze van #33 gebruikt dit straks voor 1996)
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