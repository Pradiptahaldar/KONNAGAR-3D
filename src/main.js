import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';
import './style.css';

const root = document.querySelector('#game');
const loading = document.querySelector('#loading');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc1d0);
scene.fog = new THREE.Fog(0x9fc1d0, 42, 125);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 220);
camera.position.set(0, 3.1, 7);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdceeff, 0x65705c, 2.0));
const sun = new THREE.DirectionalLight(0xffe1b3, 3.0);
sun.position.set(-24, 38, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -45; sun.shadow.camera.right = 45;
sun.shadow.camera.top = 45; sun.shadow.camera.bottom = -45;
scene.add(sun);

const mats = {
  grass: new THREE.MeshStandardMaterial({ color: 0x718b60, roughness: 1 }),
  asphalt: new THREE.MeshStandardMaterial({ color: 0x343b3d, roughness: 1 }),
  pavement: new THREE.MeshStandardMaterial({ color: 0xb7ad98, roughness: 1 }),
  white: new THREE.MeshStandardMaterial({ color: 0xe6dfce, roughness: 0.9 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xd7a94d, roughness: 0.9 }),
  brick: new THREE.MeshStandardMaterial({ color: 0xb66e52, roughness: 0.95 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x6d8d9d, roughness: 0.9 }),
  green: new THREE.MeshStandardMaterial({ color: 0x8a9a70, roughness: 0.95 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x343b3d, roughness: 0.8 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x6c9ba5, roughness: 0.25, metalness: 0.15 })
};

function box(w, h, d, material, x, y, z, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

// Prototype block: deliberately schematic until verified Konnagar map data is added.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), mats.grass);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Main road and pavements.
box(13, 0.08, 150, mats.asphalt, 0, 0.04, 0, false);
box(2.1, 0.12, 150, mats.pavement, -7.55, 0.06, 0, false);
box(2.1, 0.12, 150, mats.pavement, 7.55, 0.06, 0, false);
for (let z = -68; z <= 68; z += 12) box(0.16, 0.025, 5.2, mats.yellow, 0, 0.095, z, false);

// Side lanes and lane junction.
box(95, 0.08, 9, mats.asphalt, 0, 0.04, -27, false);
box(95, 0.12, 1.5, mats.pavement, 0, 0.06, -32.3, false);
box(95, 0.12, 1.5, mats.pavement, 0, 0.06, -21.7, false);

// Buildings with simple storefronts, windows and roofs.
const buildingColliders = [];
function building(x, z, w, d, h, material, label = false) {
  const body = box(w, h, d, material, x, h / 2 + 0.12, z);
  buildingColliders.push(new THREE.Box3().setFromObject(body).expandByScalar(0.45));
  box(w + 0.25, 0.28, d + 0.25, mats.dark, x, h + 0.26, z);
  const frontZ = z + d / 2 + 0.012;
  const rows = Math.max(1, Math.floor((h - 1.1) / 1.8));
  for (let r = 0; r < rows; r++) {
    for (let c = -1; c <= 1; c++) {
      box(0.72, 0.85, 0.045, mats.glass, x + c * (w / 3.5), 1.25 + r * 1.65, frontZ);
    }
  }
  if (label) {
    box(w * 0.78, 0.42, 0.12, mats.yellow, x, 1.05, frontZ + 0.09);
  }
}
const palette = [mats.white, mats.brick, mats.blue, mats.green];
for (let side of [-1, 1]) {
  for (let i = 0; i < 7; i++) {
    const x = side * (12.5 + (i % 2) * 1.2);
    const z = -54 + i * 17;
    building(x, z, 7.5 + (i % 3), 9 + (i % 2) * 2, 5 + (i % 3) * 1.5, palette[(i + (side === 1 ? 1 : 0)) % palette.length], i === 2);
  }
}

// Trees along the street.
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x66503b });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x426b48, roughness: 1 });
function tree(x, z, scale = 1) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.13 * scale, .2 * scale, 1.6 * scale, 7), trunkMat);
  trunk.position.set(x, .8 * scale, z); trunk.castShadow = true; scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.05 * scale, 9, 7), leafMat);
  crown.position.set(x, 2.0 * scale, z); crown.castShadow = true; scene.add(crown);
}
for (let z = -62; z <= 62; z += 15) { tree(-10.5, z, .9); tree(10.5, z + 5, 1.0); }

// Streetlights.
const poleMat = new THREE.MeshStandardMaterial({ color: 0x3e4545, metalness: .5, roughness: .5 });
for (let z = -55; z <= 55; z += 22) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.055, .075, 4.3, 8), poleMat);
  pole.position.set(-6.5, 2.15, z); scene.add(pole);
  box(.8, .09, .18, mats.yellow, -6.2, 4.25, z, false);
}

// Player character
const player = new THREE.Group();
player.position.set(0, 0, 8);
scene.add(player);

// Character loader
const loader = new GLTFLoader();

let characterMixer = null;
let characterActions = {};
let currentCharacterAction = null;
let characterReady = false;

