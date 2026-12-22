// Maten van het veld, opgemeten in het 3D-model (#34).
// Het veld ligt in de lengte langs z; de middenlijn ligt op z = 0.

// De twee ringen (midden van de ring)
export const RINGEN = [
  { x: 0.15, y: 3.95, z: 13.65 },
  { x: 0.15, y: 3.95, z: -13.65 },
];

// De driepuntlijn bij de basket op +z, als punten [x, z] van de top van de boog naar de hoek.
// Links en rechts zijn gelijk (x wordt gespiegeld); bij de andere basket wordt z gespiegeld.
export const DRIEPUNTBOOG = [
  [0, 5.45],
  [1.0, 5.6],
  [2.0, 6.05],
  [2.9, 6.6],
  [3.8, 7.4],
  [4.5, 8.4],
  [5.0, 9.4],
  [5.25, 10.4],
  [5.35, 11.5],
  [5.35, 14.5], // tot aan de achterlijn
];