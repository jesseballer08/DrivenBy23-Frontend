import * as THREE from 'three';

const COURT_LENGTH = 28.65;
const COURT_WIDTH = 15.24;
const FLOOR_HEIGHT = 0.1;
const LINE_WIDTH = 0.08;
const PAINT_Y = FLOOR_HEIGHT / 2 + 0.001;
const LINE_Y = FLOOR_HEIGHT / 2 + 0.003;
const LINE_LAYER_GAP = 0.0005;

export function createCourt() {
  const court = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(COURT_LENGTH, FLOOR_HEIGHT, COURT_WIDTH),
    new THREE.MeshStandardMaterial({ color: 0xc58a4a })
  );
  court.add(floor);

  const paintMaterial = new THREE.MeshStandardMaterial({ color: 0xb53131 });
  const paintDepth = 5.79;
  const paintWidth = 4.88;
  const halfLength = COURT_LENGTH / 2;
  const halfWidth = COURT_WIDTH / 2;

  for (const side of [-1, 1]) {
    const paint = new THREE.Mesh(
      new THREE.PlaneGeometry(paintDepth, paintWidth),
      paintMaterial
    );
    paint.rotation.x = -Math.PI / 2;
    paint.position.set(side * (halfLength - paintDepth / 2), PAINT_Y, 0);
    court.add(paint);
  }

  const lineMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
  let markingCount = 0;

  function nextLineY() {
    const y = LINE_Y + markingCount * LINE_LAYER_GAP;
    markingCount += 1;
    return y;
  }

  function addStripe(x, z, width, depth) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      lineMaterial
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(x, nextLineY(), z);
    court.add(stripe);
  }

  function addCircle(x, z, radius) {
    const circle = new THREE.Mesh(
      new THREE.RingGeometry(
        radius - LINE_WIDTH / 2,
        radius + LINE_WIDTH / 2,
        64
      ),
      lineMaterial
    );
    circle.rotation.x = -Math.PI / 2;
    circle.position.set(x, nextLineY(), z);
    court.add(circle);
  }

  function addArc(x, z, radius, startAngle, endAngle) {
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(
        radius - LINE_WIDTH / 2,
        radius + LINE_WIDTH / 2,
        64,
        1,
        startAngle,
        endAngle - startAngle
      ),
      lineMaterial
    );
    arc.rotation.x = -Math.PI / 2;
    arc.position.set(x, nextLineY(), z);
    court.add(arc);
  }

  function addThreePointLine(side, basketX, cornerDistance, radius) {
    const arcAngle = Math.asin(cornerDistance / radius);
    const arcEndX =
      side * (basketX - Math.sqrt(radius ** 2 - cornerDistance ** 2));
    const straightLength = halfLength - Math.abs(arcEndX);

    for (const corner of [-1, 1]) {
      addStripe(
        (side * halfLength + arcEndX) / 2,
        corner * cornerDistance,
        straightLength,
        LINE_WIDTH
      );
    }

    const startAngle = side === 1 ? Math.PI - arcAngle : -arcAngle;
    addArc(
      side * basketX,
      0,
      radius,
      startAngle,
      startAngle + 2 * arcAngle
    );
  }

  addStripe(0, -halfWidth + LINE_WIDTH / 2, COURT_LENGTH, LINE_WIDTH);
  addStripe(0, halfWidth - LINE_WIDTH / 2, COURT_LENGTH, LINE_WIDTH);
  addStripe(-halfLength + LINE_WIDTH / 2, 0, LINE_WIDTH, COURT_WIDTH);
  addStripe(halfLength - LINE_WIDTH / 2, 0, LINE_WIDTH, COURT_WIDTH);

  addStripe(0, 0, LINE_WIDTH, COURT_WIDTH);
  addCircle(0, 0, 1.83);

  const freeThrowDistance = 5.79;
  const freeThrowLineX = halfLength - freeThrowDistance;
  const freeThrowArcStart = Math.PI / 2;
  for (const side of [-1, 1]) {
    const paintCenterX = side * (halfLength - paintDepth / 2);
    const freeThrowX = side * freeThrowLineX;

    addStripe(paintCenterX, -paintWidth / 2, paintDepth, LINE_WIDTH);
    addStripe(paintCenterX, paintWidth / 2, paintDepth, LINE_WIDTH);
    addStripe(freeThrowX, 0, LINE_WIDTH, paintWidth);

    const arcStart = side === 1 ? freeThrowArcStart : -freeThrowArcStart;
    addArc(freeThrowX, 0, 1.83, arcStart, arcStart + Math.PI);

    const basketX = halfLength - 1.575;
    addThreePointLine(side, basketX, 6.70, 7.24);
  }

  return court;
}
