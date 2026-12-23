import * as THREE from 'three';
import { watch } from 'vue';
import { years } from '../data/years.js';
import { pause } from '../data/pause.js';
import {
  selectedYear,
  momentYear,
  statsOpen,
  uitdagingBezig,
  uitdagingVoortgang,
  uitdagingKlok,
  uitdagingReeks,
} from '../state/selection.js';
import { shownMessage } from '../state/audience.js';
import { pauzeFase } from '../state/progress.js';

// Het middenstuk van elk scherm in de arena (opgemeten in het 3D-model)
const SCHERM_BREEDTE = 9.6;
const SCHERM_HOOGTE = 3.7;
const SCHERM_MIDDEN_Y = 10.1; // hoogte van het midden van het scherm
const SCHERM_AFSTAND_Z = 22.3; // afstand van het midden van het veld tot het scherm
const SCHERM_KANTELING = THREE.MathUtils.degToRad(24); // de schermen hellen voorover naar het veld
const VOOR_HET_SCHERM = 0.05; // tekst net vóór het zwarte vlak, zodat ze niet door elkaar flikkeren

// Canvas in dezelfde verhouding als het scherm
const CANVAS_BREEDTE = 1040;
const CANVAS_HOOGTE = Math.round(CANVAS_BREEDTE * (SCHERM_HOOGTE / SCHERM_BREEDTE));
const MARGE = 60; // ruimte links en rechts van de tekst

// Teksten op de schermen
const START_LINKS = 'DRIVEN BY 23'; // nog geen jaar gekozen
const START_RECHTS = 'CHOOSE A BANNER'; // nog geen jaar gekozen
const WACHT_RECHTS = 'PRESS "SEE THE STATS"'; // jaar gekozen, stats nog dicht

// Hoe lang de fade-in van de stat duurt (in milliseconden)
const STAT_FADE_DUUR = 800;

// Op de klok wordt het getal rood vanaf zoveel seconden
const KLOK_ROOD_VANAF = 5;

// Kleuren
const ROOD = '#ce1141';
const WIT = '#ffffff';
const GRIJS = '#cccccc';
const DONKERGRIJS = '#222222';
const ZWART = '#000000';
const ORANJE = '#e2701f';

// Maakt de tekst kleiner tot ze binnen maxBreedte past
// (de tekst moet al in hoofdletters staan, want hoofdletters zijn breder)
function zetPassendeLetter(ctx, tekst, grootte, minimum, maxBreedte) {
  ctx.font = `bold ${grootte}px Arial, sans-serif`;
  while (ctx.measureText(tekst).width > maxBreedte && grootte > minimum) {
    grootte -= 2;
    ctx.font = `bold ${grootte}px Arial, sans-serif`;
  }
}

// Toont getallen op z'n Engels: 11.4 blijft 11.4
function formatGetal(getal) {
  return getal.toLocaleString('en-US');
}

// Toont seconden als een klok: 35 → 0:35, 7 → 0:07
function formatKlok(seconden) {
  if (seconden === null) return '';
  const minuten = Math.floor(seconden / 60);
  const rest = String(seconden % 60).padStart(2, '0');
  return `${minuten}:${rest}`;
}

// Toont seconden met tienden, zoals een scorebord: 18.9 → 0:18.9, 5.2 → 0:05.2
function formatKlokTiende(seconden) {
  const tijd = Math.max(0, seconden);
  const minuten = Math.floor(tijd / 60);
  const rest = (tijd - minuten * 60).toFixed(1).padStart(4, '0');
  return `${minuten}:${rest}`;
}

