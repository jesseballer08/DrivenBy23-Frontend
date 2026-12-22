// Laat alle lichten van de arena samen vloeiend dimmen of weer aangaan.
// Gedeeld door de pauze (#33) en de opdracht van 1996 (#34), zodat ze elkaar niet storen:
// een nieuwe opdracht stopt altijd de vorige.

const LICHT_DUUR = 1500; // zo lang duurt het dimmen of weer aangaan (ms)

// lichten = wat addLights() teruggeeft
export function createLightControl(lichten) {
  const alleLichten = [lichten.ambientLight, ...lichten.spotLights];
  const normaleSterkte = alleLichten.map((licht) => licht.intensity);
  let animatie = null;

  // Laat het licht vloeiend naar een sterkte gaan (1 = normaal, 0.2 = gedimd)
  function zetLicht(doel) {
    if (animatie !== null) cancelAnimationFrame(animatie);

    const startFactoren = alleLichten.map((licht, i) => licht.intensity / normaleSterkte[i]);
    const start = performance.now();

    function stap(nu) {
      const voortgang = Math.min((nu - start) / LICHT_DUUR, 1);
      const zacht = voortgang * voortgang * (3 - 2 * voortgang); // rustig begin en einde

      alleLichten.forEach((licht, i) => {
        const factor = startFactoren[i] + (doel - startFactoren[i]) * zacht;
        licht.intensity = normaleSterkte[i] * factor;
      });

      animatie = voortgang < 1 ? requestAnimationFrame(stap) : null;
    }

    animatie = requestAnimationFrame(stap);
  }

  return { zetLicht };
}