# Driven by 23 — De kampioensbanners als tijdlijn

**Build: Digital Products** · Jesse en Denzel

[Open de arena op Vercel](https://driven-by23-frontend.vercel.app/) · [Backend op GitHub](https://github.com/jesseballer08/DrivenBy23-Backend) · [API op Render](https://drivenby23-api.onrender.com/api/messages/stats)

In deze interactieve 3D-arena speel je de zes kampioensjaren van Michael Jordan bij de Chicago Bulls na. De banners boven het veld vormen de tijdlijn. We koppelen elke statistiek aan een actie. In 1991 geef je bijvoorbeeld een pass aan een vrije ploegmaat voordat je ontdekt hoeveel assists Jordan gemiddeld per finalewedstrijd gaf.

## De arena verkennen

Speel op een computer met muis, toetsenbord en een browser met WebGL 2.

1. Klik op **Betreed de arena**. Kijk rond met de muis en loop met de pijltjestoetsen. **Esc** maakt de muis vrij. Klik in de arena om weer rond te kijken.
2. Mik op de banner van **1991** en klik. Kies daarna **See the stats** tussen de banners.
3. Voltooi de opdracht om de statistiek te zien en het volgende jaar vrij te spelen. Eerdere jaren blijven beschikbaar.

| Jaar | Opdracht |
| --- | --- |
| 1991 | Geef de bal aan nummer 5 achter de driepuntslijn. |
| 1992 | Scoor zes keer van achter de driepuntslijn. |
| 1993 | Scoor minstens 41 punten. Snelle treffers op rij leveren steeds meer punten op. |
| 1996 | Richt op de 23 in de middencirkel en houd de muisknop ingedrukt tot de teller op 72 staat. |
| 1997 | Mik tijdens de Flu Game op de ring, klik en klik opnieuw als het streepje in het groen staat. |
| 1998 | Loop naar nummer 32, klik om de bal te stelen en scoor aan de overkant van binnen de driepuntslijn. |

**De pauze na 1993** start met de knop **What happened next?** Klik op de **45** op het veld om Jordans terugkeer te zien en 1996 vrij te spelen.

Na het laatste schot kies je de banner die je het meest bijblijft. Je kunt een fanbericht lezen of zelf in maximaal 140 tekens antwoorden op **What drives you?** Na bevestiging door de API verschijnt je zin met het gekozen jaar op de schermen en gaat er een lichtje aan op de tribune.

## Lokaal starten

Gebruik Git en [Node.js](https://nodejs.org/) met npm. We raden Node.js 22.12 of hoger aan.

```sh
git clone https://github.com/jesseballer08/DrivenBy23-Frontend.git
cd DrivenBy23-Frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). De API staat dit adres toe via CORS. Vite bouwt met `npm run build` de productieversie in `dist/`. Vercel publiceert vanuit `main`.

**Ook lokaal zijn verzonden berichten openbaar.** De app gebruikt standaard de API op Render. Je hoeft zelf geen database te starten.

Met `VITE_API_URL` kies je de backend. Voor een ander adres kopieer je [.env.example](.env.example) naar `.env`, wijzig je de waarde hieronder (zonder `/api`) en herstart je Vite. Git negeert `.env`.

```dotenv
VITE_API_URL=https://drivenby23-api.onrender.com
```

## Hoe de onderdelen samenwerken

[main.js](src/main.js) start Vue en de 3D-scène van Three.js. Beide lezen dezelfde voortgang. Zo kan één geslaagde opdracht tegelijk de instructie in beeld wijzigen, de statistiek tonen en de volgende banner laten oplichten.

| Onderdeel | Verantwoordelijkheid |
| --- | --- |
| [src/data](src/data/) | [years.js](src/data/years.js) koppelt per jaar een titel, opdracht en statistiek. De andere bestanden beschrijven het veld en de pauze. |
| [src/scene](src/scene/) | Three.js tekent de arena. Een `Raycaster` bepaalt waar je op mikt. Elk jaar heeft een eigen opdracht, zoals [de pass van 1991](src/scene/passChallenge.js). |
| [src/state](src/state/) | [selection.js](src/state/selection.js) houdt de actieve opdracht bij. [progress.js](src/state/progress.js) bepaalt welke jaren vrij zijn. |
| [src/ui](src/ui/) | Vue toont het startscherm, de aanwijzingen, de schotmeter en het berichtenformulier boven de 3D-scène. |

### Berichten en tribune

De [backend](https://github.com/jesseballer08/DrivenBy23-Backend#endpoints) bewaart berichten in MongoDB en antwoordt in JSend-formaat. [audience.js](src/state/audience.js) leest de gegevens. [MessageForm.vue](src/ui/MessageForm.vue) verstuurt de tekst en toont eventuele fouten.

| Verzoek | Gebruik |
| --- | --- |
| `GET /api/messages/stats` | Het totaal bepaalt hoeveel lichtjes bij de start branden. |
| `POST /api/messages` | Bewaart de boodschap en het gekozen jaar als `{ text, year }`. |
| `GET /api/messages/random` | Haalt een fanbericht op. Bij een herhaling zoekt de app via `GET /api/messages?limit=3` een ander bericht. |

Na inactiviteit kan het eerste verzoek aan Render langer duren. De arena laadt onafhankelijk van de berichten, zodat je intussen al kunt spelen.

## Bronnen en vormgeving

- [Lowpoly Basketball Stadium](https://sketchfab.com/3d-models/lowpoly-basketball-stadium-1f2c5252ba1347258487e20a7bcebedb) van [Awbmecreations](https://sketchfab.com/Awbmecreations) (in het GLB-bestand vermeld als Awbmegames), onder [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Het originele bestand staat ongewijzigd in [public/models](public/models/). Bij het laden passen we de [schaal en positie](src/scene/arena.js) en [kleuren](src/scene/bullsStyle.js) aan en voegen we onder meer verlichting, banners en schermen toe.
- De [basketbal](public/models/basketball.glb) op het startscherm heeft aan beide kanten een 23 die meedraait. We kozen bewust voor teamkleuren, veldtekst en rugnummers, zonder officiële logo’s van de Chicago Bulls of de NBA.

## Werkwijze

Elke taak op het [projectbord](https://github.com/users/jesseballer08/projects/3) krijgt een eigen branch (`naam/issueN`). We gebruiken [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) met `Refs #N` en sluiten af met `Fixes #N` en een reflectie. Na review gaat de pull request naar `main`.