// Tekent een klein basketbal-icoon (#34): oranje bol met zwarte naden
function tekenBal(ctx, x, y, straal) {
  ctx.save();

  // De oranje bol
  ctx.beginPath();
  ctx.arc(x, y, straal, 0, Math.PI * 2);
  ctx.fillStyle = ORANJE;
  ctx.fill();

  // Alles wat we hierna tekenen, blijft binnen de bol
  ctx.clip();
  ctx.strokeStyle = ZWART;
  ctx.lineWidth = straal * 0.09;

  // Een rechte naad horizontaal en verticaal
  ctx.beginPath();
  ctx.moveTo(x - straal, y);
  ctx.lineTo(x + straal, y);
  ctx.moveTo(x, y - straal);
  ctx.lineTo(x, y + straal);
  ctx.stroke();

  // Twee gebogen naden links en rechts
  ctx.beginPath();
  ctx.arc(x - straal * 1.55, y, straal * 1.15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + straal * 1.55, y, straal * 1.15, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  // Rand rond de bol
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, straal, 0, Math.PI * 2);
  ctx.strokeStyle = ZWART;
  ctx.lineWidth = straal * 0.09;
  ctx.stroke();
  ctx.restore();
}

// Maakt een leeg scherm: een canvas, een texture en een vlak in de arena
// kant = -1 voor het scherm links (kant 1991), 1 voor het scherm rechts (kant 1998)
function createScherm(kant) {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_BREEDTE;
  canvas.height = CANVAS_HOOGTE;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  // MeshBasicMaterial: het scherm geeft zelf licht, net als een echt scherm
  const materiaal = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const vlak = new THREE.Mesh(new THREE.PlaneGeometry(SCHERM_BREEDTE, SCHERM_HOOGTE), materiaal);

  // "Omhoog" langs het schuine scherm, en de richting waarin het scherm kijkt (naar het veld)
  const omhoog = new THREE.Vector3(0, Math.cos(SCHERM_KANTELING), -kant * Math.sin(SCHERM_KANTELING));
  const kijkrichting = new THREE.Vector3(0, -Math.sin(SCHERM_KANTELING), -kant * Math.cos(SCHERM_KANTELING));

  const positie = new THREE.Vector3(0, SCHERM_MIDDEN_Y, kant * SCHERM_AFSTAND_Z);
  positie.addScaledVector(kijkrichting, VOOR_HET_SCHERM);

  vlak.position.copy(positie);
  vlak.up.copy(omhoog);
  vlak.lookAt(positie.clone().add(kijkrichting));
  vlak.name = kant < 0 ? 'scherm-links' : 'scherm-rechts';

  return { vlak, canvas, texture };
}

// Maakt het canvas zwart en zet de tekst klaar om gecentreerd te tekenen
function maakLeeg(ctx, canvas) {
  ctx.globalAlpha = 1;
  ctx.fillStyle = ZWART;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
}

// Tekent een grote titel met een kleinere tekst eronder (pauze en opdrachten)
function tekenTitel(scherm, titel, ondertitel, titelKleur) {
  const ctx = scherm.canvas.getContext('2d');
  const { width, height } = scherm.canvas;
  const maxBreedte = width - MARGE * 2;

  maakLeeg(ctx, scherm.canvas);

  ctx.fillStyle = titelKleur;
  zetPassendeLetter(ctx, titel, 150, 40, maxBreedte);
  ctx.fillText(titel, width / 2, ondertitel ? height * 0.4 : height / 2);

  if (ondertitel) {
    ctx.fillStyle = WIT;
    zetPassendeLetter(ctx, ondertitel, 80, 30, maxBreedte);
    ctx.fillText(ondertitel, width / 2, height * 0.78);
  }

  scherm.texture.needsUpdate = true;
}

