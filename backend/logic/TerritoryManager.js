const Fortress = require('../models/Fortress');

class TerritoryManager {
    constructor() {
        this.influenceMap = new Map(); // tileCoord -> allianceTag
    }

    async refreshInfluence() {
        const fortresses = await Fortress.find();
        this.influenceMap.clear();

        fortresses.forEach(fort => {
            for (let dx = -fort.influenceRadius; dx <= fort.influenceRadius; dx++) {
                for (let dy = -fort.influenceRadius; dy <= fort.influenceRadius; dy++) {
                    const tx = Math.floor(fort.x + dx);
                    const ty = Math.floor(fort.y + dy);
                    const key = `${tx},${ty}`;
                    this.influenceMap.set(key, fort.allianceTag);
                }
            }
        });
        console.log(`[Territory] Influence Map Refreshed: ${this.influenceMap.size} tiles controlled.`);
    }

    getControlBonus(tx, ty, userAlliance) {
        const controllingAlliance = this.influenceMap.get(`${tx},${ty}`);
        if (controllingAlliance === userAlliance) {
            return 1.15; // 15% Bonus
        }
        return 1.0;
    }

    async handleFortressCapture(fortressId, newAlliance) {
        await Fortress.findByIdAndUpdate(fortressId, { 
            allianceTag: newAlliance, 
            currentHealth: 5000 
        });
        await this.refreshInfluence();
        console.log(`[Conquest] Fortress ${fortressId} CAPTURED by ${newAlliance}!`);
    }
}

module.exports = new TerritoryManager();
