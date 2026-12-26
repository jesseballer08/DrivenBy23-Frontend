<script setup>
import { computed, onMounted, onUnmounted } from 'vue';
import { soundOn, toggleSound } from '../state/sound.js';
import {
  selectedYear,
  afsluitingActief,
  bannersInBeeld,
  eindstandZichtbaar,
  statsOpen,
  uitdagingBezig,
  uitdagingVoortgang,
  uitdagingMelding,
} from '../state/selection.js';
import { pauzeFase } from '../state/progress.js';
import { heeftGelopen, muisVast, richtpuntActief } from '../state/movement.js';
import {
  ziek,
  meterZichtbaar,
  meterPositie,
  meterZoneStart,
  meterZoneBreedte,
} from '../state/flu.js';
import { years } from '../data/years.js';
import { pause } from '../data/pause.js';
import { experienceStarted } from '../state/experience.js';
import StartScreen from './StartScreen.vue';
import MomentChoice from './MomentChoice.vue';

const inVerhaal = computed(() => experienceStarted.value && !afsluitingActief.value);

function handleSoundKey(event) {
  if (!experienceStarted.value || event.key.toLowerCase() !== 'm') return;
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if (event.target.isContentEditable || event.target.matches?.('input, textarea, select')) return;
  toggleSound();
}

onMounted(() => window.addEventListener('keydown', handleSoundKey));
onUnmounted(() => window.removeEventListener('keydown', handleSoundKey));

// Het eerste jaar: daar begint het verhaal
const eersteJaar = years[0].year;

// De opdracht van het gekozen jaar (#34), of null als dat jaar er geen heeft
const huidigeUitdaging = computed(
  () => years.find((item) => item.year === selectedYear.value)?.uitdaging ?? null
);
</script>

