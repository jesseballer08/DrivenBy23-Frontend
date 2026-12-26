<script setup>
import { ref } from 'vue';
import { startSound } from '../state/sound.js';
import {
  arenaLoadError,
  arenaLoadStatus,
  experienceStarted,
  introFading,
  retryLoadingArena,
  startExperience,
} from '../state/experience.js';

const isLeaving = ref(false);

function enterArena() {
  if (isLeaving.value || !isArenaReady()) return;

  isLeaving.value = true;
  introFading.value = true;
  startSound();
  window.setTimeout(() => {
    startExperience();
  }, 500);
}

function isArenaReady() {
  return arenaLoadStatus.value === 'ready' || arenaLoadStatus.value === 'fallback';
}
</script>

<template>
  <Transition name="start-screen">
    <section
      v-if="!experienceStarted"
      class="start-screen"
      :class="{ 'is-leaving': isLeaving }"
      aria-label="Welkom bij Driven by 23"
    >
      <main class="intro">
        <p class="period">PERIODE <span>1991 — 1998</span></p>

        <h1>DRIVEN BY <span>23</span></h1>
        <p class="subtitle">Six championships. One legacy.</p>

        <div class="story">
          <p>
            Van zijn eerste kampioenschap tot zijn laatste worp als Chicago Bull.
            Ontdek het verhaal van Michael Jordan doorheen zes onvergetelijke kampioensjaren.
          </p>
          <p>
            Betreed de arena, ontdek de verhalen achter de banners en beleef de momenten
            die zijn carrière hebben gevormd.
          </p>
          <p>
            Aan het einde van deze reis is het jouw beurt. Kies het moment dat jou inspireert,
            laat jouw boodschap achter en neem je laatste shot.
          </p>
        </div>

        <p class="question">Wat drijft jou?</p>

        <p v-if="arenaLoadStatus === 'loading'" class="load-status" aria-live="polite">
          Arena wordt geladen...
        </p>
        <div v-else-if="arenaLoadStatus === 'fallback'" class="load-status fallback-status" aria-live="polite">
          <p>{{ arenaLoadError }}</p>
          <div class="fallback-actions">
            <button
              class="enter-button"
              type="button"
              :disabled="isLeaving"
              @click="enterArena"
            >
              BETREED DE ARENA <span aria-hidden="true">→</span>
            </button>
            <button type="button" class="retry-button" @click="retryLoadingArena">
              Probeer opnieuw
            </button>
          </div>
        </div>
        <button
          v-else-if="isArenaReady()"
          class="enter-button"
          type="button"
          :disabled="isLeaving"
          @click="enterArena"
        >
          BETREED DE ARENA <span aria-hidden="true">→</span>
        </button>
      </main>

      <div class="timeline-layer">
        <div class="timeline" aria-label="Kampioensjaren">
          <span v-for="(year, index) in ['1991', '1992', '1993', '1996', '1997', '1998']" :key="year">
            <i v-if="index > 0" aria-hidden="true"></i>
            {{ year }}
          </span>
        </div>
      </div>
    </section>
  </Transition>
</template>

<style scoped>
.start-screen {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow-x: clip;
  overflow-y: auto;
  background: transparent;
  color: #f5f5f5;
  font-family: Arial, Helvetica, sans-serif;
  pointer-events: auto;
}

.start-screen.is-leaving {
  pointer-events: none;
}

.start-screen.is-leaving .intro,
.start-screen.is-leaving .timeline-layer {
  opacity: 0;
  transition: opacity 500ms ease;
}

.intro {
  position: relative;
  z-index: 3;
  width: min(600px, calc(100% - 8rem));
  margin-left: clamp(3rem, 7vw, 8.5rem);
  padding: clamp(3rem, 7vh, 5.5rem) 0 3rem;
}

.period {
  margin-bottom: clamp(1.5rem, 3vh, 2.5rem);
  color: #b5b5b5;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  animation: intro-in 650ms 180ms both;
}

.period span {
  margin-left: 0.7rem;
  color: #f5f5f5;
}

h1 {
  max-width: 600px;
  font-family: Impact, "Arial Black", "Helvetica Neue", sans-serif;
  font-size: clamp(3.8rem, 7.5vw, 8.5rem);
  line-height: 0.82;
  letter-spacing: -0.035em;
  text-transform: uppercase;
  animation: intro-in 650ms 300ms both;
}

h1 span {
  color: #ce1141;
}

.subtitle {
  margin-top: clamp(1rem, 2vh, 1.5rem);
  color: #b5b5b5;
  font-size: clamp(1.05rem, 1.6vw, 1.35rem);
  font-weight: 700;
  letter-spacing: 0.06em;
  animation: intro-in 650ms 430ms both;
}

