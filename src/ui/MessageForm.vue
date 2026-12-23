<script setup>
import { ref } from 'vue';
import { savedMessage } from '../state/selection.js';

const props = defineProps({ year: { type: Number, required: true } });
const API_URL = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
const MAX_LENGTH = 140;
const text = ref('');
const sending = ref(false);
const error = ref('');

async function sendMessage() {
  if (sending.value) return;
  const message = text.value.trim();
  if (!message) {
    error.value = 'Write a message before sending.';
    return;
  }
  if (!API_URL) {
    error.value = 'The message service is not configured.';
    return;
  }

  sending.value = true;
  error.value = '';
  try {
    const response = await fetch(API_URL + '/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: message, year: props.year }),
      // Een slapende Render-server heeft soms een minuut nodig om te starten.
      signal: AbortSignal.timeout(90000),
    });
    const result = await response.json().catch(() => null);
    const saved = result?.data?.message;

    // JSend geeft invoerfouten per veld en serverfouten in message.
    if (result?.status === 'fail') {
      error.value = Object.values(result.data ?? {}).join(' ') || 'Check your message and try again.';
    } else if (result?.status === 'error') {
      error.value = result.message || 'The server could not save your message.';
    } else if (
      response.ok && result?.status === 'success' &&
      saved?.year === props.year && typeof saved.text === 'string' && saved.text.trim()
    ) {
      savedMessage.value = saved;
    } else {
      error.value = 'Could not confirm that your message was saved. Please try again.';
    }
  } catch {
    error.value = 'Cannot reach the server. Check your connection and try again.';
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <form class="message-form" novalidate @submit.prevent="sendMessage">
    <div class="heading">
      <label for="message">What drives <span>you?</span></label>
      <span id="counter">{{ text.length }} / {{ MAX_LENGTH }}</span>
    </div>
    <div class="row">
      <input
        id="message"
        v-model="text"
        type="text"
        required
        :maxlength="MAX_LENGTH"
        placeholder="Write one sentence…"
        :readonly="sending"
        :aria-invalid="!!error && !text.trim()"
        aria-describedby="counter feedback"
        @input="error = ''"
      />
      <button type="submit" :disabled="sending">
        {{ sending ? 'Sending…' : 'Send' }} <span v-if="!sending" aria-hidden="true">→</span>
      </button>
    </div>
    <p id="feedback" role="status">{{ error }}</p>
  </form>
</template>

<style scoped>
.message-form {
  width: min(100%, 38rem);
  pointer-events: auto;
  text-align: left;
}

.heading,
.row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.6rem;
}

.heading {
  margin-bottom: 0.55rem;
  text-shadow: 0 2px 6px #000;
}

label {
  font: normal clamp(1.6rem, 4.5vh, 2.8rem) / 1 Impact, "Arial Black", sans-serif;
}

label span {
  color: #ff315e;
}

#counter {
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.row {
  align-items: stretch;
}

input,
button {
  border-radius: 0;
  min-height: 48px;
  padding: 0.75rem 1rem;
  color: #fff;
  font: 1rem Arial, sans-serif;
}

input {
  min-width: 0;
  flex: 1;
  background: #100e10;
  border: 1px solid #ffffff90;
}

input::placeholder {
  color: #bdb8bc;
}

button {
  border: 0;
  background: #ce1141;
  font-weight: bold;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}

button span {
  margin-left: 0.5rem;
}

button:hover {
  background: #ae1038;
}

button:disabled {
  cursor: wait;
}

:is(button, input):focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

#feedback {
  min-height: 1.8rem;
  padding-top: 0.5rem;
  text-transform: none;
  color: #ffb6c5;
  font-size: 0.95rem;
  text-shadow: 0 1px 3px #000;
}

@media (max-width: 480px) {
  input, button {
    padding-inline: 0.65rem;
  }

  button span {
    display: none;
  }
}
</style>
