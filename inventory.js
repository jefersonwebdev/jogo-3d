import { ITEMS } from './items.js';

export class Inventory {
    constructor() {
        this.isOpen = false;
        this.containerMaxSlots = 6;
        
        this.equipment = {
            sidearm: null,    
            primary: null,    
            meleeSmall: null, 
            meleeLarge: null, 
            backpack: null    
        };

        this.pockets = new Array(2).fill(null); 
        this.backpackItems = []; 

        this.currentContainer = null;
        this.weight = 0;
        this.maxWeight = 50;
        this.selectedSlot = null; 

        this.tooltip = document.getElementById('item-tooltip');
        this.createUI();
        this.addEventListeners();
    }

    // --- SISTEMA DE DESEQUIPAR (CLIQUE ÚNICO NO SLOT DE EQUIPAMENTO) ---
    unequipItem(slotName) {
        const item = this.equipment[slotName];
        if (!item) return;

        // Regra especial para Mochila: Não pode tirar se os itens dentro dela não couberem nos bolsos
        if (slotName === 'backpack') {
            const itemsInBP = this.backpackItems.filter(i => i !== null);
            const emptyPockets = this.pockets.filter(i => i === null).length;
            
            if (itemsInBP.length > emptyPockets) {
                console.warn("Esvazie a mochila antes de desequipá-la ou libere espaço nos bolsos!");
                return;
            }
            // Move itens da mochila para os bolsos automaticamente
            itemsInBP.forEach(i => this.addItem(i.id, i.count));
            this.backpackItems = [];
        }

        // Tenta mover o item para o inventário geral
        if (this.addItem(item.id, item.count || 1)) {
            this.equipment[slotName] = null;
            if (slotName === 'backpack') this.updateBackpackCapacity();
            this.updateUI();
        } else {
            console.warn("Sem espaço nos bolsos para desequipar este item!");
        }
    }

    // --- LÓGICA DE EQUIPAR/TROCAR (SWAP) ---
    equipItemFromSelection() {
        if (!this.selectedSlot) return;
        const { type, index } = this.selectedSlot;
        let item = type === 'pocket' ? this.pockets[index] : this.backpackItems[index];
        if (!item) return;

        const template = ITEMS[item.id];
        const categoryToSlot = { 
            'sidearm': 'sidearm', 'primary': 'primary', 
            'melee_s': 'meleeSmall', 'melee_l': 'meleeLarge', 
            'backpack': 'backpack' 
        };
        const targetSlot = categoryToSlot[template.category];

        if (targetSlot) {
            // Trava de segurança para Mochila: A nova mochila tem slots suficientes para o que você carrega?
            if (targetSlot === 'backpack') {
                const currentItemsCount = this.backpackItems.filter(i => i !== null).length;
                const newCapacity = template.slots || 6;
                if (currentItemsCount > newCapacity) {
                    console.warn("A nova mochila é pequena demais para os itens atuais!");
                    return;
                }
            }

            const oldItem = this.equipment[targetSlot];
            this.equipment[targetSlot] = item;
            
            // Faz o Swap (O item antigo volta para o lugar do novo)
            if (type === 'pocket') this.pockets[index] = oldItem;
            else this.backpackItems[index] = oldItem;

            if (targetSlot === 'backpack') this.updateBackpackCapacity();
            this.selectedSlot = null;
            this.updateUI();
        }
    }