// Tekent een opdracht met bolletjes (#34): titel, een rij bolletjes en een korte tekst.
// Gelukte pogingen kleuren rood. Doel bereikt: de klaarTitel verschijnt (bijvoorbeeld THE SHRUG).
function tekenVoortgang(scherm, uitdaging, voortgang) {
  if (voortgang >= uitdaging.doel && uitdaging.klaarTitel) {
    tekenTitel(scherm, uitdaging.klaarTitel, uitdaging.klaarTekst, ROOD);
    return;
  }

  const ctx = scherm.canvas.getContext('2d');
  const { width, height } = scherm.canvas;
  const maxBreedte = width - MARGE * 2;

  maakLeeg(ctx, scherm.canvas);

  // Titel bovenaan
  ctx.fillStyle = WIT;
  zetPassendeLetter(ctx, uitdaging.schermTitel, 120, 40, maxBreedte);
  ctx.fillText(uitdaging.schermTitel, width / 2, height * 0.27);

  // Een rij bolletjes in het midden
  const straal = 26;
  const tussen = 34;
  const totaal = uitdaging.doel * straal * 2 + (uitdaging.doel - 1) * tussen;
  let x = width / 2 - totaal / 2 + straal;

  for (let i = 0; i < uitdaging.doel; i++) {
    ctx.beginPath();
    ctx.arc(x, height * 0.6, straal, 0, Math.PI * 2);
    ctx.fillStyle = i < voortgang ? ROOD : ZWART;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = WIT;
    ctx.stroke();
    x += straal * 2 + tussen;
  }

  // Korte tekst onderaan
  ctx.fillStyle = GRIJS;
  zetPassendeLetter(ctx, uitdaging.schermTekst, 56, 24, maxBreedte);
  ctx.fillText(uitdaging.schermTekst, width / 2, height * 0.87);

  scherm.texture.needsUpdate = true;
}

// Tekent een opdracht met een balk (#34): titel, balk die volloopt, score,
// en rechts de klok of (bij een reeks) hoeveel de volgende treffer waard is.
// Doel bereikt: de klaarTitel. Klok op 0:00: de tijdOpTitel.
function tekenBalk(scherm, uitdaging, voortgang, klok, reeks = null) {
  if (voortgang >= uitdaging.doel && uitdaging.klaarTitel) {
    tekenTitel(scherm, uitdaging.klaarTitel, uitdaging.klaarTekst, ROOD);
    return;
  }
  if (klok === 0 && uitdaging.tijdOpTitel) {
    tekenTitel(scherm, uitdaging.tijdOpTitel, uitdaging.tijdOpTekst, ROOD);
    return;
  }

  const ctx = scherm.canvas.getContext('2d');
  const { width, height } = scherm.canvas;
  const maxBreedte = width - MARGE * 2;

  maakLeeg(ctx, scherm.canvas);

  // Titel bovenaan
  ctx.fillStyle = WIT;
  zetPassendeLetter(ctx, uitdaging.schermTitel, 110, 40, maxBreedte);
  ctx.fillText(uitdaging.schermTitel, width / 2, height * 0.22);

  // De balk: donker vak, rood deel voor de gescoorde punten, witte rand
  const links = MARGE + 20;
  const breedte = width - links * 2;
  const balkHoogte = 50;
  const balkBoven = height * 0.48 - balkHoogte / 2;
  const deel = Math.min(voortgang / uitdaging.doel, 1);

  ctx.fillStyle = DONKERGRIJS;
  ctx.fillRect(links, balkBoven, breedte, balkHoogte);
  ctx.fillStyle = ROOD;
  ctx.fillRect(links, balkBoven, breedte * deel, balkHoogte);
  ctx.lineWidth = 4;
  ctx.strokeStyle = WIT;
  ctx.strokeRect(links, balkBoven, breedte, balkHoogte);

  // Score links; rechts de klok, of bij een reeks de waarde van de volgende treffer
  ctx.font = 'bold 80px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = WIT;
  ctx.fillText(`${Math.min(voortgang, uitdaging.doel)} / ${uitdaging.doel}`, links, height * 0.8);

  ctx.textAlign = 'right';
  if (klok !== null) {
    ctx.fillStyle = klok <= KLOK_ROOD_VANAF ? ROOD : WIT;
    ctx.fillText(formatKlok(klok), links + breedte, height * 0.8);
  } else if (reeks !== null) {
    ctx.fillStyle = ROOD;
    ctx.fillText(`NEXT +${reeks}`, links + breedte, height * 0.8);
  }
  ctx.textAlign = 'center';

  scherm.texture.needsUpdate = true;
}

