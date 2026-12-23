// Laat alle lichten van de arena samen vloeiend dimmen of weer aangaan.
// Gedeeld door de pauze (#33) en de opdracht van 1996 (#34), zodat ze elkaar niet storen:
// een nieuwe opdracht stopt altijd de vorige.
// Ook de zichtbare lichtbundels en de gloed bij de lampen (#59) dimmen mee.

const LICHT_DUUR = 1500; // zo lang duurt het dimmen of weer aangaan (ms)

// lichten = wat addLights() teruggeeft
export function createLightControl(lichten) {
  const alleLichten = [lichten.ambientLight, ...lichten.spotLights];
  const normaleSterkte = alleLichten.map((licht) => licht.intensity);
  const zichtbaar = lichten.zichtbaar ?? [];
  const normaleDekking = zichtbaar.map((materiaal) => materiaal.opacity);

  let factor = 1; // 1 = normaal, 0.2 = gedimd
  let animatie = null;

  // Zet alle lichten en bundels op de huidige factor
  function pasToe() {
    alleLichten.forEach((licht, i) => {
      licht.intensity = normaleSterkte[i] * factor;
    });
    zichtbaar.forEach((materiaal, i) => {
      materiaal.opacity = normaleDekking[i] * factor;
    });
  }

  // Laat het licht vloeiend naar een sterkte gaan (1 = normaal, 0.2 = gedimd)
  function zetLicht(doel) {
    if (animatie !== null) cancelAnimationFrame(animatie);

    const beginFactor = factor;
    const start = performance.now();

    function stap(nu) {
      const voortgang = Math.min((nu - start) / LICHT_DUUR, 1);
      const zacht = voortgang * voortgang * (3 - 2 * voortgang); // rustig begin en einde
      factor = beginFactor + (doel - beginFactor) * zacht;
      pasToe();
      animatie = voortgang < 1 ? requestAnimationFrame(stap) : null;
    }

    animatie = requestAnimationFrame(stap);
  }

  return { zetLicht };
}