<script setup>
import { selectedYear } from '../state/selection.js';
</script>

<template>
  <!-- Korte uitleg zolang er nog geen jaar gekozen is.
       De inhoud van een jaar komt later op de schermen in de arena (#17). -->
  <Transition name="fade">
    <p v-if="selectedYear === null" class="hint">
      Klik op een kampioensbanner om een jaar te openen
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