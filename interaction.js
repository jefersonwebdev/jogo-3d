import * as THREE from 'three';

export class InteractionManager {
    constructor(inventory) {
        this.inventory = inventory;
        this.searchTime = 0;
        this.searchDuration = 3000;
        this.isSearching = false;
        this.currentLootTarget = null;
    }

    update(delta, playerPos, collectables) {
        if (this.isSearching && this.currentLootTarget) {
            this.searchTime += delta * 1000;
            const progress = (this.searchTime / this.searchDuration) * 100;
            this.updateUI(progress);

            if (this.searchTime >= this.searchDuration) {
                this.inventory.openContainer(this.currentLootTarget);
                this.cancel();
            }
        }
    }

    start(playerPos, collectables) {
        for (let item of collectables) {
            const dist = playerPos.distanceTo(item.position);
            if (dist < 2.5) {
                this.currentLootTarget = item;
                if (item.userData.hasBeenOpened) {
                    this.inventory.openContainer(item);
                } else {
                    this.isSearching = true;
                    document.getElementById('loot-spinner').style.display = 'flex';
                }
                break;
            }
        }
    }

    cancel() {
        this.isSearching = false;
        this.searchTime = 0;
        this.currentLootTarget = null;
        document.getElementById('loot-spinner').style.display = 'none';
        this.updateUI(0);
    }

    updateUI(progress) {
        const fill = document.getElementById('spinner-fill');
        if (fill) fill.style.background = `conic-gradient(#b8860b ${progress}%, transparent 0%)`;
    }
}