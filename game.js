import * as THREE from 'three';
import { GLTFLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { Inventory } from './inventory.js'; 
import { WorldItemsManager } from './worldItems.js';

// --- 1. CONFIGURAÇÃO E INVENTÁRIO ---
const scene = new THREE.Scene();
const inventory = new Inventory();
const worldItems = new WorldItemsManager(scene);
scene.background = new THREE.Color(0x333333);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const loader = new GLTFLoader();
const objectsWithCollision = [];

// Variáveis de Controle de Loot (Hold E)
let searchTime = 0;
const searchDuration = 5000; // 5 segundos em ms
let isSearching = false;
let currentLootTarget = null;

// --- 2. ILUMINAÇÃO ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);
const sunLight = new THREE.DirectionalLight(0xffffff, 1.2);
sunLight.position.set(10, 20, 10);
sunLight.castShadow = true;
scene.add(sunLight);

// --- 3. AMBIENTE E CIDADE ---
const floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ color: 0x222222 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

worldItems.init(20, 40); 

loader.load('cidade.glb', (gltf) => {
    const city = gltf.scene;
    scene.add(city);
    city.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            objectsWithCollision.push(new THREE.Box3().setFromObject(child));
        }
    });
});

// --- 4. JOGADOR ---
const playerGroup = new THREE.Group();
scene.add(playerGroup);
const cameraPivot = new THREE.Object3D();
cameraPivot.position.y = 1.7;
playerGroup.add(cameraPivot);

let cameraDistance = 4;
camera.position.set(0, 0, cameraDistance);
cameraPivot.add(camera);

let playerModel, mixer, playerAction, playerBoundingBox;
const clock = new THREE.Clock();
const playerSize = new THREE.Vector3(0.6, 1.8, 0.6);

loader.load('personagem_novo.glb', (gltf) => {
    playerModel = gltf.scene;
    playerModel.position.y = 1.0;
    playerGroup.add(playerModel);
    if (gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(playerModel);
        playerAction = mixer.clipAction(gltf.animations[0]);
        playerAction.play();
        playerAction.setEffectiveTimeScale(0);
    }
    playerBoundingBox = new THREE.Box3();
});

// --- 5. CONTROLES E INTERAÇÃO ---
const keys = {};

document.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    
    // Inicia a busca se pressionar E perto de um item
    if (e.code === 'KeyE' && !inventory.isOpen) {
        startInteraction();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    
    // Cancela a busca se soltar E
    if (e.code === 'KeyE') {
        cancelInteraction();
    }
});

renderer.domElement.addEventListener('click', () => renderer.domElement.requestPointerLock());

document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === renderer.domElement) {
        cameraPivot.rotation.y -= e.movementX * 0.003;
    }
});

document.addEventListener('wheel', (e) => {
    cameraDistance = Math.max(1.5, Math.min(cameraDistance + e.deltaY * 0.005, 10));
    camera.position.z = cameraDistance;
});

// Lógica de Interação (Hold E)
function startInteraction() {
    for (let i = worldItems.collectables.length - 1; i >= 0; i--) {
        const item = worldItems.collectables[i];
        const dist = playerGroup.position.distanceTo(item.position);

        if (dist < 2.5) {
            currentLootTarget = item;
            isSearching = true;
            document.getElementById('loot-spinner').style.display = 'flex';
            break;
        }
    }
}

function cancelInteraction() {
    isSearching = false;
    searchTime = 0;
    currentLootTarget = null;
    document.getElementById('loot-spinner').style.display = 'none';
    updateSpinnerUI(0);
}

function updateSpinnerUI(progress) {
    const fill = document.getElementById('spinner-fill');
    if (fill) fill.style.background = `conic-gradient(#b8860b ${progress}%, transparent 0%)`;
}

// --- 6. ATUALIZAÇÃO ---
function checkCollision(pos) {
    if (!playerBoundingBox) return false;
    const testBox = new THREE.Box3().setFromCenterAndSize(pos.clone().add(new THREE.Vector3(0, 0.9, 0)), playerSize);
    return objectsWithCollision.some(obj => testBox.intersectsBox(obj));
}

function update() {
    const delta = clock.getDelta();
    if (mixer) mixer.update(delta);

    // Lógica do Spinner de Loot
    if (isSearching && currentLootTarget) {
        searchTime += delta * 1000; // Converte delta para ms
        const progress = (searchTime / searchDuration) * 100;
        updateSpinnerUI(progress);

        if (searchTime >= searchDuration) {
            inventory.openContainer(currentLootTarget); // Abre container e mochila
            cancelInteraction();
        }
    }

    // Bloqueia movimento se estiver vasculhando ou com inventário aberto
    if (!playerModel || !playerBoundingBox || isSearching || inventory.isOpen) {
        if (playerAction) playerAction.setEffectiveTimeScale(0);
        return;
    }

    let moveX = 0, moveZ = 0;
    if (keys['KeyW']) moveZ -= 1;
    if (keys['KeyS']) moveZ += 1;
    if (keys['KeyA']) moveX -= 1;
    if (keys['KeyD']) moveX += 1;

    if (moveX !== 0 || moveZ !== 0) {
        const dir = new THREE.Vector3(moveX, 0, moveZ).normalize();
        dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraPivot.rotation.y);
        const nextPos = playerGroup.position.clone().addScaledVector(dir, 0.15);
        if (!checkCollision(nextPos)) playerGroup.position.copy(nextPos);
        playerModel.rotation.y = Math.atan2(dir.x, dir.z);
        if (playerAction) playerAction.setEffectiveTimeScale(1);
    } else {
        if (playerAction) playerAction.setEffectiveTimeScale(0);
    }
    playerBoundingBox.setFromCenterAndSize(playerGroup.position.clone().add(new THREE.Vector3(0, 0.9, 0)), playerSize);
}

function animate() {
    requestAnimationFrame(animate);
    update();
    renderer.render(scene, camera);
}
animate();