import { ref } from 'vue';
import { years } from '../data/years.js';
import { sluitPauzeAf } from './progress.js';

// Het jaar dat de bezoeker gekozen heeft (null = nog niets gekozen).
// De 3D-scène en de Vue-interface gebruiken allebei deze ene waarde,
// zo weten ze altijd van elkaar welk jaar open staat.
export const selectedYear = ref(null);

// Staan de stats van het gekozen jaar open? (#31)
// Eerst ziet de bezoeker het jaar en de titel, de stat pas na een klik.
export const statsOpen = ref(false);

// Is de bezoeker bezig met de opdracht van dit jaar? (#34)
// Pas als de opdracht gelukt is, gaat de stat open.
export const uitdagingBezig = ref(false);

// Korte melding tijdens een opdracht, bijvoorbeeld bij een verkeerde keuze (#34).
// Leeg = de gewone hint tonen.
export const uitdagingMelding = ref('');

// Hoeveel er al gelukt is tijdens een opdracht met een doel (bijvoorbeeld 3 van de 6 driepunters)
export const uitdagingVoortgang = ref(0);

// Hoeveel seconden er nog op de klok staan (null = deze opdracht heeft geen klok)
export const uitdagingKlok = ref(null);

// Zet alles van een opdracht terug naar het begin
function wisUitdaging() {
  uitdagingMelding.value = '';
  uitdagingVoortgang.value = 0;
  uitdagingKlok.value = null;
}

// Kiest een jaar, bijvoorbeeld na een klik op een banner
export function selectYear(year) {
  // Een ander jaar: de stats gaan weer dicht, een lopende opdracht stopt en "I'M BACK." verdwijnt
  if (year !== selectedYear.value) {
    statsOpen.value = false;
    uitdagingBezig.value = false;
    wisUitdaging();
    sluitPauzeAf();
  }
  selectedYear.value = year;
}

// Knop "SEE THE STATS": heeft het jaar een opdracht, dan start die eerst.
// Anders verschijnt de stat meteen.
export function openStats() {
  const jaar = years.find((item) => item.year === selectedYear.value);
  if (jaar?.uitdaging) {
    wisUitdaging();
    uitdagingBezig.value = true;
  } else {
    statsOpen.value = true;
  }
}

// De opdracht is gelukt: nu verschijnt de stat
export function voltooiUitdaging() {
  uitdagingBezig.value = false;
  wisUitdaging();
  statsOpen.value = true;
}