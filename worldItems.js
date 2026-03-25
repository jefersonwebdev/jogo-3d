// worldItems.js
import * as THREE from 'three';
import { GLTFLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { ITEMS } from './items.js';

export class WorldItemsManager {
    constructor(scene) {
        this.scene = scene;
        this.collectables = []; // Agora armazena os contêineres (caixas)
        this.loader = new GLTFLoader();
        this.boxModel = null;
    }

    init(amount, range = 40) {
        this.loader.load('deliverybox.glb', (gltf) => {
            this.boxModel = gltf.scene;
            this.boxModel.scale.set(0.8, 0.8, 0.8); // Um pouco maior para parecer um baú

            this.spawnContainers(amount, range);
            console.log(`${amount} Contêineres de suprimentos fixados no mapa.`);
        });
    }

    spawnContainers(amount, range) {
        if (!this.boxModel) return;

        const itemKeys = Object.keys(ITEMS);

        for (let i = 0; i < amount; i++) {
            const x = (Math.random() - 0.5) * (range * 2);
            const z = (Math.random() - 0.5) * (range * 2);

            const container = this.boxModel.clone();
            
            // Posição fixa no chão (Y=0 ou levemente acima para não clipar)
            container.position.set(x, 0.05, z); 
            
            // Rotaciona aleatoriamente para parecer um cenário natural
            container.rotation.y = Math.random() * Math.PI * 2;

            // Define o conteúdo da caixa: de 1 a 4 itens aleatórios
            const lootCount = Math.floor(Math.random() * 4) + 1;
            const inventory = [];

            for (let j = 0; j < lootCount; j++) {
                const randomKey = itemKeys[Math.floor(Math.random() * itemKeys.length)];
                inventory.push({
                    id: randomKey,
                    amount: Math.floor(Math.random() * 5) + 1 // Quantidade aleatória do item
                });
            }

            // Armazena os dados no userData para o LootSystem ler
            container.userData = { 
                isContainer: true,
                items: inventory 
            };

            container.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });

            this.scene.add(container);
            this.collectables.push(container);
        }
    }

    // Removido o movimento de flutuação para manter as caixas fixas no chão
    updateAnimations() {
        // As caixas agora são objetos estáticos do cenário.
        // Se quiser um efeito visual, pode adicionar um brilho suave (emissive) 
        // quando o jogador estiver muito perto.
    }

    removeItem(item) {
        this.scene.remove(item);
        const index = this.collectables.indexOf(item);
        if (index > -1) this.collectables.splice(index, 1);
    }
}