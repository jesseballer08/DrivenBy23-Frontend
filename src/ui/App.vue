<script setup>
import { selectedYear, statsOpen, openStats } from '../state/selection.js';
import { years } from '../data/years.js';
import { experienceStarted } from '../state/experience.js';
import StartScreen from './StartScreen.vue';

// Het eerste jaar: daar begint het verhaal
const eersteJaar = years[0].year;
</script>

<template>
  <StartScreen v-if="!experienceStarted" />

  <!-- Korte uitleg zolang er nog geen jaar gekozen is.
       De inhoud van een jaar verschijnt op de schermen in de arena (#17). -->
  <Transition name="fade">
    <p v-if="selectedYear === null" class="hint">
      CLICK THE {{ eersteJaar }} BANNER TO BEGIN
    </p>

    <button
      v-else-if="!statsOpen"
      key="stats"
      type="button"
      class="onderaan stats-knop"
      @click="openStats"
    >
      SEE THE STATS
    </button>
  </Transition>
</template>

<style scoped>
/* Gedeelde plaats: onderaan in het midden */
.onderaan {
  position: absolute;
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

/* De knop in Bulls-rood. #app laat klikken door naar de 3D-scène, de knop zelf niet. */
.stats-knop {
  padding: 0.75rem 1.75rem;
  border: 2px solid #fff;
  background: #ce1141;
  color: #fff;
  font-size: 1rem;
  cursor: pointer;
  pointer-events: auto;
  box-shadow: 0 0.25rem 1rem rgba(0, 0, 0, 0.5);
}

.stats-knop:hover {
  background: #a50d34;
}

.stats-knop:focus-visible {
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