// Tekent een scorebord (#35): de wedstrijd, de stand en de klok in tienden van seconden.
// Doel bereikt (87): de klaarTitel. Klok voorbij het einde (0:05.2): de tijdOpTitel.
function tekenScorebord(scherm, uitdaging, score, klok) {
  const stand = score || uitdaging.beginScore;

  if (stand >= uitdaging.doel) {
    tekenTitel(scherm, uitdaging.klaarTitel, uitdaging.klaarTekst, ROOD);
    return;
  }
  if (klok !== null && klok <= uitdaging.klokEinde) {
    tekenTitel(scherm, uitdaging.tijdOpTitel, uitdaging.tijdOpTekst, ROOD);
    return;
  }

  const ctx = scherm.canvas.getContext('2d');
  const { width, height } = scherm.canvas;
  const maxBreedte = width - MARGE * 2;

  maakLeeg(ctx, scherm.canvas);

  // Welke wedstrijd, klein bovenaan
  ctx.fillStyle = GRIJS;
  zetPassendeLetter(ctx, uitdaging.schermTitel, 56, 24, maxBreedte);
  ctx.fillText(uitdaging.schermTitel, width / 2, height * 0.17);

  // De stand, groot in het midden
  const regel = `${uitdaging.thuisploeg} ${stand} - ${uitdaging.tegenScore} ${uitdaging.tegenstander}`;
  ctx.fillStyle = WIT;
  zetPassendeLetter(ctx, regel, 120, 40, maxBreedte);
  ctx.fillText(regel, width / 2, height * 0.5);

  // De klok in Bulls-rood
  ctx.fillStyle = ROOD;
  ctx.font = 'bold 96px Arial, sans-serif';
  ctx.fillText(formatKlokTiende(klok ?? uitdaging.klokStart), width / 2, height * 0.83);

  scherm.texture.needsUpdate = true;
}

// Tekent meerdere korte regels onder elkaar (gebruikt voor de pauze)
function tekenRegels(scherm, regels) {
  const ctx = scherm.canvas.getContext('2d');
  const { width, height } = scherm.canvas;
  const maxBreedte = width - MARGE * 2;

  maakLeeg(ctx, scherm.canvas);
  ctx.fillStyle = WIT;

  regels.forEach((regel, i) => {
    const y = (height * (i + 1)) / (regels.length + 1); // gelijk verdeeld over de hoogte
    zetPassendeLetter(ctx, regel, 64, 28, maxBreedte);
    ctx.fillText(regel, width / 2, y);
  });

  scherm.texture.needsUpdate = true;
}

// Tekent het linkerscherm: jaartal en Engelse titel
function tekenLinks(scherm, jaar) {
  const ctx = scherm.canvas.getContext('2d');
  const { width, height } = scherm.canvas;
  const midden = width / 2;
  const maxBreedte = width - MARGE * 2;

  maakLeeg(ctx, scherm.canvas);

  if (!jaar) {
    ctx.fillStyle = ROOD;
    zetPassendeLetter(ctx, START_LINKS, 140, 40, maxBreedte);
    ctx.fillText(START_LINKS, midden, height / 2);
  } else {
    ctx.fillStyle = ROOD;
    ctx.font = 'bold 170px Arial, sans-serif';
    ctx.fillText(String(jaar.year), midden, height * 0.37);

    const titel = jaar.bannerTitle.toUpperCase();
    ctx.fillStyle = WIT;
    zetPassendeLetter(ctx, titel, 84, 32, maxBreedte);
    ctx.fillText(titel, midden, height * 0.78);
  }

  scherm.texture.needsUpdate = true; // Three.js laten weten dat het canvas veranderd is
}

