/**
 * Dominion Apex - Imperial Commander Profile & Skill Logic
 * Manages attributes, specializations, and passive buffs.
 */

window.CommanderProfile = {
    level: 30,
    attributes: {
        might: 2440,
        defense: 1820,
        economy: 4900
    },
    specialization: "Grand Sovereign",
    buffs: {
        production: 0.15, // +15%
        attack: 0.10,     // +10%
        construction: 0.05 // +5%
    }
};

window.initializeCommanderPanel = () => {
    console.log("[COMMANDER] Initializing Profile Systems...");
    
    // Sync attributes to UI
    window.syncCommanderUI();
};

window.syncCommanderUI = () => {
    // This would target the specific numbers in the commander-panel overlay
    // For now, we'll ensure the values are accessible to the engine
    if (window.DominionState) {
        window.DominionState.commander = window.CommanderProfile;
    }
};

window.applySkillPoint = (attribute) => {
    if (window.CommanderProfile.attributes[attribute] !== undefined) {
        window.CommanderProfile.attributes[attribute] += 100;
        console.log(`[COMMANDER] Upgraded ${attribute}. New value: ${window.CommanderProfile.attributes[attribute]}`);
        window.syncCommanderUI();
        
        // Trigger visual feedback
        window.triggerScreenShake(3);
    }
};

// Initialize on load
window.addEventListener('DOMContentLoaded', window.initializeCommanderPanel);
