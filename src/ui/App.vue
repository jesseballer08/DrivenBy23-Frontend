<script setup>
import { selectedYear } from '../state/selection.js';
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
  </Transition>
</template>

<style scoped>
.hint {
  position: absolute;
  bottom: 1.5rem;
  left: 50%;
  transform: translateX(-50%);
  padding: 0.5rem 1rem;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-family: Arial, sans-serif;
  font-weight: bold;
  letter-spacing: 0.05em;
  white-space: nowrap;
}

/* Zacht uitfaden zodra de bezoeker een banner kiest */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>