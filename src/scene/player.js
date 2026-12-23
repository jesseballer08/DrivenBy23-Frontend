import * as THREE from 'three';

// Een gestileerde basketbalspeler uit eenvoudige vormen (#34, #35).
// Bewust geen gezicht of naam: alleen een shirtkleur en een rugnummer,
// en een donkere "etalagepop"-kleur, zodat het geen echte persoon nabootst.

const HUID = 0x3a3a3a;
const WIT = 0xffffff;
const RING_STRAAL = 0.7; // ring onder de voeten

// Maakt een texture met een wit rugnummer met zwarte rand (doorzichtige achtergrond)
function maakNummerTexture(nummer) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 170px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#000000';
  ctx.strokeText(nummer, 128, 140);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(nummer, 128, 140);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Maakt een speler. Zet zelf de positie; hij staat met zijn voeten op y = 0 (van de groep).
// userData: lichaam (springt en draait mee), armen (draaien rond de schouder), ring, armHoek
export function maakSpeler({ nummer, shirtKleur, ringKleur = shirtKleur }) {
  const speler = new THREE.Group();

  // Alles wat mee springt en draait, zit in "lichaam"; de ring blijft op de vloer
  const lichaam = new THREE.Group();
  speler.add(lichaam);

  const shirt = new THREE.MeshStandardMaterial({ color: shirtKleur, roughness: 0.7 });
  const huid = new THREE.MeshStandardMaterial({ color: HUID, roughness: 0.8 });
  const wit = new THREE.MeshStandardMaterial({ color: WIT, roughness: 0.6 });

  // Schoenen en benen
  for (const kant of [-1, 1]) {
    const schoen = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.28), wit);
    schoen.position.set(kant * 0.13, 0.045, 0.04);
    const been = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.8, 12), huid);
    been.position.set(kant * 0.13, 0.49, 0);
    lichaam.add(schoen, been);
  }

  // Broek, shirt, nek en hoofd
  const broek = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.38, 16), shirt);
  broek.position.y = 0.97;
  const romp = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.25, 0.62, 16), shirt);
  romp.position.y = 1.45;
  const nek = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.14, 10), huid);
  nek.position.y = 1.82;
  const hoofd = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), huid);
  hoofd.position.y = 1.97;
  lichaam.add(broek, romp, nek, hoofd);

  // Rugnummer voor en achter op het shirt
  const nummerMateriaal = new THREE.MeshBasicMaterial({
    map: maakNummerTexture(nummer),
    transparent: true,
    alphaTest: 0.1,
  });
  const voorkant = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), nummerMateriaal);
  voorkant.position.set(0, 1.47, 0.275);
  const achterkant = voorkant.clone();
  achterkant.position.z = -0.275;
  achterkant.rotation.y = Math.PI;
  lichaam.add(voorkant, achterkant);

  // Armen: ze draaien rond de schouder, zodat ze omhoog of naar voren kunnen
  const armen = [];
  for (const kant of [-1, 1]) {
    const schouder = new THREE.Group();
    schouder.position.set(kant * 0.36, 1.7, 0);
    schouder.rotation.z = kant * 0.12; // een beetje van het lichaam af

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.68, 10), huid);
    arm.position.y = -0.34; // hangt onder de schouder
    const mouw = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.18, 10), shirt);
    mouw.position.y = -0.07;

    schouder.add(arm, mouw);
    lichaam.add(schouder);
    armen.push(schouder);
  }

  // Lichtende ring onder de voeten
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(RING_STRAAL * 0.8, RING_STRAAL, 48),
    new THREE.MeshBasicMaterial({
      color: ringKleur,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  ring.rotation.x = -Math.PI / 2; // plat op de vloer
  ring.position.y = 0.02;
  speler.add(ring);

  speler.userData.lichaam = lichaam;
  speler.userData.armen = armen;
  speler.userData.ring = ring;
  speler.userData.armHoek = 0;

  return speler;
}