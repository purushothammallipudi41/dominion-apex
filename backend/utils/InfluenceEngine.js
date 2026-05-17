const TerritoryNode = require('../models/AllianceTerritory');

const GRID_SIZE = 200;
const CELL_DIM = 20; // Each cell represents 20x20 units
const MIN_THRESHOLD = 1.5;

let territoryGrid = Array(GRID_SIZE).fill().map(() => Array(GRID_SIZE).fill(null));

async function recalculateTerritoryGrid(io) {
    console.log('[Influence] Recalculating global territory matrix...');
    const nodes = await TerritoryNode.find({});
    const newGrid = Array(GRID_SIZE).fill().map(() => Array(GRID_SIZE).fill(null));

    for (let gx = 0; gx < GRID_SIZE; gx++) {
        for (let gy = 0; gy < GRID_SIZE; gy++) {
            const worldX = gx * CELL_DIM;
            const worldY = gy * CELL_DIM;
            
            const influenceScores = {}; // allianceTag -> score

            nodes.forEach(node => {
                const dx = worldX - node.coordinates.x;
                const dy = worldY - node.coordinates.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                const score = node.influenceRadius / (dist + 1);
                influenceScores[node.allianceTag] = (influenceScores[node.allianceTag] || 0) + score;
            });

            let bestTag = null;
            let maxScore = MIN_THRESHOLD;

            Object.entries(influenceScores).forEach(([tag, score]) => {
                if (score > maxScore) {
                    maxScore = score;
                    bestTag = tag;
                }
            });

            newGrid[gx][gy] = bestTag;
        }
    }

    territoryGrid = newGrid;
    if (io) {
        io.emit('territory_grid_update', { grid: newGrid });
    }
}

function getOwnerAt(x, y) {
    const gx = Math.floor(x / CELL_DIM);
    const gy = Math.floor(y / CELL_DIM);
    if (gx >= 0 && gx < GRID_SIZE && gy >= 0 && gy < GRID_SIZE) {
        return territoryGrid[gx][gy];
    }
    return null;
}

module.exports = {
    recalculateTerritoryGrid,
    getOwnerAt,
    CELL_DIM,
    GRID_SIZE
};