    // --- TRANSFERÊNCIA CONTAINER <-> PLAYER ---
    transferToBackpack(slotIndex, autoEquip = false) {
        if (!this.currentContainer) return;
        const itemData = this.currentContainer.userData.fixedSlots[slotIndex];
        if (!itemData) return;

        if (autoEquip) {
            const template = ITEMS[itemData.id];
            const categoryToSlot = { 'sidearm': 'sidearm', 'primary': 'primary', 'melee_s': 'meleeSmall', 'melee_l': 'meleeLarge', 'backpack': 'backpack' };
            const targetSlot = categoryToSlot[template.category];

            if (targetSlot) {
                // Validação de mochila vinda do container
                if (targetSlot === 'backpack') {
                    const currentItemsCount = this.backpackItems.filter(i => i !== null).length;
                    if (currentItemsCount > (template.slots || 6)) {
                        console.warn("Mochila no container é pequena demais para seus itens!");
                        return;
                    }
                }
                const oldItem = this.equipment[targetSlot];
                this.equipment[targetSlot] = { ...itemData, count: itemData.count || itemData.amount || 1 };
                // O item que você estava usando vai para o lugar do item no baú
                this.currentContainer.userData.fixedSlots[slotIndex] = oldItem;
                
                if (targetSlot === 'backpack') this.updateBackpackCapacity();
                this.renderLootUI();
                this.updateUI();
                return;
            }
        }

        const qty = itemData.count || itemData.amount || 1;
        if (this.addItem(itemData.id, qty)) {
            this.currentContainer.userData.fixedSlots[slotIndex] = null;
            this.renderLootUI();
            this.updateUI();
        }
    }

    transferToContainer(type, index) {
        if (!this.currentContainer) return;
        let item = type === 'pocket' ? this.pockets[index] : this.backpackItems[index];
        if (!item) return;

        const containerSlots = this.currentContainer.userData.fixedSlots;
        const emptyIndex = containerSlots.indexOf(null);
        
        if (emptyIndex !== -1) {
            containerSlots[emptyIndex] = { ...item };
            if (type === 'pocket') this.pockets[index] = null;
            else this.backpackItems[index] = null;
            this.renderLootUI();
            this.updateUI();
        }
    }

    // --- GERENCIAMENTO DE ESPAÇO ---
    addItem(itemId, amount = 1) {
        const itemTemplate = ITEMS[itemId];
        if (!itemTemplate) return false;
        
        // 1. Tentar empilhar (Stacking)
        const allSlots = [...this.pockets, ...this.backpackItems];
        for (let slot of allSlots) {
            if (slot && slot.id === itemId && slot.count < itemTemplate.stackSize) {
                const toAdd = Math.min(amount, itemTemplate.stackSize - slot.count);
                slot.count += toAdd;
                amount -= toAdd;
                if (amount <= 0) return true;
            }
        }

        // 2. Tentar slots vazios (Bolsos -> Mochila)
        for (let i = 0; i < this.pockets.length; i++) {
            if (amount <= 0) break;
            if (this.pockets[i] === null) {
                const toAdd = Math.min(amount, itemTemplate.stackSize);
                this.pockets[i] = { id: itemId, count: toAdd };
                amount -= toAdd;
            }
        }

        if (this.equipment.backpack) {
            for (let i = 0; i < this.backpackItems.length; i++) {
                if (amount <= 0) break;
                if (this.backpackItems[i] === null) {
                    const toAdd = Math.min(amount, itemTemplate.stackSize);
                    this.backpackItems[i] = { id: itemId, count: toAdd };
                    amount -= toAdd;
                }
            }
        }
        return amount <= 0;
    }

    updateBackpackCapacity() {
        const bp = this.equipment.backpack;
        const newSize = bp ? (ITEMS[bp.id].slots || 6) : 0;
        const oldItems = this.backpackItems.filter(i => i !== null);
        this.backpackItems = new Array(newSize).fill(null);
        oldItems.forEach((item, i) => { if (i < newSize) this.backpackItems[i] = item; });
    }

    // --- INTERFACE E RENDERIZAÇÃO ---
    renderLootUI() {
        const grid = document.getElementById('container-slots');
        if (!grid || !this.currentContainer) return;
        grid.innerHTML = '';
        this.currentContainer.userData.fixedSlots.forEach((item, index) => {
            const slot = document.createElement('div');
            slot.style.cssText = `height:75px; background:#2a241e; border:1px solid #3d342a; display:flex; align-items:center; justify-content:center; cursor:pointer; position:relative;`;
            if (item) {
                const template = ITEMS[item.id];
                const qty = item.count || item.amount || 1;
                slot.innerHTML = `<img src="${template.icon}" style="width:70%; height:70%; object-fit:contain; pointer-events:none;">
                <span style="position:absolute; bottom:2px; right:5px; font-size:12px; color:#b8860b; pointer-events:none;">${qty > 1 ? qty : ''}</span>`;
                
                slot.onclick = (e) => { e.stopPropagation(); this.transferToBackpack(index, false); };
                slot.ondblclick = (e) => { e.stopPropagation(); this.transferToBackpack(index, true); };
                
                slot.onmouseenter = () => this.showTooltip(item.id);
                slot.onmouseleave = () => this.hideTooltip();
            } else { slot.style.opacity = "0.3"; }
            grid.appendChild(slot);
        });
    }