loader.load(
  '/assets/characters/male_character.glb',

  (gltf) => {
    const character = gltf.scene;

    // Enable shadows
    character.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // Normalize character height
    const initialBox = new THREE.Box3().setFromObject(character);
    const initialSize = new THREE.Vector3();
    initialBox.getSize(initialSize);

    const targetHeight = 1.8;
    const scale = targetHeight / initialSize.y;

    character.scale.setScalar(scale);

    // Place character on the ground and center it
    const scaledBox = new THREE.Box3().setFromObject(character);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);

    character.position.x -= center.x;
    character.position.z -= center.z;
    character.position.y -= scaledBox.min.y;

    player.add(character);

    // Animation setup
    if (gltf.animations.length > 0) {
      characterMixer = new THREE.AnimationMixer(character);

      console.log(
        'Available character animations:',
        gltf.animations.map((clip) => clip.name)
      );

      for (const clip of gltf.animations) {
        const name = clip.name.toLowerCase();

        if (/idle|stand|breath/.test(name)) {
          characterActions.idle = characterMixer.clipAction(clip);
        } else if (/walk/.test(name)) {
          characterActions.walk = characterMixer.clipAction(clip);
        } else if (/run|sprint/.test(name)) {
          characterActions.run = characterMixer.clipAction(clip);
        }
      }

      if (characterActions.idle) {
        currentCharacterAction = characterActions.idle;
        currentCharacterAction.play();
      }
    }

    characterReady = true;
    console.log('Male character loaded successfully.');
  },

  undefined,

  (error) => {
    console.error('Failed to load male character:', error);
  }
);

// Camera and movement.
let yaw = 0;
let pitch = 0.18;
const keys = new Set();
const velocity = new THREE.Vector3();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const clock = new THREE.Clock();
let dragging = false, lastX = 0, lastY = 0;
let joystickX = 0, joystickY = 0, running = false;

addEventListener('keydown', e => {
  keys.add(e.code);
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

renderer.domElement.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button === 0) {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    renderer.domElement.setPointerCapture(e.pointerId);
  }
});
renderer.domElement.addEventListener('pointermove', e => {
  if (!dragging) return;
  yaw -= (e.clientX - lastX) * .004;
  pitch = THREE.MathUtils.clamp(pitch + (e.clientY - lastY) * .003, -.05, .65);
  lastX = e.clientX; lastY = e.clientY;
});
renderer.domElement.addEventListener('pointerup', e => {
  if (e.pointerType === 'mouse') {
    dragging = false;
  }
});
renderer.domElement.addEventListener('pointercancel', () => dragging = false);

// Touch look: drag on the right half of the screen.
let touchLookId = null;
renderer.domElement.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' && e.clientX > innerWidth * .42) {
    touchLookId = e.pointerId; lastX = e.clientX; lastY = e.clientY;
  }
});
renderer.domElement.addEventListener('pointermove', e => {
  if (e.pointerId !== touchLookId) return;
  yaw -= (e.clientX - lastX) * .005;
  pitch = THREE.MathUtils.clamp(pitch + (e.clientY - lastY) * .003, -.05, .65);
  lastX = e.clientX; lastY = e.clientY;
});
renderer.domElement.addEventListener('pointerup', e => { if (e.pointerId === touchLookId) touchLookId = null; });

// On-screen joystick.
const joystick = document.querySelector('#joystick');
const stick = document.querySelector('#stick');
let joyPointer = null;
function setJoystick(e) {
  const r = joystick.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2);
  const dy = e.clientY - (r.top + r.height / 2);
  const max = 34, len = Math.hypot(dx, dy) || 1, scale = Math.min(1, max / len);
  joystickX = dx * scale / max;
  joystickY = dy * scale / max;
  stick.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
}
joystick.addEventListener('pointerdown', e => { joyPointer = e.pointerId; joystick.setPointerCapture(e.pointerId); setJoystick(e); });
joystick.addEventListener('pointermove', e => { if (e.pointerId === joyPointer) setJoystick(e); });
function resetJoy() { joyPointer = null; joystickX = 0; joystickY = 0; stick.style.transform = ''; }
joystick.addEventListener('pointerup', resetJoy);
joystick.addEventListener('pointercancel', resetJoy);

function blockedAt(pos) {
  const probe = new THREE.Box3(
    new THREE.Vector3(pos.x - .38, 0, pos.z - .38),
    new THREE.Vector3(pos.x + .38, 1.9, pos.z + .38)
  );
  return buildingColliders.some(b => b.intersectsBox(probe));
}

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), .04);

  if (characterMixer) {
    characterMixer.update(dt);
  }
  const inputX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + joystickX;
  const inputZ = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + joystickY;
  running = keys.has('ShiftLeft') || keys.has('ShiftRight');
  forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  right.set(Math.cos(yaw), 0, -Math.sin(yaw));
  velocity.set(0, 0, 0);
  velocity.addScaledVector(right, inputX);
  velocity.addScaledVector(forward, -inputZ);
  if (velocity.lengthSq() > 1) velocity.normalize();
  // Character animation state
  let nextAction = characterActions.idle;

  if (velocity.lengthSq() > 0.01) {
    nextAction = running
      ? (characterActions.run || characterActions.walk || characterActions.idle)
      : (characterActions.walk || characterActions.idle);
  }

  if (nextAction && nextAction !== currentCharacterAction) {
    currentCharacterAction?.fadeOut(0.2);
    nextAction.reset().fadeIn(0.2).play();
    currentCharacterAction = nextAction;
  }
  const speed = running ? 8.2 : 4.4;
  const next = player.position.clone().addScaledVector(velocity, speed * dt);
  next.x = THREE.MathUtils.clamp(next.x, -5.7, 5.7);
  next.z = THREE.MathUtils.clamp(next.z, -72, 72);
  if (!blockedAt(next)) player.position.copy(next);
  if (velocity.lengthSq() > .01) player.rotation.y = Math.atan2(velocity.x, velocity.z);

  const target = player.position.clone().add(new THREE.Vector3(0, 1.45, 0));
  const distance = 6.2;
  const camOffset = new THREE.Vector3(Math.sin(yaw) * distance, 2.5 + pitch * 2.0, Math.cos(yaw) * distance);
  camera.position.lerp(target.clone().add(camOffset), 1 - Math.pow(.001, dt));
  camera.lookAt(target);

  renderer.render(scene, camera);
}
animate();
setTimeout(() => loading.classList.add('done'), 500);
