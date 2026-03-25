import * as THREE from 'three';
import { GLTFLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

export class PlayerManager { 
    constructor(scene, cameraPivot) {
        this.group = new THREE.Group();
        scene.add(this.group);
        
        this.model = null;
        this.mixer = null;
        this.action = null;
        this.boundingBox = new THREE.Box3();
        this.size = new THREE.Vector3(0.6, 1.8, 0.6);
        this.speed = 0.15; // Velocidade de movimento
        
        // CORREÇÃO: Adiciona o pivot ao grupo para a câmera seguir o jogador
        this.group.add(cameraPivot);
        this.cameraPivot = cameraPivot;
    }

    load(url) {
        const loader = new GLTFLoader();
        loader.load(url, (gltf) => {
            this.model = gltf.scene;
            this.model.position.y = 1.0; // Sua altura preferida
            this.group.add(this.model);
            
            if (gltf.animations.length > 0) {
                this.mixer = new THREE.AnimationMixer(this.model);
                this.action = this.mixer.clipAction(gltf.animations[0]);
                this.action.play();
                this.action.setEffectiveTimeScale(0);
            }
        });
    }

    // NOVA FUNÇÃO: Move o personagem e checa colisão
    update(delta, keys, physics, isBusy) {
        if (this.mixer) this.mixer.update(delta);

        // Se estiver no inventário ou vasculhando, não move
        if (!this.model || isBusy) {
            if (this.action) this.action.setEffectiveTimeScale(0);
            return;
        }

        let moveX = 0, moveZ = 0;
        if (keys['KeyW']) moveZ -= 1;
        if (keys['KeyS']) moveZ += 1;
        if (keys['KeyA']) moveX -= 1;
        if (keys['KeyD']) moveX += 1;

        if (moveX !== 0 || moveZ !== 0) {
            const dir = new THREE.Vector3(moveX, 0, moveZ).normalize();
            // Move baseado para onde a câmera está apontando
            dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.cameraPivot.rotation.y);
            
            const nextPos = this.group.position.clone().addScaledVector(dir, this.speed);
            
            // Checa colisão usando o physics.js
            if (!physics.checkCollision(nextPos, this.boundingBox)) {
                this.group.position.copy(nextPos);
            }

            // Rotaciona o modelo para a direção do movimento
            this.model.rotation.y = Math.atan2(dir.x, dir.z);
            if (this.action) this.action.setEffectiveTimeScale(1);
        } else {
            if (this.action) this.action.setEffectiveTimeScale(0);
        }

        // Atualiza a caixa de colisão para a nova posição
        this.boundingBox.setFromCenterAndSize(
            this.group.position.clone().add(new THREE.Vector3(0, 0.9, 0)), 
            this.size
        );
    }
}