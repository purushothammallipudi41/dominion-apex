/**
 * Enemy AI State Machine & Logic
 */

class EnemyAI {
    constructor(io, roomId) {
        this.io = io;
        this.roomId = roomId;
        this.state = 'HARVESTING'; // Initial state
        this.resources = { timber: 0, gold: 0 };
        this.army = [];
        this.playerBase = { x: 100, y: 100 }; // Default target
        
        console.log(`[AI] Computer Opponent initialized for room ${roomId}`);
        
        // Start Economic Loop (5s)
        this.econInterval = setInterval(() => this.updateEconomy(), 5000);
        
        // Start Tactical Loop (1s) for state transitions
        this.tacticalInterval = setInterval(() => this.updateTactics(), 1000);
    }

    updateEconomy() {
        if (this.state === 'HARVESTING' || this.state === 'IDLE') {
            // Simulated harvesting based on town structures
            this.resources.timber += 50;
            this.resources.gold += 30;
            console.log(`[AI] Harvesting... Resources: Timber ${this.resources.timber}, Gold ${this.resources.gold}`);
        }
    }

    updateTactics() {
        switch (this.state) {
            case 'HARVESTING':
                if (this.resources.timber >= 200 && this.resources.gold >= 200) {
                    this.state = 'TRAINING';
                    console.log('[AI] State Change: TRAINING');
                }
                break;

            case 'TRAINING':
                this.spawnUnit();
                if (this.army.length >= 5) {
                    this.state = 'ATTACKING';
                    console.log('[AI] State Change: ATTACKING');
                } else if (this.resources.timber < 100) {
                    this.state = 'HARVESTING';
                }
                break;

            case 'ATTACKING':
                this.executeAttack();
                break;

            case 'IDLE':
                // Reset if needed
                if (this.resources.timber < 10) this.state = 'HARVESTING';
                break;
        }
    }

    spawnUnit() {
        if (this.resources.timber >= 100 && this.resources.gold >= 50) {
            const unitId = `ai_unit_${this.army.length}_${Date.now()}`;
            const newUnit = {
                id: unitId,
                x: 800, // Spawn from far side
                y: 800,
                targetX: 800,
                targetY: 800,
                team: 'ai',
                color: '#ff4444'
            };
            this.army.push(newUnit);
            this.resources.timber -= 100;
            this.resources.gold -= 50;
            console.log(`[AI] Unit Produced: ${unitId}. Total Army: ${this.army.length}`);
            
            // Register unit in global state via callback or shared object
            this.io.to(this.roomId).emit('ai_unit_spawned', newUnit);
        }
    }

    executeAttack() {
        // Move units toward player coordinates
        this.army.forEach(unit => {
            unit.targetX = this.playerBase.x;
            unit.targetY = this.playerBase.y;
            
            // Sync via 30Hz tick is handled by the main server loop
            // Here we just update the AI's internal target state
        });
    }

    // Allow server to update the AI's knowledge of the player
    updatePlayerPosition(x, y) {
        this.playerBase = { x, y };
    }

    getArmyState() {
        return this.army;
    }

    cleanup() {
        clearInterval(this.econInterval);
        clearInterval(this.tacticalInterval);
    }
}

module.exports = EnemyAI;
