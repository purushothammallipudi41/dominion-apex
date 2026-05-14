/**
 * Dominion Apex - Environment & Weather Engine
 */

class EnvironmentEngine {
    constructor(io) {
        this.io = io;
        this.worldTime = 0; // 0 to 2400 (minutes)
        this.cycle = 'DAY';
        this.weather = 'CLEAR';
        
        // Configuration
        this.cycleDuration = 20 * 60; // 20 minutes in seconds
        this.tickRate = 1; // 1Hz broadcast
        
        this.start();
    }

    start() {
        // Clock Interval (24h cycle every 20m)
        setInterval(() => {
            this.worldTime = (this.worldTime + (2400 / (20 * 60))) % 2400;
            this.updateCycle();
        }, 1000);

        // Weather Interval (Random every 5m)
        setInterval(() => {
            const weathers = ['CLEAR', 'RAIN', 'FOG', 'SANDSTORM'];
            this.weather = weathers[Math.floor(Math.random() * weathers.length)];
            console.log(`[Environment] Weather changed to: ${this.weather}`);
        }, 5 * 60 * 1000);

        // Broadcast Interval
        setInterval(() => {
            this.io.emit('env_state_update', {
                worldTime: Math.floor(this.worldTime),
                cycle: this.cycle,
                weather: this.weather
            });
        }, 1000 / this.tickRate);
    }

    updateCycle() {
        if (this.worldTime >= 600 && this.worldTime < 1800) this.cycle = 'DAY';
        else if (this.worldTime >= 1800 && this.worldTime < 2100) this.cycle = 'DUSK';
        else if (this.worldTime >= 2100 || this.worldTime < 400) this.cycle = 'NIGHT';
        else this.cycle = 'DAWN';
    }

    applyEnvironmentModifiers(unitType, stats) {
        let modifiedStats = { ...stats };

        // NIGHT: Vision Reduction
        if (this.cycle === 'NIGHT') {
            modifiedStats.visionRadius = (modifiedStats.visionRadius || 200) * 0.6;
        }

        // RAIN: Archer Nerf
        if (this.weather === 'RAIN' && unitType === 'ARCHER') {
            modifiedStats.fireRate = (modifiedStats.fireRate || 1) * 0.75;
            modifiedStats.projectileSpeed = (modifiedStats.projectileSpeed || 5) * 0.75;
        }

        // SANDSTORM: Cavalry Nerf
        if (this.weather === 'SANDSTORM' && unitType === 'CAVALRY') {
            modifiedStats.speed = (modifiedStats.speed || 4) * 0.7;
        }

        return modifiedStats;
    }
}

module.exports = EnvironmentEngine;