// Tekent het rechterscherm.
// - geen jaar: CHOOSE A BANNER
// - jaar, maar stats dicht: PRESS "SEE THE STATS"
// - stats open: de stat met Engelse uitleg; zichtbaarheid (0 tot 1) zorgt voor de fade-in
function tekenRechts(scherm, jaar, toonStat, zichtbaarheid = 1) {
  const ctx = scherm.canvas.getContext('2d');
  const { width, height } = scherm.canvas;
  const midden = width / 2;
  const maxBreedte = width - MARGE * 2;

  maakLeeg(ctx, scherm.canvas);

  if (!jaar) {
    ctx.fillStyle = WIT;
    zetPassendeLetter(ctx, START_RECHTS, 110, 40, maxBreedte);
    ctx.fillText(START_RECHTS, midden, height / 2);
  } else if (!toonStat) {
    ctx.fillStyle = GRIJS;
    zetPassendeLetter(ctx, WACHT_RECHTS, 80, 32, maxBreedte);
    ctx.fillText(WACHT_RECHTS, midden, height / 2);
  } else {
    ctx.globalAlpha = zichtbaarheid; // 0 = onzichtbaar, 1 = helemaal zichtbaar

    const getal = formatGetal(jaar.stat.value);
    const getalY = height * 0.38;
    ctx.fillStyle = WIT;
    ctx.font = 'bold 180px Arial, sans-serif';

    if (jaar.stat.icon === 'bal') {
      // Bal-icoon links van het getal, samen gecentreerd (#34)
      const straal = 55;
      const tussen = 30;
      const totaal = straal * 2 + tussen + ctx.measureText(getal).width;
      const begin = midden - totaal / 2;
      tekenBal(ctx, begin + straal, getalY, straal);
      ctx.textAlign = 'left';
      ctx.fillText(getal, begin + straal * 2 + tussen, getalY);
      ctx.textAlign = 'center';
    } else {
      ctx.fillText(getal, midden, getalY);
    }

    const uitleg = jaar.stat.labelEn.toUpperCase();
    ctx.fillStyle = GRIJS;
    zetPassendeLetter(ctx, uitleg, 72, 30, maxBreedte);
    ctx.fillText(uitleg, midden, height * 0.8);

    ctx.globalAlpha = 1;
  }

  scherm.texture.needsUpdate = true;
}

// Breek bij voorkeur af op een spatie. Ook één lang woord moet binnen het scherm passen.
function verdeelTekst(ctx, tekst, breedte) {
  const regels = [];
  let regel = '';
  for (const teken of tekst) {
    if (ctx.measureText(regel + teken).width > breedte) {
      const grens = regel.lastIndexOf(' ');
      if (grens > 0 && teken !== ' ') {
        regels.push(regel.slice(0, grens));
        regel = regel.slice(grens + 1);
      } else {
        regels.push(regel);
        regel = '';
      }
    }
    regel += teken;
    regel = regel.trimStart();
  }
  if (regel) regels.push(regel);
  return regels;
}

function tekenBoodschap(scherm, { year, text }) {
  const ctx = scherm.canvas.getContext('2d');
  const { width, height } = scherm.canvas;
  maakLeeg(ctx, scherm.canvas);
  ctx.fillStyle = ROOD;
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.fillText(String(year), width / 2, 78);

  // Houd de tekst zo groot mogelijk binnen de ruimte onder het jaar.
  const ruimte = height - 156;
  let grootte = 80;
  let regels;
  do {
    ctx.font = 'bold ' + grootte + 'px Arial, sans-serif';
    regels = verdeelTekst(ctx, text, width - MARGE * 2);
    if (regels.length * grootte * 1.2 <= ruimte) break;
    grootte -= 2;
  } while (grootte >= 20);

  const regelHoogte = grootte * 1.2;
  const midden = 130 + ruimte / 2;
  ctx.fillStyle = WIT;
  regels.forEach((regel, i) => {
    ctx.fillText(regel, width / 2, midden + (i - (regels.length - 1) / 2) * regelHoogte);
  });
  scherm.texture.needsUpdate = true;
}

