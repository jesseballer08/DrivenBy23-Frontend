import { ref } from 'vue';
import { sluitPauzeAf } from './progress.js';

// Het jaar dat de bezoeker gekozen heeft (null = nog niets gekozen).
// De 3D-scène en de Vue-interface gebruiken allebei deze ene waarde,
// zo weten ze altijd van elkaar welk jaar open staat.
export const selectedYear = ref(null);

// Staan de stats van het gekozen jaar open? (#31)
// Eerst ziet de bezoeker het jaar en de titel, de stat pas na een klik.
export const statsOpen = ref(false);

// Kiest een jaar, bijvoorbeeld na een klik op een banner
export function selectYear(year) {
  // Een ander jaar: de stats gaan weer dicht en "I'M BACK." verdwijnt
  if (year !== selectedYear.value) {
    statsOpen.value = false;
    sluitPauzeAf();
  }
  selectedYear.value = year;
}

// Toont de stat van het gekozen jaar (knop "SEE THE STATS")
export function openStats() {
  statsOpen.value = true;
}