<template>
  <!-- Startscherm (#26): zichtbaar tot de bezoeker de arena betreedt -->
  <StartScreen v-if="!experienceStarted" />

  <Transition name="fade">
    <MomentChoice v-if="experienceStarted && bannersInBeeld" />
  </Transition>

  <button
    v-if="experienceStarted"
    type="button"
    class="sound"
    lang="en"
    aria-label="Sound"
    aria-keyshortcuts="M"
    :aria-pressed="soundOn"
    :title="soundOn ? 'Mute sound (M)' : 'Enable sound (M)'"
    @click="toggleSound"
  >
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
      <path
        :d="soundOn ? 'M15 9a4 4 0 0 1 0 6 M18 6a8 8 0 0 1 0 12' : 'M16 9l6 6m0-6-6 6'"
        fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
      />
    </svg>
    <span>Sound {{ soundOn ? 'on' : 'off' }}</span>
    <kbd>M</kbd>
  </button>

  <!-- Ziek zijn (#34, 1997): wazige, donkere randen; het midden blijft scherp -->
  <div v-if="experienceStarted && ziek > 0" class="ziek" :style="{ opacity: ziek }"></div>

  <!-- Besturing (#49): uitleg bovenaan in het midden -->
  <Transition name="fade" mode="out-in">
    <!-- Muis nog niet vast: eerst in de arena klikken -->
    <p v-if="inVerhaal && !muisVast" key="klik" class="besturing">
      CLICK THE ARENA TO LOOK AROUND
    </p>

    <!-- Muis vast, maar nog niet gelopen -->
    <p v-else-if="inVerhaal && !heeftGelopen" key="lopen" class="besturing">
      MOVE THE MOUSE TO LOOK · ARROW KEYS TO WALK · ESC TO FREE THE MOUSE · M FOR SOUND
    </p>
  </Transition>

  <!-- Richtpunt in het midden zolang de muis vast zit; rood als je op iets klikbaars mikt -->
  <div
    v-if="inVerhaal && muisVast"
    class="richtpunt"
    :class="{ actief: richtpuntActief }"
  ></div>

  <!-- Timing-meter (#34, 1997): klik als het witte streepje in het groen staat -->
  <Transition name="fade">
    <div v-if="experienceStarted && meterZichtbaar" class="meter">
      <p class="meter-tekst">CLICK IN THE GREEN!</p>
      <div class="meter-balk">
        <div
          class="meter-zone"
          :style="{ left: meterZoneStart * 100 + '%', width: meterZoneBreedte * 100 + '%' }"
        ></div>
        <div class="meter-streep" :style="{ left: meterPositie * 100 + '%' }"></div>
      </div>
    </div>
  </Transition>

  <!-- Onderaan staat altijd maar één ding, afhankelijk van waar de bezoeker is.
       Pas zichtbaar als het startscherm weg is. -->
  <Transition name="fade" mode="out-in">
    <template v-if="inVerhaal">
      <!-- Nog geen jaar gekozen -->
      <p v-if="selectedYear === null" key="begin" class="onderaan hint">
        CLICK THE {{ eersteJaar }} BANNER TO BEGIN
      </p>

      <!-- Tijdens de pauze (#33) -->
      <p v-else-if="pauzeFase === 'bezig'" key="pauze" class="onderaan hint">
        {{ pause.clickHint }}
      </p>

      <!-- Net na de pauze -->
      <p v-else-if="pauzeFase === 'terug'" key="terug" class="onderaan hint">
        {{ pause.nextHint }}
      </p>

      <p v-else-if="eindstandZichtbaar" key="eindstand" class="onderaan hint eindstand">
        {{ huidigeUitdaging.klaarTitel }} · {{ huidigeUitdaging.klaarTekst }}
      </p>

      <!-- Houd de teller bij de Flu Game zichtbaar terwijl je naar de ring kijkt. -->
      <p v-else-if="uitdagingBezig && selectedYear === 1997" key="flu" class="onderaan hint flu">
        {{ uitdagingVoortgang }}/{{ huidigeUitdaging.doel }} SHOTS MADE
        <span v-if="!meterZichtbaar && uitdagingVoortgang < huidigeUitdaging.doel">
          · {{ uitdagingMelding || huidigeUitdaging.hint }}
        </span>
      </p>

      <!-- Tijdens de opdracht van dit jaar (#34): de hint, of even een melding -->
      <p v-else-if="uitdagingBezig && huidigeUitdaging" key="uitdaging" class="onderaan hint">
        {{ uitdagingMelding || huidigeUitdaging.hint }}
      </p>

      <!-- Jaar gekozen, stats nog dicht: de knop hangt tussen de banners (arenaButton.js) -->
      <p v-else-if="!statsOpen" key="stats" class="onderaan hint">
        AIM AT SEE THE STATS BETWEEN THE BANNERS AND CLICK
      </p>

      <!-- Na de stat van 1993: de knop tussen de banners start de pauze -->
      <p
        v-else-if="selectedYear === pause.afterYear && pauzeFase === 'nog-niet'"
        key="volgende"
        class="onderaan hint"
      >
        AIM AT {{ pause.startButton }} BETWEEN THE BANNERS AND CLICK
      </p>
    </template>
  </Transition>
</template>

<style scoped>
/* Gedeelde plaats: onderaan in het midden */
.onderaan {
  position: absolute;
  z-index: 3;
  bottom: 1.5rem;
  left: 50%;
  transform: translateX(-50%);
  border-radius: 999px;
  font-family: Arial, sans-serif;
  font-weight: bold;
  letter-spacing: 0.05em;
  white-space: nowrap;
}

.hint {
  padding: 0.5rem 1rem;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
}

.flu,
.eindstand {
  max-width: 92vw;
  width: max-content;
  white-space: normal;
  text-align: center;
  line-height: 1.4;
  border-radius: 1rem;
}

.sound {
  position: absolute;
  z-index: 4;
  top: clamp(0.5rem, 3vh, 2rem);
  right: clamp(1rem, 2.5vw, 3rem);
  display: flex;
  align-items: center;
  gap: 0.55rem;
  min-height: 44px;
  padding: 0.5rem 0.75rem;
  background: #100e10e6;
  color: #fff;
  border: 1px solid #ffffff70;
  font: bold 0.75rem Arial, sans-serif;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  pointer-events: auto;
  cursor: pointer;
}

.sound kbd {
  padding: 0.15rem 0.3rem;
  border: 1px solid #ffffff80;
  font: inherit;
}

.sound:hover,
.sound:focus-visible {
  background: #ce1141;
  border-color: #fff;
}

@media (max-width: 899px) {
  .sound {
    top: 0.5rem;
  }

  .sound span {
    display: none;
  }
}

@media (max-height: 520px) {
  .sound {
    top: 0.35rem;
    min-height: 36px;
    padding: 0.35rem 0.5rem;
  }
}

/* Uitleg over de besturing (#49), bovenaan in het midden */
.besturing {
  position: absolute;
  z-index: 3;
  top: 1.5rem;
  left: 50%;
  transform: translateX(-50%);
  margin: 0;
  padding: 0.4rem 0.9rem;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-family: Arial, sans-serif;
  font-size: 0.85rem;
  font-weight: bold;
  letter-spacing: 0.08em;
  width: max-content;
  max-width: calc(100% - 24rem);
  text-align: center;
  line-height: 1.4;
}

@media (max-width: 899px) {
  .besturing {
    top: 0.5rem;
    max-width: calc(100% - 12rem);
    font-size: 0.75rem;
  }
}

@media (max-width: 520px) {
  .besturing {
    top: 3.75rem;
    max-width: 95%;
  }
}

/* Richtpunt (#49): een klein wit rondje in het midden van het scherm */
.richtpunt {
  position: absolute;
  z-index: 3;
  top: 50%;
  left: 50%;
  width: 10px;
  height: 10px;
  margin: -5px 0 0 -5px;
  border: 2px solid #fff;
  border-radius: 50%;
  box-shadow: 0 0 4px rgba(0, 0, 0, 0.8);
  transition: transform 0.15s ease, background 0.15s ease;
}

/* Op iets klikbaars: groter en Bulls-rood */
.richtpunt.actief {
  background: #ce1141;
  transform: scale(1.6);
}

/* Ziek zijn (#34, 1997): de randen worden wazig en groenig-donker, het midden blijft scherp */
.ziek {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: radial-gradient(circle at center, transparent 30%, rgba(25, 35, 0, 0.6) 100%);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  mask-image: radial-gradient(circle at center, transparent 22%, black 70%);
  -webkit-mask-image: radial-gradient(circle at center, transparent 22%, black 70%);
}

/* Timing-meter (#34, 1997): boven de hint onderaan */
.meter {
  position: absolute;
  z-index: 3;
  bottom: 5rem;
  left: 50%;
  transform: translateX(-50%);
  width: min(360px, 80vw);
  text-align: center;
  font-family: Arial, sans-serif;
  font-weight: bold;
  color: #fff;
}

.meter-tekst {
  margin: 0 0 0.4rem;
  font-size: 0.85rem;
  letter-spacing: 0.08em;
  text-shadow: 0 0 4px #000;
}

.meter-balk {
  position: relative;
  height: 22px;
  border: 2px solid #fff;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.6);
  overflow: hidden;
}

.meter-zone {
  position: absolute;
  top: 0;
  bottom: 0;
  background: #2ecc40;
}

.meter-streep {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 4px;
  margin-left: -2px;
  background: #fff;
  box-shadow: 0 0 6px #fff;
}

/* Zacht in- en uitfaden bij het wisselen */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>