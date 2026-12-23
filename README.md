# Driven by 23 — De kampioensbanners als tijdlijn

Een interactieve Three.js-ervaring over Michael Jordans zes kampioensjaren met de Chicago Bulls. In de nok van een 3D-arena hangen zes banners. De bezoeker opent de jaren één voor één, ziet op de jumbotron een korte scène en ontdekt per jaar één statistiek. Op het einde laat de bezoeker een eigen boodschap achter en neemt hij zijn laatste shot.

Project voor **Build: Digital Products** door Jesse en Denzel.

## Online bekijken

- **Frontend:** https://driven-by23-frontend.vercel.app
- **Backend (API):** https://drivenby23-api.onrender.com
- **Backend-repo:** https://github.com/jesseballer08/DrivenBy23-Backend

De backend draait op het gratis plan van Render. Na een tijd zonder bezoekers valt hij in slaap. Het eerste verzoek kan dan tot een minuut duren.

## Project starten

Je hebt [Node.js](https://nodejs.org) nodig.

    git clone https://github.com/jesseballer08/DrivenBy23-Frontend.git
    cd DrivenBy23-Frontend
    npm install
    cp .env.example .env
    npm run dev

Open daarna http://localhost:5173 in je browser. Gebruik dit adres voor CORS. Ook lokaal worden verzonden boodschappen op Render bewaard en zijn ze zichtbaar voor andere bezoekers.

## Omgevingsvariabelen

| Variabele | Waarvoor | Lokaal | Online (Vercel) |
|---|---|---|---|
| `VITE_API_URL` | Adres van de backend | `https://drivenby23-api.onrender.com` | `https://drivenby23-api.onrender.com` |

- Kopieer `.env.example` naar `.env` en pas de waarde aan als dat nodig is.
- `.env` staat in `.gitignore` en komt nooit in git.
- Online staat de variabele in de instellingen van het project op Vercel.
- In de backend moet `FRONTEND_URL` het adres van de frontend bevatten, anders blokkeert CORS de verzoeken.

## Online zetten

De frontend staat op [Vercel](https://vercel.com) en is gekoppeld aan deze repo. Elke merge naar `main` wordt automatisch opnieuw gebouwd (`npm run build`) en online gezet.

## Mapstructuur

| Map of bestand | Wat staat erin |
|---|---|
| `index.html` | De pagina waarin de scène draait |
| `public/` | Bestanden die ongewijzigd naar de browser gaan, zoals het 3D-model van de arena |
| `src/main.js` | Startpunt: zet de scène op en koppelt alle onderdelen |
| `src/style.css` | Algemene opmaak |
| `src/scene/` | 3D-onderdelen: arena, Bulls-stijl, banners, schermen, interactie, licht |
| `src/data/` | Inhoud per kampioensjaar: teksten en statistieken |
| `src/state/` | Gedeelde toestand tussen de 3D-scène en Vue, zoals het gekozen en vrijgegeven jaar |
| `src/ui/` | Vue-onderdelen bovenop het canvas |

## Werkwijze

- Elk stuk werk start als issue op het [project-bord](https://github.com/users/jesseballer08/projects/3).
- Per issue een eigen branch: `naam/issueN`, bijvoorbeeld `jesse/issue2`.
- Commits volgen [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), bijvoorbeeld `feat(scene): add basket`.
- Elke commit bevat `Refs #N`. De laatste commit van een issue bevat `Fixes #N` en een eigen reflectie.
- Werk komt in `main` via een pull request, na een review door de andere.

## Gebruikte technologie

- [Three.js](https://threejs.org) voor de 3D-scène
- [Vue](https://vuejs.org) voor de interface bovenop de scène
- [Vite](https://vite.dev) als ontwikkelserver en build-tool
- [Vercel](https://vercel.com) om de frontend online te zetten

## 3D Asset Credits

### Lowpoly Basketball Stadium

- Creator: Awbmegames
- Source: https://sketchfab.com/3d-models/lowpoly-basketball-stadium-1f2c5252ba1347258487e20a7bcebedb
- License: CC BY 4.0
- License URL: https://creativecommons.org/licenses/by/4.0/
- Modifications: Original GLB file included without modifications.