<script setup>
import { selectedYear, statsOpen, openStats } from '../state/selection.js';
import { pauzeFase, startPauze } from '../state/progress.js';
import { years } from '../data/years.js';
import { pause } from '../data/pause.js';
import { experienceStarted } from '../state/experience.js';
import StartScreen from './StartScreen.vue';

// Het eerste jaar: daar begint het verhaal
const eersteJaar = years[0].year;
</script>

<template>
  <!-- Startscherm (#26): zichtbaar tot de bezoeker de arena betreedt -->
  <StartScreen v-if="!experienceStarted" />

  <!-- Onderaan staat altijd maar één ding, afhankelijk van waar de bezoeker is.
       Pas zichtbaar als het startscherm weg is. -->
  <Transition name="fade" mode="out-in">
    <template v-if="experienceStarted">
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

      <!-- Jaar gekozen, stats nog dicht -->
      <button
        v-else-if="!statsOpen"
        key="stats"
        type="button"
        class="onderaan knop"
        @click="openStats"
      >
        SEE THE STATS
      </button>

      <!-- Na de stat van 1993: de pauze starten -->
      <button
        v-else-if="selectedYear === pause.afterYear && pauzeFase === 'nog-niet'"
        key="volgende"
        type="button"
        class="onderaan knop"
        @click="startPauze"
      >
        {{ pause.startButton }}
      </button>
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

/* Knoppen in Bulls-rood. #app laat klikken door naar de 3D-scène, de knoppen zelf niet. */
.knop {
  padding: 0.75rem 1.75rem;
  border: 2px solid #fff;
  background: #ce1141;
  color: #fff;
  font-size: 1rem;
  cursor: pointer;
  pointer-events: auto;
  box-shadow: 0 0.25rem 1rem rgba(0, 0, 0, 0.5);
}

.knop:hover {
  background: #a50d34;
}

.knop:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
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