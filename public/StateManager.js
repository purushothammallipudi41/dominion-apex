/**
 * Dominion Apex - State Persistence Manager
 * Handles saving and loading player resources and world state.
 */

window.DominionState = {
    resources: {
        gold: 14300,
        timber: 46800000,
        food: 950,
        iron: 45300000,
        elo: 1200
    },
    military: {
        infantry: 0,
        cavalry: 0,
        archers: 0
    },
    buildings: []
};

window.saveGameState = () => {
    localStorage.setItem('dominion_apex_state', JSON.stringify(window.DominionState));
    console.log("[STATE] Game saved to LocalStorage.");
};

window.loadGameState = () => {
    const saved = localStorage.getItem('dominion_apex_state');
    if (saved) {
        window.DominionState = JSON.parse(saved);
        console.log("[STATE] Game loaded from LocalStorage.");
        
        // Sync HUD immediately
        if (window.updateResourceHUD) {
            window.updateResourceHUD('GOLD', window.DominionState.resources.gold);
            window.updateResourceHUD('TIMBER', window.DominionState.resources.timber);
            window.updateResourceHUD('FOOD', window.DominionState.resources.food);
            window.updateResourceHUD('IRON', window.DominionState.resources.iron);
        }
    }
};

// Auto-save every 60 seconds
setInterval(window.saveGameState, 60000);

// Initialize on script load
window.loadGameState();
