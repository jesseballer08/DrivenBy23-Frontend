import { ref } from 'vue';

// Toestand van de Flu Game (#34, 1997), gedeeld tussen de 3D-scène en App.vue

// Hoe ziek de bezoeker is: 0 = gezond, 1 = helemaal ziek (wazige randen, zwaaiend beeld)
export const ziek = ref(0);

// De timing-meter onderaan in beeld
export const meterZichtbaar = ref(false);
export const meterPositie = ref(0); // waar het streepje staat: 0 = links, 1 = rechts
export const meterZoneStart = ref(0.4); // waar het groene stuk begint (0 tot 1)
export const meterZoneBreedte = ref(0.2); // hoe breed het groene stuk is (0 tot 1)