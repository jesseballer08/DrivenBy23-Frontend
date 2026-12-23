import { computed, ref, watch } from 'vue';
import { years } from '../data/years.js';
import { guestMessage, savedMessage } from './selection.js';

const api = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') || 'https://drivenby23-api.onrender.com';
export const messagesUrl = api + '/api/messages';

// Het eigen bericht blijft bewaard terwijl je door andere boodschappen bladert.
export const shownMessage = computed(() => guestMessage.value ?? savedMessage.value);
export const messageCount = ref(null);

async function getMessages(path, signal = AbortSignal.timeout(90000)) {
  const response = await fetch(messagesUrl + path, {
    cache: 'no-store',
    signal,
  });
  const result = await response.json();
  if (!response.ok || result?.status !== 'success') throw new Error('Messages unavailable');
  return result.data;
}

// Render kan nog opstarten terwijl de bezoeker al in de arena staat.
export async function loadAudience() {
  const ownAtStart = savedMessage.value;
  try {
    const { totaal } = await getMessages('/stats');
    // Een trage aanvraag van vóór het verzenden mag de nieuwe stand niet overschrijven.
    if (ownAtStart === savedMessage.value && Number.isSafeInteger(totaal) && totaal >= 0) {
      messageCount.value = Math.max(totaal, messageCount.value ?? 0, ownAtStart ? 1 : 0);
    }
  } catch {
    // De arena en het formulier blijven beschikbaar, ook zonder telling.
  }
}

watch(savedMessage, (own) => {
  if (!own) return;
  if (messageCount.value !== null) messageCount.value++;
  loadAudience();
});

function isOther(message) {
  if (!message || typeof message.text !== 'string' || !message.text.trim()) return false;
  if (!years.some((item) => item.year === message.year)) return false;
  return [savedMessage.value, guestMessage.value].every((seen) => {
    if (!seen) return true;
    if (seen._id && message._id) return seen._id !== message._id;
    return seen.text !== message.text || seen.year !== message.year;
  });
}

export async function randomMessage(cancel) {
  const signal = AbortSignal.any([cancel, AbortSignal.timeout(90000)]);
  const { message } = await getMessages('/random', signal);
  if (message === null) return null;
  if (isOther(message)) return message;

  // De API kent de bezoeker niet. Bij een herhaling volstaan drie berichten
  // om het eigen bericht en het bericht dat al in beeld staat over te slaan.
  const { messages } = await getMessages('?limit=3', signal);
  const choices = messages.filter(isOther);
  return choices[Math.floor(Math.random() * choices.length)] ?? null;
}
