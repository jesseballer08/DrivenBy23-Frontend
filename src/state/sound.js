import { computed, ref, watch } from 'vue';
import { experienceStarted, introFading } from './experience.js';
import { afsluitingActief, eindstandZichtbaar } from './selection.js';

export const soundOn = ref(true);

// Muziek en scoregeluid delen deze uitgang. Alleen de muziek vervaagt bij 87–86.
export let soundOutput;
let context;
let track;
let music;
let scoreSound;

const inArena = computed(() =>
  (introFading.value || experienceStarted.value) && !eindstandZichtbaar.value && !afsluitingActief.value
);

// De muziek (Courtside) en het kassageluid zijn gemaakt met OpenAI Sound voor Driven by 23.
async function loadAudio(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Audio unavailable: ${url}`);
  return context.decodeAudioData(await response.arrayBuffer());
}

export function playScoreSound() {
  // Een gemiste download of gedempt schot mag later niet alsnog klinken.
  if (!scoreSound || !soundOn.value || context.state !== 'running') return;

  // De buffer is herbruikbaar, maar elke bron kan maar één keer starten.
  const source = context.createBufferSource();
  source.buffer = scoreSound;
  source.connect(soundOutput);
  source.start();
}

// Roep dit rechtstreeks vanuit de klik aan, vóór de overgang naar de arena.
export async function startSound() {
  if (!soundOn.value) return;

  try {
    if (!context) {
      context = new AudioContext();
      soundOutput = context.createGain();
      soundOutput.connect(context.destination);

      // Laad het effect apart zodat de muziek ook zonder scoregeluid kan starten.
      loadAudio('/audio/ka-ching.wav')
        .then((buffer) => { scoreSound = buffer; })
        .catch(() => { console.warn('Scoregeluid niet beschikbaar.'); });
    }
    await context.resume();
    if (!inArena.value || music) return;

    // Deel ook een lopende download als de bezoeker snel op M drukt.
    track ??= loadAudio('/audio/arena.mp3');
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
