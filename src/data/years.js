// Alle inhoud van de zes kampioensjaren op één plek.
// Elke banner en de schermen in de arena halen hun tekst hier.
// bannerTitle = Engelse titel (banner + scherm links)
// stat.labelEn = Engelse uitleg bij de stat (scherm rechts)
// stat.icon = (optioneel) klein icoon naast het getal op het scherm
// uitdaging = (optioneel, #34) eerst een opdracht doen voor de stat verschijnt
//   schermTitel + schermTekst = wat er op het rechterscherm staat tijdens de opdracht
//   hint = uitleg onderaan in beeld
//   fout = korte melding onderaan bij een verkeerde keuze, een mis of als de tijd op is
//   doel = (optioneel) hoeveel er moet lukken; het scherm toont dan de voortgang
//   weergave = (optioneel) 'balk' (balk met klok), 'scorebord' (stand met klok in tienden);
//              anders bolletjes
//   klaarTitel + klaarTekst = (optioneel) op het scherm zodra het doel bereikt is
//   tijdOpTitel + tijdOpTekst = (optioneel) op het scherm als de tijd op is
export const years = [
  {
    year: 1991,
    title: 'De doorbraak',
    bannerTitle: 'The Breakthrough',
    scene: 'De Bulls zijn eindelijk voorbij Detroit en winnen hun eerste titel tegen de Lakers.',
    stat: {
      value: 11.4,
      label: 'assists per wedstrijd in de finales',
      labelEn: 'Assists per game in the Finals',
      icon: 'bal',
    },
    uitdaging: {
      schermTitel: 'WE NEED A THREE',
      schermTekst: "WHO'S OPEN?",
      hint: 'WE NEED A THREE-POINTER: PASS TO NO. 5 BEHIND THE LINE',
      fout: "HE'S INSIDE THE ARC! PASS TO NO. 5",
    },
  },
  {
    year: 1992,
    title: 'Zes keer raak',
    bannerTitle: 'Six Threes',
    scene: 'Zes driepunters in één helft tegen Portland, en daarna dat beroemde schouderophalen.',
    stat: {
      value: 6,
      label: 'driepunters in de eerste helft van wedstrijd 1',
      labelEn: 'Threes in the first half of Game 1',
    },
    uitdaging: {
      schermTitel: 'SIX THREES',
      schermTekst: 'IN ONE HALF AGAINST PORTLAND',
      hint: 'GET BEHIND THE THREE-POINT LINE, AIM AT THE RIM AND SHOOT',
      fout: 'STEP BEHIND THE THREE-POINT LINE!',
      doel: 6,
      klaarTitel: 'THE SHRUG',
      klaarTekst: "EVEN HE COULDN'T BELIEVE IT",
    },
  },
  {
    year: 1993,
    title: 'De derde op rij',
    bannerTitle: 'Three-Peat',
    scene: 'Jordan scoort volop tegen Phoenix, en John Paxson maakt de beslissende driepunter.',
    stat: {
      value: 41,
      label: 'punten per wedstrijd in de finales',
      labelEn: 'Points per game in the Finals',
    },
    uitdaging: {
      schermTitel: '41 POINTS PER GAME',
      schermTekst: 'AGAINST PHOENIX',
      hint: 'SCORE 41 BEFORE THE CLOCK RUNS OUT: +2 INSIDE THE ARC, +3 BEHIND IT',
      fout: "TIME'S UP! TRY AGAIN",
      doel: 41,
      weergave: 'balk',
      klaarTitel: 'THREE-PEAT',
      klaarTekst: 'THIRD TITLE IN A ROW',
      tijdOpTitel: "TIME'S UP!",
      tijdOpTekst: 'TRY AGAIN',
    },
  },
  {
    year: 1996,
    title: 'Terug op het veld',
    bannerTitle: 'Back on the Court',
    scene: 'Op Vaderdag wint Jordan tegen Seattle zijn eerste titel sinds de dood van zijn vader.',
    stat: {
      value: 72,
      label: 'zeges in het reguliere seizoen',
      labelEn: 'Regular season wins',
    },
    uitdaging: {
      schermTitel: 'COUNT THE WINS',
      schermTekst: 'HOLD ON',
      hint: 'AIM AT THE 23 AND HOLD THE MOUSE BUTTON TO COUNT THE WINS',
      doel: 72,
      weergave: 'balk',
      klaarTitel: '72-10',
      klaarTekst: 'THE BEST RECORD EVER AT THE TIME',
    },
  },
  {
    year: 1997,
    title: 'De Flu Game',
    bannerTitle: 'The Flu Game',
    scene: 'Ziek in wedstrijd 5 tegen Utah, en toch scoort Jordan 38 punten.',
    stat: {
      value: 38,
      label: 'punten in één wedstrijd',
      labelEn: 'Points in one game',
    },
    uitdaging: {
      schermTitel: '38 POINTS',
      schermTekst: 'PLAYING THROUGH THE FLU',
      hint: 'AIM AT THE RIM AND CLICK, THEN CLICK AGAIN IN THE GREEN',
      fout: 'MISSED! CLICK WHEN THE MARKER IS IN THE GREEN',
      doel: 38,
      weergave: 'balk',
      klaarTitel: 'THE FLU GAME',
      klaarTekst: 'HE COULD BARELY STAND',
    },
  },
  {
    year: 1998,
    title: 'Laatste shot als Bull',
    bannerTitle: 'The Last Shot',
    scene: 'Eén punt achter tegen Utah: een steal en daarna de beslissende worp.',
    stat: {
      value: 5.2,
      label: 'seconden op de klok',
      labelEn: 'Seconds left on the clock',
    },
    uitdaging: {
      schermTitel: 'GAME 6 · 1998 FINALS · AT UTAH',
      schermTekst: 'THE LAST SHOT',
      hint: 'JAZZ UP 86-85: GET CLOSE TO NO. 32 AND STEAL THE BALL',
      fout: 'GET CLOSER TO STEAL THE BALL!',
      weergave: 'scorebord',
      thuisploeg: 'BULLS',
      tegenstander: 'JAZZ',
      beginScore: 85,
      tegenScore: 86,
      doel: 87,
      klokStart: 18.9,
      klokEinde: 5.2,
      schotHint: 'NOW SCORE A TWO AT THE OTHER BASKET BEFORE 0:05.2',
      schotFout: 'INSIDE THE ARC! WE NEED TWO POINTS',
      teLaatMelding: 'TOO LATE! MALONE HAS THE BALL AGAIN',
      klaarTitel: 'BULLS 87 - 86 JAZZ',
      klaarTekst: 'THE LAST SHOT AS A BULL',
      tijdOpTitel: 'TOO LATE!',
      tijdOpTekst: 'TRY AGAIN',
    },
  },
];