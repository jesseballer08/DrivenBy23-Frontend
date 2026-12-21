import './style.css';
import { createApp } from 'vue';
import App from './ui/App.vue';
import { createSetup } from './scene/setup.js';
import { createCourt } from './scene/court.js';
import { createStands } from './scene/stands.js';
import { addLights } from './scene/lights.js';
import { years } from './data/years.js';

// Tijdelijke test: toont de inhoud van alle kampioensjaren in de console
console.log(years);

createApp(App).mount('#app');

// Scene, camera, renderer en besturing aanmaken in <div id="scene">
const container = document.querySelector('#scene');
const { scene, camera, renderer, controls } = createSetup(container);

scene.add(createCourt());
scene.add(createStands());
addLights(scene);
camera.position.set(18, 22, 31);
controls.target.set(0, 4, 0);
controls.update();

// Animatielus: wordt elke frame opnieuw uitgevoerd (ongeveer 60 keer per seconde)
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});