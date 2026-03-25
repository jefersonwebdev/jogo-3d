import * as THREE from 'three';

export class PhysicsManager {
    constructor(playerSize) {
        this.playerSize = playerSize;
        this.colliders = [];
    }

    addCollider(box) {
        this.colliders.push(box);
    }

    checkCollision(pos) {
        // Criamos a caixa de teste na posição futura
        const testBox = new THREE.Box3().setFromCenterAndSize(
            pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 
            this.playerSize
        );

        for (let collider of this.colliders) {
            if (testBox.intersectsBox(collider)) return true;
        }
        return false;
    }
}