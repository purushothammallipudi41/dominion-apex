/**
 * MapMatrix.js
 * Lightweight 2D Memory Grid for Pathfinding & Influence Mapping
 */

// Grid configuration: 40x40 logical cells for a 2000x2000 map (50px resolution)
const GRID_SIZE = 40; 
const CELL_SIZE = 50;

// Initialize grid with Plains (cost = 1)
const mapGrid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(1));

/**
 * Static Terrain Configuration
 * 0 = Untraversable, 1+ = Weight Cost
 */
function initializeTerrain() {
    // Mocking some mountain ranges and rivers
    for (let x = 10; x < 15; x++) {
        for (let y = 10; y < 12; y++) mapGrid[y][x] = 0; // Mountains
    }
    for (let y = 0; y < 40; y++) mapGrid[y][20] = 0; // River vertical barrier
    // Bridge at (20, 20)
    mapGrid[20][20] = 1;
}

initializeTerrain();

/**
 * Dynamically calculate the movement cost of a node
 */
function getNodeCost(x, y, allianceTag, activeTaxPosts = []) {
    if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return Infinity;
    
    const terrainCost = mapGrid[y][x];
    if (terrainCost === 0) return Infinity; // Blocked

    let totalCost = terrainCost;

    // Proximity to Hostile Thermal Towers (Weight Modifier)
    activeTaxPosts.forEach(post => {
        if (post.allianceTag !== allianceTag && post.thermalUpgradeLevel > 0) {
            const gx = Math.floor(post.coordinates.x / CELL_SIZE);
            const gy = Math.floor(post.coordinates.y / CELL_SIZE);
            const dist = Math.hypot(gx - x, gy - y);
            if (dist <= (post.detectionRadius / CELL_SIZE)) {
                totalCost += 8; // High danger penalty
            }
        }
    });

    return totalCost;
}

module.exports = {
    mapGrid,
    GRID_SIZE,
    CELL_SIZE,
    getNodeCost
};