    createSlotElement(item, type, index) {
        const slot = document.createElement('div');
        const isSelected = this.selectedSlot?.type === type && this.selectedSlot?.index === index;
        slot.style.cssText = `height:75px; background:${isSelected ? '#4a3b2b' : '#2a241e'}; border:1px solid ${isSelected ? '#b8860b' : '#3d342a'}; display:flex; align-items:center; justify-content:center; cursor:pointer; position:relative;`;
        
        if (item) {
            const template = ITEMS[item.id];
            slot.innerHTML = `<img src="${template.icon}" style="width:70%; height:70%; object-fit:contain; pointer-events:none;">
            ${item.count > 1 ? `<span style="position:absolute; bottom:2px; right:5px; font-size:12px; color:#b8860b; pointer-events:none;">${item.count}</span>` : ''}`;
            slot.onmouseenter = () => this.showTooltip(item.id);
            slot.onmouseleave = () => this.hideTooltip();
        }
        
        slot.onclick = (e) => {
            e.stopPropagation();
            // Clique em slot de equipamento -> Desequipar
            if (type === 'equip') { this.unequipItem(index); return; }
            
            if (this.currentContainer && item) this.transferToContainer(type, index);
            else { this.selectedSlot = { type, index }; this.updateUI(); }
        };

        slot.ondblclick = (e) => {
            e.stopPropagation();
            if (type !== 'equip' && item) {
                this.selectedSlot = { type, index };
                this.equipItemFromSelection();
            }
        };
        return slot;
    }

    calculateWeight() {
        let total = 0;
        const allItems = [...this.pockets, ...this.backpackItems, ...Object.values(this.equipment)];
        allItems.forEach(item => { if (item && ITEMS[item.id]) total += (ITEMS[item.id].weight || 0) * (item.count || 1); });
        this.weight = total;
        this.updateWeightBar();
    }

    updateUI() { this.renderEquipGrid(); this.renderPocketGrid(); this.renderBackpackGrid(); this.calculateWeight(); }
    
    renderEquipGrid() {
        const grid = document.getElementById('equip-grid');
        if (!grid) return; grid.innerHTML = '';
        Object.keys(this.equipment).forEach(slotName => {
            const item = this.equipment[slotName];
            const slot = this.createSlotElement(item, 'equip', slotName);
            if (!item) slot.innerHTML = `<span style="opacity:0.2; font-size:9px;">${slotName.toUpperCase()}</span>`;
            grid.appendChild(slot);
        });
    }

    renderPocketGrid() {
        const grid = document.getElementById('pocket-grid');
        if (!grid) return; grid.innerHTML = '';
        this.pockets.forEach((item, i) => grid.appendChild(this.createSlotElement(item, 'pocket', i)));
    }

    renderBackpackGrid() {
        const section = document.getElementById('bp-section');
        const grid = document.getElementById('backpack-grid');
        if (!section || !grid) return;
        if (this.equipment.backpack) {
            section.style.display = 'block'; grid.innerHTML = '';
            this.backpackItems.forEach((item, i) => grid.appendChild(this.createSlotElement(item, 'backpack', i)));
        } else { section.style.display = 'none'; }
    }

