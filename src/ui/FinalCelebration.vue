<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { playCrowdCheer } from '../state/sound.js';

defineProps({ uitdaging: { type: Object, required: true } });

const confetti = ref(null);
let frame;
let gejuich;

onMounted(() => {
  gejuich = playCrowdCheer();
  const minderBeweging = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (minderBeweging.matches) return;

  const canvas = confetti.value;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  // Eén salvo uit beide hoeken. Elk snippertje heeft zijn eigen baan en draaisnelheid.
  const snippers = Array.from({ length: Math.min(180, Math.round(canvas.width / 6)) }, (_, i) => ({
    links: i % 2 === 0,
    kleur: Math.random() < 0.5 ? '#ff1745' : '#fff',
    breedte: 4 + Math.random() * 5,
    bereik: 0.06 + Math.random() * 0.62,
    hoogte: 0.48 + Math.random() * 0.72,
    draai: 4 + Math.random() * 10,
    duur: 2.8 + Math.random() * 2.4,
  }));

  const begin = performance.now();
  function teken(nu) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (minderBeweging.matches) return;

    let bezig = false;
    for (const snipper of snippers) {
      const t = (nu - begin) / 1000 / snipper.duur;
      if (t >= 1) continue;
      bezig = true;

      // Eerst snel omhoog, daarna dwarrelend naar beneden.
      const hoek = t * snipper.draai;
      const afstand = snipper.bereik * (1 - Math.exp(-5 * t)) + 0.02 * Math.sin(hoek * 2);
      const x = canvas.width * (snipper.links ? afstand : 1 - afstand);
      const stijging = 1 - Math.exp(-10 * t);
      const y = canvas.height * (1 - snipper.hoogte * stijging + 1.25 * t * t);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(hoek);
      ctx.globalAlpha = Math.min(1, (1 - t) * 5);
      ctx.fillStyle = snipper.kleur;
      const breedte = snipper.breedte * Math.cos(hoek * 2);
      ctx.fillRect(-breedte / 2, -snipper.breedte, breedte, snipper.breedte * 2);
      ctx.restore();
    }
    if (bezig) frame = requestAnimationFrame(teken);
  }
  frame = requestAnimationFrame(teken);
});

onUnmounted(() => {
  cancelAnimationFrame(frame);
  gejuich?.stop();
});
</script>

<template>
  <div class="viering" lang="en">
    <canvas ref="confetti" aria-hidden="true"></canvas>
    <div class="eindstand" role="status">
      <p class="titel">{{ uitdaging.klaarTekst }}</p>
      <p class="score">{{ uitdaging.klaarTitel }}</p>
      <p class="volgende"><strong>Next up</strong> Choose your moment and read or share a message.</p>
    </div>
  </div>
</template>

<style scoped>
.viering,
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.viering {
  z-index: 3;
  background: linear-gradient(transparent 55%, #000c);
  color: #fff;
  text-align: center;
  font-family: Arial, sans-serif;
}

.eindstand {
  position: absolute;
  bottom: clamp(1rem, 6vh, 4rem);
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: 94%;
  background: #100e10;
  box-shadow: 0 0.5rem 2rem #0008;
}

.titel {
  background: #b40c34;
  font-size: clamp(0.7rem, 1.6vh, 0.95rem);
  font-weight: bold;
  letter-spacing: 0.18em;
  padding: 0.55em 1em;
}

.score {
  padding: 0.22em 0.6em;
  font: normal min(9vw, 7vh, 4.5rem) / 1.1 Impact, "Arial Black", sans-serif;
}

.volgende {
  padding: 0.75em 1.25em;
  border-top: 1px solid #ffffff36;
  font-size: clamp(0.85rem, 1.9vh, 1.125rem);
  line-height: 1.4;
  text-wrap: balance;
}

strong {
  color: #ff5776;
  margin-right: 0.4em;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-size: 0.85em;
}
</style>
