// items.js - O Banco de Dados de Itens do Jogo

export const ITEM_TYPES = {
    WEAPON_MELEE: 'arma_branca',
    WEAPON_FIREARM: 'arma_fogo',
    CONSUMABLE: 'cura',
    RESOURCE: 'recurso',
    MISC: 'item',
    EQUIPMENT: 'equipamento'
};

export const ITEMS = {
    'faca_combate': {
        id: 'faca_combate',
        name: 'Faca de Combate',
        type: ITEM_TYPES.WEAPON_MELEE,
        category: 'melee_s', // Slot: meleeSmall
        stackSize: 1,
        weight: 0.5,
        icon: 'assets/icons/knife.png',
        damage: 15,
        description: 'Uma lâmina afiada e confiável para combate próximo.'
    },
    'pistola_9mm': {
        id: 'pistola_9mm',
        name: 'Pistola 9mm',
        type: ITEM_TYPES.WEAPON_FIREARM,
        category: 'sidearm', // Slot: sidearm
        stackSize: 1,
        weight: 1.2,
        icon: 'assets/icons/pistol.png',
        damage: 30,
        ammoType: '9mm',
        maxAmmo: 12,
        description: 'Pistola semiautomática padrão. Leve e eficaz.'
    },
    'rifle_assalto': {
        id: 'rifle_assalto',
        name: 'Rifle de Assalto',
        type: ITEM_TYPES.WEAPON_FIREARM,
        category: 'primary', // Slot: primary
        stackSize: 1,
        weight: 3.5,
        icon: 'assets/icons/rifle.png',
        damage: 45,
        description: 'Alto poder de fogo, mas pesado para carregar.'
    },
    'atadura': {
        id: 'atadura',
        name: 'Atadura',
        type: ITEM_TYPES.CONSUMABLE,
        category: 'misc', // Vai para bolsos ou mochila
        stackSize: 5,
        weight: 0.1,
        icon: 'assets/icons/bandage.png',
        healAmount: 20,
        description: 'Para ferimentos leves e estancar sangramentos.'
    },
    'gasolina': {
        id: 'gasolina',
        name: 'Galão de Gasolina',
        type: ITEM_TYPES.RESOURCE,
        category: 'misc',
        stackSize: 1,
        weight: 5.0,
        icon: 'assets/icons/fuel.png',
        description: 'Essencial para veículos e geradores.'
    },
    'municao_9mm': {
        id: 'municao_9mm',
        name: 'Munição 9mm',
        type: ITEM_TYPES.MISC,
        category: 'misc',
        stackSize: 30,
        weight: 0.01,
        icon: 'assets/icons/ammo_9mm.png',
        description: 'Projéteis padrão para pistolas e submetralhadoras.'
    },
    'mochila_pequena': {
        id: 'mochila_pequena',
        name: 'Mochila Pequena',
        type: ITEM_TYPES.EQUIPMENT,
        category: 'backpack', // Slot: backpack
        stackSize: 1,
        weight: 1.0,
        slots: 6, // Define quantos slots ela libera no inventário
        icon: 'assets/icons/backpack.png',
        description: 'Uma mochila simples que permite carregar mais itens.'
    },
    'mochila_militar': {
        id: 'mochila_militar',
        name: 'Mochila Militar',
        type: ITEM_TYPES.EQUIPMENT,
        category: 'backpack',
        stackSize: 1,
        weight: 2.5,
        slots: 8, // Libera mais espaço que a comum
        icon: 'assets/icons/backpack.png',
        description: 'Mochila robusta com diversos compartimentos extras.'
    }
};