    // --- UI BASE ---
    createUI() {
        this.container = document.createElement('div');
        this.container.id = 'sd-inventory-overlay';
        Object.assign(this.container.style, {
            position:'fixed', top:'0', right:'-380px', width:'350px', height:'100%',
            background:'rgba(20, 18, 15, 0.98)', color:'#d1c7b7', fontFamily:'"Oswald", sans-serif',
            zIndex:'2000', transition:'right 0.3s ease', display:'flex', flexDirection:'column', borderLeft:'3px solid #b8860b'
        });
        this.container.innerHTML = `
            <div style="background:#b8860b; padding:12px; color:#000; font-weight:700; font-size:18px;">INVENTÁRIO</div>
            <div id="inv-scroll" style="padding:15px; overflow-y:auto; flex:1;">
                <div style="display:flex; justify-content:space-between; color:#b8860b; font-size:11px; margin-bottom:5px;"><span>CARGA</span><span class="weight-text">0 / 50 KG</span></div>
                <div style="width:100%; height:4px; background:#222; margin-bottom:20px;"><div class="weight-fill" style="width:0%; height:100%; background:#b8860b; transition:0.4s;"></div></div>
                <div style="color:#666; font-size:11px; margin-bottom:5px;">EQUIPAMENTO</div><div id="equip-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:20px;"></div>
                <div style="color:#666; font-size:11px; margin-bottom:5px;">BOLSOS</div><div id="pocket-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:20px;"></div>
                <div id="bp-section" style="display:none;"><div style="color:#666; font-size:11px; margin-bottom:5px;">MOCHILA</div><div id="backpack-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:8px;"></div></div>
            </div>
            <div style="padding:10px; background:#000; font-size:11px; color:#b8860b;">[F] EQUIPAR | [I] FECHAR | [ESC] SAIR</div>`;
        document.body.appendChild(this.container);
    }

    updateWeightBar() {
        const bar = this.container.querySelector('.weight-fill');
        const text = this.container.querySelector('.weight-text');
        if (bar && text) {
            bar.style.width = `${Math.min((this.weight/this.maxWeight)*100, 100)}%`;
            text.innerText = `${this.weight.toFixed(1)} / ${this.maxWeight} KG`;
        }
    }

    showTooltip(itemId) {
        const item = ITEMS[itemId];
        if (!item || !this.tooltip) return;
        document.getElementById('tt-name').innerText = item.name;
        document.getElementById('tt-desc').innerText = item.description || "";
        this.tooltip.style.display = 'block';
    }

    hideTooltip() { if (this.tooltip) this.tooltip.style.display = 'none'; }

    toggle() {
        this.isOpen = !this.isOpen;
        this.container.style.right = this.isOpen ? '0' : '-380px';
        if (this.isOpen) this.updateUI(); else this.close();
    }

    openContainer(target) {
        this.currentContainer = target;
        this.currentContainer.userData.hasBeenOpened = true;
        if (!this.currentContainer.userData.fixedSlots) {
            const fixedSlots = new Array(this.containerMaxSlots).fill(null);
            const initialItems = this.currentContainer.userData.items || [];
            initialItems.forEach((item, index) => { if (index < this.containerMaxSlots) fixedSlots[index] = item; });
            this.currentContainer.userData.fixedSlots = fixedSlots;
        }
        if (!this.isOpen) this.toggle();
        const lootPanel = document.getElementById('loot-panel');
        if (lootPanel) { lootPanel.style.display = 'block'; this.renderLootUI(); }
        if (document.pointerLockElement) document.exitPointerLock();
    }

    close() {
        this.isOpen = false;
        this.container.style.right = '-380px';
        const lootPanel = document.getElementById('loot-panel');
        if (lootPanel) lootPanel.style.display = 'none';
        this.currentContainer = null;
        this.hideTooltip();
    }

    addEventListeners() {
        document.addEventListener('keydown', (e) => {
            if (e.code === 'KeyI') this.toggle();
            if (e.code === 'Escape' && this.isOpen) this.close();
            if (e.code === 'KeyF' && this.isOpen) this.equipItemFromSelection();
        });
        document.addEventListener('mousemove', (e) => {
            if (this.tooltip?.style.display === 'block') {
                this.tooltip.style.left = (e.clientX + 15) + 'px';
                this.tooltip.style.top = (e.clientY + 15) + 'px';
            }
        });
    }
}