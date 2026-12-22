import { ref } from 'vue';

// Gedeelde toestand van de first-person besturing (#49)

// Heeft de bezoeker al gelopen met de pijltjestoetsen? Zolang niet, toont App.vue uitleg.
export const heeftGelopen = ref(false);

// Zit de muis vast in de arena (cursor weg, muis bewegen = rondkijken)?
export const muisVast = ref(false);

// Staat het richtpunt op iets klikbaars (een banner, of de 45 tijdens de pauze)?
export const richtpuntActief = ref(false);

export function markeerGelopen() {
  heeftGelopen.value = true;
}