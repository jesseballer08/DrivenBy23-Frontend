import { ref } from 'vue';

export const experienceStarted = ref(false);
export const arenaLoadStatus = ref('loading');
export const arenaLoadError = ref('');

let retryArenaLoad = null;

export function setArenaRetryHandler(handler) {
  retryArenaLoad = handler;
}

export function retryLoadingArena() {
  if (retryArenaLoad) {
    retryArenaLoad();
  }
}

export function startExperience() {
  experienceStarted.value = true;
}
