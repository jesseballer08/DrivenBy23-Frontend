import { computed, ref } from 'vue';
import { years } from '../data/years.js';
import { experienceStarted } from './experience.js';
import { isUnlocked, pauzeFase, sluitPauzeAf, unlockedYears, unlockNextYear } from './progress.js';

// Het jaar dat de bezoeker gekozen heeft (null = nog niets gekozen).
// De 3D-scène en de Vue-interface gebruiken allebei deze ene waarde,
// zo weten ze altijd van elkaar welk jaar open staat.
export const selectedYear = ref(null);

// Staan de stats van het gekozen jaar open? (#31)
// Eerst ziet de bezoeker het jaar en de titel, de stat pas na een klik.
export const statsOpen = ref(false);

const laatsteJaar = years.at(-1);

// Na de scoreklok van 1998 blijft het verhaal op de laatste stat staan.
// Het persoonlijke moment is een aparte keuze voor het formulier "What drives you?".
export const afsluitingActief = computed(() => selectedYear.value === laatsteJaar.year && statsOpen.value);
// Pas als de camera stilstaat kan de bezoeker een banner kiezen.
export const bannersInBeeld = ref(false);
export const momentYear = ref(null);

// Pas na bevestiging van de API mogen beide schermen deze boodschap tonen.
export const savedMessage = ref(null);

export const guestMessage = ref(null);
export const sending = ref(false);

// De banner mag veranderen zolang de bezoeker zijn eigen zin nog schrijft.
export const momentWijzigbaar = computed(() =>
  bannersInBeeld.value && !sending.value && !savedMessage.value && !guestMessage.value
);

export function kiesMoment(year) {
  if (!momentWijzigbaar.value) return;
  if (years.some((item) => item.year === year)) {
    momentYear.value = year;
  }
}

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

// Hoeveel punten de volgende treffer waard is bij een reeks (1993: +2, +3, +4...).
// null = deze opdracht heeft geen reeks.
export const uitdagingReeks = ref(null);

// Tijdens de eindstand (87-86) mag een klik het winnende schot niet meer annuleren.
export const eindstandZichtbaar = computed(() =>
  selectedYear.value === laatsteJaar.year && uitdagingVoortgang.value === laatsteJaar.uitdaging.doel
);

// Zet alles van een opdracht terug naar het begin
function wisUitdaging() {
  uitdagingMelding.value = '';
  uitdagingVoortgang.value = 0;
  uitdagingKlok.value = null;
  uitdagingReeks.value = null;
}

// Alleen de voortgang van deze ronde wissen. De berichten op de tribune blijven bestaan.
export function terugNaarStart() {
  if (!bannersInBeeld.value || sending.value) return;

  bannersInBeeld.value = false;
  guestMessage.value = null;
  savedMessage.value = null;
  momentYear.value = null;
  selectedYear.value = null;
  statsOpen.value = false;
  uitdagingBezig.value = false;
  wisUitdaging();
  pauzeFase.value = 'nog-niet';
  unlockedYears.value = [years[0].year];
  experienceStarted.value = false;
}

// Kiest een jaar, bijvoorbeeld na een klik op een banner
export function selectYear(year) {
  if (!isUnlocked(year) || eindstandZichtbaar.value || afsluitingActief.value) return;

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
  if (selectedYear.value === null || afsluitingActief.value) return;
  const jaar = years.find((item) => item.year === selectedYear.value);
  if (jaar?.uitdaging) {
    wisUitdaging();
    uitdagingBezig.value = true;
  } else {
    toonStat();
  }
}

// De opdracht is gelukt: nu verschijnt de stat
export function voltooiUitdaging() {
  if (!uitdagingBezig.value) return;
  uitdagingBezig.value = false;
  wisUitdaging();
  toonStat();
}

// De volgende banner komt pas vrij bij de stat. Na 1993 wacht hij op de pauze.
function toonStat() {
  statsOpen.value = true;
  unlockNextYear(selectedYear.value);
}