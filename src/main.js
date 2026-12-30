import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as THREE from 'three';
import './style.css';
import { addGeoMap } from './geo-map.js';

// ------------------------------------
// 1. DOM ELEMENTS
// ------------------------------------

const root = document.querySelector('#game');
const loading = document.querySelector('#loading');

// ------------------------------------
// 2. SCENE
// ------------------------------------

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x9fc1d0);
scene.fog = new THREE.Fog(0x9fc1d0, 180, 350);

// ------------------------------------
// 3. CAMERA
// ------------------------------------

const camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    500
);

// Overview position to inspect the geographical map
camera.position.set(0, 110, 125);


// ------------------------------------
// 4. RENDERER
// ------------------------------------

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));

renderer.setSize(
    window.innerWidth,
    window.innerHeight
);

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

root.prepend(renderer.domElement);
// ------------------------------------
// CAMERA CONTROLS
// ------------------------------------

const controls = new OrbitControls(camera, renderer.domElement);

controls.enableDamping = true;
controls.dampingFactor = 0.08;

controls.enableZoom = true;
controls.minDistance = 3;
controls.maxDistance = 300;

controls.enablePan = true;

controls.target.set(0, 0, 0);
controls.update();

// ------------------------------------
// 5. LIGHTING
// ------------------------------------

const hemisphereLight = new THREE.HemisphereLight(
    0xdceeff,
    0x65705c,
    2.0
);

scene.add(hemisphereLight);

const sunlight = new THREE.DirectionalLight(
    0xffe1b3,
    3.0
);

sunlight.position.set(-24, 38, 18);

scene.add(sunlight);

// ------------------------------------
// 6. LOAD REAL KONNAGAR MAP
// ------------------------------------

async function initializeMap() {
    try {
        console.log('Initializing Konnagar 3D...');

        await addGeoMap(scene);

        console.log('Konnagar geographical map loaded successfully.');
    } catch (error) {
        console.error('Konnagar map loading failed:', error);
    } finally {
        if (loading) {
            loading.classList.add('done');
        }
    }
}

initializeMap();

// ------------------------------------
// 7. RESPONSIVE WINDOW
// ------------------------------------

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});

// ------------------------------------
// 8. ANIMATION LOOP
// ------------------------------------

function animate() {
    requestAnimationFrame(animate);

    controls.update();

    renderer.render(scene, camera);
}

animate();