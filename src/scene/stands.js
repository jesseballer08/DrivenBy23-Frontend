import * as THREE from 'three';

const COURT_LENGTH = 28.65;
const COURT_WIDTH = 15.24;
const ROW_COUNT = 10;
const ROW_HEIGHT = 0.75;
const ROW_DEPTH = 1.5;
const COURT_CLEARANCE = 2.5;
const CORNER_SEAM = 0.002;
const BOTTOM_MATERIAL = new THREE.MeshStandardMaterial({ color: 0x171717 });
const ROW_MATERIALS = [
  [0x202020, 0x343434],
  [0x222222, 0x383838],
  [0x1e1e1e, 0x363636],
  [0x212121, 0x3a3a3a],
].map(([sideColor, topColor]) => {
  const sideMaterial = new THREE.MeshStandardMaterial({ color: sideColor });
  const topMaterial = new THREE.MeshStandardMaterial({ color: topColor });

  return [
    sideMaterial,
    sideMaterial,
    topMaterial,
    BOTTOM_MATERIAL,
    sideMaterial,
    sideMaterial,
  ];
});

export function createStands() {
  const stands = new THREE.Group();
  const halfLength = COURT_LENGTH / 2;
  const halfWidth = COURT_WIDTH / 2;

  for (let row = 0; row < ROW_COUNT; row += 1) {
    const materials = ROW_MATERIALS[row % ROW_MATERIALS.length];
    const height = ROW_HEIGHT / 2 + row * ROW_HEIGHT;
    const distanceFromCourt = COURT_CLEARANCE + row * ROW_DEPTH;
    const sideDistance =
      halfWidth + distanceFromCourt + ROW_DEPTH / 2;
    const endDistance =
      halfLength + distanceFromCourt + ROW_DEPTH / 2;
    const sideLength =
      COURT_LENGTH + 2 * (distanceFromCourt + ROW_DEPTH);
    const endWidth =
      COURT_WIDTH + 2 * distanceFromCourt - CORNER_SEAM;
    const sideGeometry = new THREE.BoxGeometry(
      sideLength,
      ROW_HEIGHT,
      ROW_DEPTH
    );
    const endGeometry = new THREE.BoxGeometry(
      ROW_DEPTH,
      ROW_HEIGHT,
      endWidth
    );

    for (const side of [-1, 1]) {
      const sideRow = new THREE.Mesh(sideGeometry, materials);
      sideRow.position.set(0, height, side * sideDistance);
      stands.add(sideRow);

      const endRow = new THREE.Mesh(endGeometry, materials);
      endRow.position.set(side * endDistance, height, 0);
      stands.add(endRow);
    }
  }

  return stands;
}
