<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { guestMessage, momentYear, savedMessage, sending } from '../state/selection.js';
import { messageCount, randomMessage, shownMessage } from '../state/audience.js';
import MessageForm from './MessageForm.vue';

const reading = ref(false);
const notice = ref('');
let request;

onBeforeUnmount(() => request?.abort());

async function readAnother() {
  if (reading.value || sending.value) return;
  request = new AbortController();
  reading.value = true;
  notice.value = '';
  try {
    const message = await randomMessage(request.signal);
    if (request.signal.aborted) return;
    if (message) {
      guestMessage.value = message;
    } else {
      notice.value = 'No other messages yet. Check back later.';
    }
  } catch {
    if (request.signal.aborted) return;
    notice.value = 'Could not load a message. Please try again.';
  } finally {
    reading.value = false;
  }
}

function goBack() {
  guestMessage.value = null;
  notice.value = '';
}
</script>

<template>
  <div class="crowd">
    <!-- Het formulier blijft gemonteerd zodat de eigen zin niet verloren gaat. -->
    <MessageForm
      v-if="!savedMessage"
      v-show="!guestMessage"
      :year="momentYear"
      :reading="reading"
      @submit-message="notice = ''"
    />

    <p v-if="shownMessage" class="message" role="status">{{ shownMessage.text }}</p>

    <p v-if="notice" role="status" class="notice">{{ notice }}</p>
    <p v-else-if="shownMessage" class="count">
      <span class="light" :class="{ fan: guestMessage }">
        {{ guestMessage ? 'Fan light' : 'Your light is on' }}
      </span>
      <span v-if="messageCount">{{ messageCount }} {{ messageCount === 1 ? 'message' : 'messages' }} in the stands</span>
    </p>

    <div class="actions">
      <button v-if="reading" type="button" @click="request.abort()">Cancel</button>
      <button v-else-if="guestMessage" type="button" @click="goBack">
        {{ savedMessage ? 'My message' : 'Back to writing' }}
      </button>
      <button
        type="button"
        :disabled="sending || reading"
        :class="shownMessage ? 'primary' : 'link'"
        @click="readAnother"
      >
        {{ reading ? 'Loading…' : guestMessage ? 'Read another' : 'Read a fan message' }}
        <span aria-hidden="true">→</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.crowd {
  width: min(100%, 38rem);
  pointer-events: auto;
  text-shadow: 0 1px 5px #000;
}

.message,
.notice {
  font-size: clamp(0.82rem, 2vh, 1rem);
  font-weight: bold;
  line-height: 1.35;
  text-transform: none;
  overflow-wrap: anywhere;
}

.message {
  margin-bottom: 0.6rem;
}

.notice {
  color: #ffccd7;
}

.count,
.actions {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.4rem 1rem;
}

.count {
  font-size: clamp(0.65rem, 1.5vh, 0.85rem);
  font-weight: bold;
  letter-spacing: 0.1em;
}

.light {
  color: #ffdc92;
}

.light::before {
  content: '';
  display: inline-block;
  margin-right: 0.55rem;
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 50%;
  background: #ffe6a4;
  box-shadow: 0 0 10px #ffae38;
}

.light.fan {
  color: #b6ecff;
}

.light.fan::before {
  background: #d3f5ff;
  box-shadow: 0 0 10px #52cdff;
}

.actions {
  margin-top: 0.6rem;
}

button {
  background: #100e10;
  border: 1px solid #ffffff90;
  color: #fff;
  padding: 0.6rem 1.15rem;
  min-height: 44px;
  font: bold clamp(0.72rem, 1.6vh, 0.95rem) Arial, sans-serif;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}

.primary {
  background: #ce1141;
  border-color: #ce1141;
}

.link {
  min-height: 34px;
  background: transparent;
  border: 0;
  text-decoration: underline;
  text-underline-offset: 0.28em;
}

button:hover,
button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

button:disabled {
  cursor: wait;
  opacity: 0.75;
}

@media (max-height: 520px) {
  .actions {
    margin-top: 0.2rem;
  }

  .actions button {
    min-height: 34px;
    padding-block: 0.35rem;
  }
}

@media (min-width: 800px), (max-height: 520px) {
  /* Op grote schermen leest de bezoeker rechtstreeks van het scorebord. */
  .message {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}

@media (max-width: 480px), (max-height: 520px) {
  button {
    padding-inline: 0.65rem;
  }

  .actions {
    gap: 0.4rem;
  }
}
</style>
