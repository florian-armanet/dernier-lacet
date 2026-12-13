import * as THREE from 'three';
import { ENGINE_VERSION } from './engine';

// Step 1 placeholder: proves the Vite + TypeScript + Three.js toolchain works.
const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const hud = document.querySelector<HTMLDivElement>('#hud')!;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfe6f2);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
camera.position.set(0, 3, 8);
camera.lookAt(0, 0, 0);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(8, 200),
  new THREE.MeshToonMaterial({ color: 0x5a5f66 }),
);
road.rotation.x = -Math.PI / 2;
scene.add(road);

const rider = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.3, 1, 4, 8),
  new THREE.MeshToonMaterial({ color: 0xe0442e }),
);
rider.position.y = 0.8;
scene.add(rider);

scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(5, 10, 5);
scene.add(sun);

hud.textContent = `Dernier Lacet — prototype (moteur ${ENGINE_VERSION})`;

function resize(): void {
  const { innerWidth: w, innerHeight: h } = window;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop((time) => {
  rider.rotation.y = time / 1000;
  renderer.render(scene, camera);
});
