# Driven by 23 — De kampioensbanners als tijdlijn

Een interactieve Three.js-ervaring over Michael Jordans zes kampioensjaren met de Chicago Bulls. In de nok van een 3D-arena hangen zes banners. De bezoeker opent de jaren één voor één, ziet op de jumbotron een korte scène en ontdekt per jaar één statistiek. Op het einde laat de bezoeker een eigen boodschap achter en neemt hij zijn laatste shot.

Project voor **Build: Digital Products** door Jesse en Denzel.

## Project starten

Je hebt [Node.js](https://nodejs.org) nodig.

    git clone https://github.com/jesseballer08/DrivenBy23-BuildDigitalProducts.git
    cd DrivenBy23-BuildDigitalProducts
    npm install
    npm run dev

Open daarna http://localhost:5173 in je browser.

## Mapstructuur

| Map of bestand | Wat staat erin |
|---|---|
| `index.html` | De pagina waarin de scène draait |
| `public/` | Bestanden die ongewijzigd naar de browser gaan: textures, 3D-modellen, lettertypes |
| `src/main.js` | Startpunt: zet de scène op en koppelt alle onderdelen |
| `src/style.css` | Algemene opmaak |
| `src/scene/` | 3D-onderdelen: arena, veld, tribunes, basket, banners, jumbotron, licht |
| `src/data/` | Inhoud per kampioensjaar: teksten en statistieken |
| `src/ui/` | HTML-onderdelen bovenop het canvas, zoals de jaarknoppen |

## Werkwijze

- Elk stuk werk start als issue op het [project-bord](https://github.com/users/jesseballer08/projects/3).
- Per issue een eigen branch: `naam/issueN`, bijvoorbeeld `jesse/issue2`.
- Commits volgen [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), bijvoorbeeld `feat(scene): add basket`.
- Elke commit bevat `Refs #N`. De laatste commit van een issue bevat `Fixes #N` en een eigen reflectie.
- Werk komt in `main` via een pull request, na een review door de andere.

## Gebruikte technologie

- [Three.js](https://threejs.org) voor de 3D-scène
- [Vite](https://vite.dev) als ontwikkelserver

## 3D Asset Credits

### Lowpoly Basketball Stadium

- Creator: Awbmegames
- Source: https://sketchfab.com/3d-models/lowpoly-basketball-stadium-1f2c5252ba1347258487e20a7bcebedb
- License: CC BY 4.0
- License URL: https://creativecommons.org/licenses/by/4.0/
- Modifications: Original GLB file included without modifications.