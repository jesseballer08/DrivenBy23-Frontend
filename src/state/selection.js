import { ref } from 'vue';

// Het jaar dat de bezoeker gekozen heeft (null = nog niets gekozen).
// De 3D-scène en de Vue-interface gebruiken allebei deze ene waarde,
// zo weten ze altijd van elkaar welk jaar open staat.
export const selectedYear = ref(null);

// Kiest een jaar, bijvoorbeeld na een klik op een banner
export function selectYear(year) {
  selectedYear.value = year;
}