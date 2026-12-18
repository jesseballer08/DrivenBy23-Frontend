<script setup>
import { ref } from 'vue';

const count = ref(0);
</script>

<template>
  <button class="test-button" @click="count++">
    Klikken: {{ count }}
  </button>
</template>

<style scoped>
.test-button {
  margin: 1rem;
  padding: 0.75rem 1rem;
  border: 0;
  border-radius: 0.375rem;
  background: #fff;
  color: #111;
  cursor: pointer;
  font: inherit;
  pointer-events: auto;
}
</style>
