import { computed, ref, watch } from 'vue';
import { experienceStarted, introFading } from './experience.js';
import { afsluitingActief, eindstandZichtbaar } from './selection.js';

export const soundOn = ref(true);

// Muziek en latere effecten delen deze uitgang. Alleen de muziek vervaagt bij 87–86.
export let soundOutput;
let context;
let track;
let music;

const inArena = computed(() =>
  (introFading.value || experienceStarted.value) && !eindstandZichtbaar.value && !afsluitingActief.value
);

async function loadTrack() {
  // Courtside, een originele instrumentale loop gemaakt met OpenAI Sound voor Driven by 23.
  const response = await fetch('/audio/arena.mp3');
  if (!response.ok) throw new Error('Arena music unavailable');
  return context.decodeAudioData(await response.arrayBuffer());
}

// Roep dit rechtstreeks vanuit de klik aan, vóór de overgang naar de arena.
export async function startSound() {
  if (!soundOn.value) return;

  try {
    if (!context) {
      context = new AudioContext();
      soundOutput = context.createGain();
      soundOutput.connect(context.destination);
    }
    await context.resume();
    if (!inArena.value || music) return;

    // Deel ook een lopende download als de bezoeker snel op M drukt.
    track ??= loadTrack();
    const buffer = await track;
    if (!inArena.value || music || !soundOn.value) return;

    const volume = context.createGain();
    volume.gain.value = 0.22;
    volume.connect(soundOutput);

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(volume);
    source.onended = () => volume.disconnect();
    source.start();
    music = { source, volume };
  } catch {
    // De ervaring blijft speelbaar. Een volgende klik kan het geluid opnieuw proberen.
    track = null;
    setSound(false);
  }
}

function setSound(enabled) {
  soundOn.value = enabled;
  if (soundOutput) {
    // Een heel korte overgang vermijdt een tik bij het dempen.
    soundOutput.gain.setTargetAtTime(soundOn.value ? 1 : 0, context.currentTime, 0.01);
  }
}

export function toggleSound() {
  setSound(!soundOn.value);
  if (soundOn.value) startSound();
}

watch(inArena, (playing) => {
  if (playing || !music) return;

  const { source, volume } = music;
  const end = context.currentTime + 2;
  volume.gain.setValueAtTime(volume.gain.value, context.currentTime);
  volume.gain.linearRampToValueAtTime(0, end);
  source.stop(end);
  music = null;
});
