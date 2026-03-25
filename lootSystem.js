// lootSystem.js
export class LootSystem {
    constructor(inventory) {
        this.inventory = inventory;
        this.currentContainer = null;
        this.holdTime = 0;
        this.maxHoldTime = 5000; // 5 segundos
        this.isSearching = false;
        
        this.createUI();
    }

    createUI() {
        // Criar o Spinner de progresso (Círculo que enche)
        const spinner = document.createElement('div');
        spinner.id = 'loot-spinner';
        spinner.innerHTML = `
            <div class="circle-bg"></div>
            <div class="circle-progress"></div>
            <div class="key-hint">E</div>
        `;
        document.body.appendChild(spinner);

        // Painel de Itens Encontrados (Estilo imagem_9a3d46.png)
        const panel = document.createElement('div');
        panel.id = 'loot-panel';
        panel.innerHTML = `
            <div class="loot-header">FOUND ITEMS</div>
            <div class="loot-grid" id="container-slots"></div>
        `;
        document.body.appendChild(panel);
    }

    startSearching(container) {
        this.isSearching = true;
        this.currentContainer = container;
        document.getElementById('loot-spinner').style.display = 'flex';
    }

    stopSearching() {
        this.isSearching = false;
        this.holdTime = 0;
        document.getElementById('loot-spinner').style.display = 'none';
        this.updateSpinner(0);
    }

    update(dt) {
        if (this.isSearching) {
            this.holdTime += dt;
            const progress = (this.holdTime / this.maxHoldTime) * 100;
            this.updateSpinner(progress);

            if (this.holdTime >= this.maxHoldTime) {
                this.openContainer();
                this.stopSearching();
            }
        }
    }

    updateSpinner(progress) {
        const circle = document.querySelector('.circle-progress');
        circle.style.background = `conic-gradient(#b8860b ${progress}%, transparent 0)`;
    }

    openContainer() {
        const panel = document.getElementById('loot-panel');
        panel.style.display = 'block';
        this.inventory.open(); // Abre a mochila do player ao mesmo tempo
        this.renderContainerItems();
    }

    renderContainerItems() {
        const grid = document.getElementById('container-slots');
        grid.innerHTML = '';
        
        this.currentContainer.items.forEach((item, index) => {
            const slot = document.createElement('div');
            slot.className = 'loot-slot';
            slot.innerHTML = `<img src="assets/icons/${item.id}.png"> <span>${item.amount}</span>`;
            slot.onclick = () => this.transferToPlayer(index);
            grid.appendChild(slot);
        });
    }

    transferToPlayer(index) {
        const item = this.currentContainer.items[index];
        if (this.inventory.addItem(item.id, item.amount)) {
            this.currentContainer.items.splice(index, 1);
            this.renderContainerItems();
            this.inventory.render(); // Atualiza mochila
        }
    }
}