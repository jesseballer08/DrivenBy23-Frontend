<script setup>
import { computed } from 'vue';
import { years } from '../data/years.js';
import {
  guestMessage,
  kiesMoment,
  momentWijzigbaar,
  momentYear,
  savedMessage,
  sending,
  terugNaarStart,
} from '../state/selection.js';
import { shownMessage } from '../state/audience.js';
import CrowdMessages from './CrowdMessages.vue';

const laatsteJaar = years.at(-1);
const moment = computed(() => years.find((item) => item.year === (shownMessage.value?.year ?? momentYear.value)));
</script>

<template>
  <section class="afsluiting" :class="{ gekozen: moment, lezen: shownMessage }" aria-labelledby="moment-vraag" lang="en">
    <button class="terug" type="button" :disabled="sending" @click="terugNaarStart">
      <span aria-hidden="true">←</span> Back to start
    </button>
    <header aria-live="polite">
      <p v-if="guestMessage">From the stands</p>
      <p v-else-if="savedMessage">Message saved</p>
      <p v-else-if="moment">Your moment</p>
      <p v-else>{{ laatsteJaar.year }} · {{ laatsteJaar.stat.value }} {{ laatsteJaar.stat.labelEn }}</p>
      <h2 id="moment-vraag" v-if="moment"><span>{{ moment.year }}</span> {{ moment.bannerTitle }}</h2>
      <h2 id="moment-vraag" v-else>Which moment stayed with <span>you?</span></h2>
    </header>

    <div v-if="!shownMessage" class="keuze">
      <p v-if="!moment">Click a banner or choose a year</p>
      <div class="jaren" role="group" aria-label="Choose your banner">
        <button
          v-for="jaar in years"
          :key="jaar.year"
          type="button"
          :aria-label="jaar.year + ' ' + jaar.bannerTitle"
          :aria-pressed="momentYear === jaar.year"
          :disabled="!momentWijzigbaar"
          @click="kiesMoment(jaar.year)"
        >
          {{ jaar.year }}
        </button>
      </div>
    </div>
    <CrowdMessages v-if="moment" />
  </section>
</template>

<style scoped>
.afsluiting {
  position: absolute;
  z-index: 3;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: clamp(1rem, 6vh, 4.5rem) 1rem;
  background: linear-gradient(#000 0%, transparent 36%, transparent 64%, #000 100%);
  color: #fff;
  text-align: center;
  text-transform: uppercase;
  font-family: Arial, sans-serif;
}

p {
  font-size: clamp(0.65rem, 1.4vh, 0.9rem);
  font-weight: bold;
  letter-spacing: 0.16em;
  text-shadow: 0 1px 5px #000;
}

h2 {
  margin-top: 0.2em;
  font: normal min(7vw, 7vh) / 1.1 Impact, "Arial Black", sans-serif;
  text-shadow: 0 2px 12px #000;
}

h2 span {
  color: #ed2452;
}

.afsluiting.gekozen {
  padding-block: clamp(0.75rem, 5vh, 3.5rem) clamp(0.5rem, 3vh, 2rem);
}

.afsluiting.lezen {
  padding-top: 3vh;
  background: linear-gradient(#000c, transparent 22%, transparent 73%, #000 100%);
}

.lezen h2 {
  font-size: min(8vw, 6vh);
}

@media (max-aspect-ratio: 3/4) {
  .afsluiting.lezen {
    background: linear-gradient(#000c, transparent 30%, transparent 60%, #000d 82%, #000);
  }
}

@media (max-height: 520px) {
  .afsluiting.gekozen {
    padding-block: 1.5vh;
  }
}

.jaren {
  display: flex;
  gap: clamp(0.25rem, 1vw, 1rem);
  margin-top: 1rem;
}

button {
  pointer-events: auto;
  cursor: pointer;
  min-height: 44px;
  padding: 0.65rem 0;
  width: min(13.5vw, 5rem);
  background: #100e10;
  border: 1px solid #ffffff70;
  color: #fff;
  font: bold clamp(0.8rem, 1.5vw, 1rem) Arial, sans-serif;
}

button:hover:enabled,
button:focus-visible,
button[aria-pressed="true"] {
  background: #ce1141;
  border-color: #fff;
}

.gekozen .keuze {
  margin-bottom: auto;
}

.gekozen .jaren {
  display: flex;
  margin-top: clamp(0.35rem, 1.8vh, 1.25rem);
}

.gekozen .jaren button {
  width: min(13.5vw, 4rem);
  min-height: clamp(32px, 5vh, 44px);
  padding: 0.35rem 0;
  font-size: 0.8rem;
}

@media (max-aspect-ratio: 3/4) {
  .afsluiting {
    padding-block: 15vh;
  }

  h2 {
    font-size: 10vw;
  }

  .jaren {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
  }

  button {
    width: 100%;
  }
}

.terug {
  position: absolute;
  top: clamp(0.5rem, 3vh, 2rem);
  left: clamp(1rem, 2.5vw, 3rem);
  width: auto;
  padding: 0.6rem 0.9rem;
  font-size: 0.75rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.terug span {
  margin-right: 0.35rem;
  font-size: 1rem;
}

.terug:disabled {
  opacity: 0.6;
  cursor: wait;
}

/* Laat links en rechts evenveel ruimte zodat de titel in het midden blijft. */
header {
  max-width: calc(100% - 22rem);
}

@media (max-width: 899px) and (min-height: 521px), (max-width: 519px) {
  header {
    max-width: 100%;
  }

  .terug {
    top: 0.5rem;
  }

  .afsluiting,
  .afsluiting.gekozen {
    padding-top: 4rem;
  }
}
@media (min-width: 520px) and (max-height: 520px) {
  header {
    max-width: calc(100% - 18rem);
  }

  .terug {
    top: 0.35rem;
    min-height: 36px;
    padding: 0.35rem 0.5rem;
    font-size: 0.67rem;
  }
}
</style>