// Maakt de twee schermen en laat ze meeveranderen met het gekozen jaar, de stats-knop,
// de opdrachten (#34, #35) en de pauze
export function createScreens(toonScherm, toonLicht) {
  const groep = new THREE.Group();
  groep.name = 'schermen';

  const links = createScherm(-1);
  const rechts = createScherm(1);
  groep.add(links.vlak, rechts.vlak);

  let fadeId = null; // nummer van de lopende fade-in (om hem te kunnen stoppen)

  function huidigJaar() {
    return years.find((item) => item.year === selectedYear.value) ?? null;
  }

  // Stopt een fade-in die nog bezig is (bijvoorbeeld als de bezoeker snel een ander jaar kiest)
  function stopFade() {
    if (fadeId !== null) {
      cancelAnimationFrame(fadeId);
      fadeId = null;
    }
  }

  // Tekent beide schermen meteen, zonder animatie
  function tekenAlles() {
    stopFade();

    if (shownMessage.value) {
      tekenBoodschap(links, shownMessage.value);
      tekenBoodschap(rechts, shownMessage.value);
      return;
    }

    // Tijdens de pauze (#33): het verhaal van 1993 tot 1995
    if (pauzeFase.value === 'bezig') {
      tekenTitel(links, pause.title, pause.subtitle, ROOD);
      tekenRegels(rechts, pause.lines);
      return;
    }

    // Net na de pauze: "I'M BACK."
    if (pauzeFase.value === 'terug') {
      tekenTitel(links, pause.comebackTitle, null, ROOD);
      tekenTitel(rechts, pause.comebackText, null, WIT);
      return;
    }

    const jaar = huidigJaar();
    tekenLinks(links, jaar);

    // Tijdens de opdracht (#34, #35): wat de bezoeker moet doen, met voortgang als er een doel is
    if (uitdagingBezig.value && jaar?.uitdaging) {
      const uitdaging = jaar.uitdaging;
      if (uitdaging.weergave === 'scorebord') {
        tekenScorebord(rechts, uitdaging, uitdagingVoortgang.value, uitdagingKlok.value);
      } else if (uitdaging.doel && uitdaging.weergave === 'balk') {
        tekenBalk(
          rechts,
          uitdaging,
          uitdagingVoortgang.value,
          uitdagingKlok.value,
          uitdagingReeks.value
        );
      } else if (uitdaging.doel) {
        tekenVoortgang(rechts, uitdaging, uitdagingVoortgang.value);
      } else {
        tekenTitel(rechts, uitdaging.schermTitel, uitdaging.schermTekst, WIT);
      }
      return;
    }

    tekenRechts(rechts, jaar, statsOpen.value);
  }

  // Laat de stat op het rechterscherm langzaam verschijnen
  function fadeInStat() {
    stopFade();
    const jaar = huidigJaar();
    if (!jaar) return;

    const start = performance.now();

    function stap(nu) {
      const voortgang = Math.min((nu - start) / STAT_FADE_DUUR, 1); // van 0 tot 1
      tekenRechts(rechts, jaar, true, voortgang);
      fadeId = voortgang < 1 ? requestAnimationFrame(stap) : null;
    }

    fadeId = requestAnimationFrame(stap);
  }

  // Opnieuw tekenen tijdens een opdracht (score of klok veranderd)
  function tekenTijdensOpdracht() {
    if (uitdagingBezig.value) tekenAlles();
  }

  tekenAlles(); // meteen iets tonen bij het opstarten
  let schermInBeeld = null;
  watch(shownMessage, (boodschap, vorige) => {
    tekenAlles();
    if (!boodschap) {
      schermInBeeld = null;
      toonLicht(null);
      toonScherm(null); // terug naar het formulier
    } else if (!vorige) {
      const scherm = momentYear.value <= pause.afterYear ? links.vlak : rechts.vlak;
      toonScherm(scherm, () => {
        // Tijdens de camerabeweging kan de bezoeker al verder bladeren.
        schermInBeeld = scherm;
        toonLicht(scherm, shownMessage.value);
      });
    } else if (schermInBeeld) {
      toonLicht(schermInBeeld, boodschap);
    }
  });
  watch(selectedYear, tekenAlles); // opnieuw tekenen bij elke klik op een banner
  watch(statsOpen, (open) => (open ? fadeInStat() : tekenAlles())); // stat verschijnt
  watch(uitdagingBezig, (bezig) => {
    if (bezig) tekenAlles(); // opdracht start; als ze lukt, zorgt statsOpen voor de fade-in
  });
  watch(uitdagingVoortgang, tekenTijdensOpdracht); // bolletjes, balk of stand verandert
  watch(uitdagingKlok, tekenTijdensOpdracht); // de klok telt af
  watch(uitdagingReeks, tekenTijdensOpdracht); // de waarde van de volgende treffer verandert
  watch(pauzeFase, tekenAlles); // de pauze begint of eindigt

  return groep;
}