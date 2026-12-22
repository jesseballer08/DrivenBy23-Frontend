// De onzichtbare grens rond het veld (opgemeten in het 3D-model, in meter).
// Binnen deze grens kan de bezoeker rondlopen; de tribunes en muren liggen erbuiten.

// Elk punt is [z, x]: op afstand z van de middenlijn mag je tot x opzij lopen (links én rechts).
// Tussen twee punten trekken we een rechte lijn.
export const FLOOR_EDGE = [
  [0, 12],
  [6, 12],
  [8, 11.5],
  [10, 11.25],
  [11, 10.75],
  [12, 10.5],
  [13, 10],
  [14, 9.3],
  [15, 8.75],
  [16, 8],
  [17, 6.75],
  [18, 5.25],
];

// Afstand die de bezoeker van de grens en van obstakels houdt (hij is geen punt, maar een persoon)
export const MARGIN = 0.4;

// Dingen op de vloer waar je niet door kan lopen
export const OBSTACLES = [
  // De rode stoeltjes langs de zijlijn (aan beide kanten van de middenlijn)
  { type: 'rect', minX: -9.3, maxX: -8.6, minZ: 3.3, maxZ: 11.3 },
  { type: 'rect', minX: -9.3, maxX: -8.6, minZ: -11.3, maxZ: -3.3 },
  // De palen van de twee baskets
  { type: 'circle', x: 0.15, z: 14.2, r: 0.6 },
  { type: 'circle', x: 0.15, z: -14.2, r: 0.6 },
];

// Hoogtes
export const FLOOR_Y = 0.15; // hoogte van de vloer
export const EYE_HEIGHT = 1.8; // ooghoogte van de bezoeker boven de vloer

// Startplek na "BETREED DE ARENA": op het veld, met zicht op de banners
export const SPAWN = {
  x: -6,
  z: 0,
  yaw: -Math.PI / 2, // kijkrichting links/rechts: naar de banners aan de overkant
  pitch: 0.35, // kijkrichting omhoog/omlaag: een beetje omhoog
};