.story {
  max-width: 560px;
  margin-top: clamp(1.5rem, 3vh, 2.25rem);
  color: #b5b5b5;
  font-size: clamp(0.95rem, 1.25vw, 1.06rem);
  line-height: 1.65;
  animation: intro-in 650ms 520ms both;
}

.story p + p {
  margin-top: 0.75rem;
}

.question {
  margin-top: clamp(1.25rem, 2.5vh, 2rem);
  color: #f5f5f5;
  font-size: clamp(1.25rem, 2vw, 1.65rem);
  font-weight: 800;
  animation: intro-in 650ms 650ms both;
}

.enter-button,
.retry-button {
  border: 0;
  border-radius: 0;
  background: #ce1141;
  color: #fff;
  cursor: pointer;
  font-weight: 800;
  letter-spacing: 0.08em;
  animation: intro-in 650ms 720ms both;
}

.enter-button {
  min-width: 260px;
  min-height: 52px;
  margin-top: clamp(1rem, 2vh, 1.5rem);
  padding: 0.85rem 1.25rem;
  font-size: 0.88rem;
  transition: background-color 180ms ease;
}

.enter-button span {
  display: inline-block;
  margin-left: 0.75rem;
  transition: transform 180ms ease;
}

.enter-button:hover {
  background: #650d20;
}

.enter-button:hover span {
  transform: translateX(4px);
}

.enter-button:focus-visible,
.retry-button:focus-visible {
  outline: 3px solid #f5f5f5;
  outline-offset: 4px;
}

.enter-button:disabled {
  cursor: default;
  opacity: 0.7;
}

.load-status {
  min-height: 52px;
  margin-top: clamp(1rem, 2vh, 1.5rem);
  color: #b5b5b5;
  font-size: 0.88rem;
  animation: intro-in 650ms 720ms both;
}

.fallback-status {
  max-width: 560px;
  color: #d7d7d7;
}

.retry-button {
  margin-top: 0.6rem;
  padding: 0.7rem 1rem;
  background: transparent;
  border: 1px solid #ce1141;
  animation: none;
}

.fallback-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.fallback-actions .enter-button {
  margin-top: 0;
  animation: none;
}

.timeline-layer {
  position: relative;
  z-index: 3;
  margin: auto clamp(2rem, 5vw, 6rem) clamp(1.5rem, 4vh, 3rem) clamp(3rem, 7vw, 8.5rem);
}

.timeline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #b5b5b5;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  animation: intro-in 650ms 760ms both;
}

.timeline span {
  display: flex;
  flex: 1;
  align-items: center;
}

/* Alleen de vijf jaren met een verbindingslijn verdelen de vrije ruimte. */
.timeline span:first-child {
  flex: none;
}

.timeline i {
  display: block;
  flex: 1;
  height: 1px;
  margin: 0 0.8rem;
  background: linear-gradient(90deg, #650d20, #ce1141);
}

@keyframes intro-in {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 768px) {
  .intro {
    width: calc(62% - 1.5rem);
    margin-left: 1.5rem;
    padding-top: 2.5rem;
    padding-bottom: 1.5rem;
  }

  h1 {
    max-width: 100%;
    font-size: clamp(3.5rem, 18vw, 6.5rem);
  }

  .story {
    max-width: 100%;
  }

  .enter-button {
    min-width: 0;
    width: 100%;
  }

  .timeline-layer {
    margin: 1.5rem 1.5rem 1.25rem;
  }

  .timeline i {
    margin: 0 min(1.25vw, 0.35rem);
  }
}

@media (min-width: 769px) and (max-width: 1100px) {
  .intro {
    width: 47vw;
  }
}

@media (max-height: 700px) and (min-width: 769px) {
  .intro {
    padding-top: 2.25rem;
    padding-bottom: 2.25rem;
  }

  .period {
    margin-bottom: 1.25rem;
  }

  .story {
    margin-top: 1.25rem;
  }

  .story p + p {
    margin-top: 0.45rem;
  }

  .question {
    margin-top: 1rem;
  }

  .enter-button,
  .load-status {
    margin-top: 0.75rem;
  }

  .timeline-layer {
    margin: 0 clamp(3rem, 7vw, 8.5rem) 1.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .start-screen,
  .enter-button,
  .enter-button span,
  .period,
  h1,
  .subtitle,
  .story,
  .question,
  .timeline,
  .load-status {
    animation: none;
    transition: none;
  }

  .start-screen.is-leaving .intro,
  .start-screen.is-leaving .timeline-layer {
    transition: none;
  }
}
</style>
