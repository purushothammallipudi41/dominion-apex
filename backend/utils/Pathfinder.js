const { GRID_SIZE, CELL_SIZE, getNodeCost } = require('./MapMatrix');

/**
 * Priority Queue (Binary Heap) for A* efficiency
 */
class PriorityQueue {
    constructor() { this.heap = []; }
    push(node) {
        this.heap.push(node);
        this.bubbleUp();
    }
    pop() {
        if (this.size() === 0) return null;
        const top = this.heap[0];
        const last = this.heap.pop();
        if (this.size() > 0) {
            this.heap[0] = last;
            this.sinkDown();
        }
        return top;
    }
    size() { return this.heap.length; }
    bubbleUp() {
        let index = this.heap.length - 1;
        while (index > 0) {
            let parentIndex = Math.floor((index - 1) / 2);
            if (this.heap[index].priority >= this.heap[parentIndex].priority) break;
            [this.heap[index], this.heap[parentIndex]] = [this.heap[parentIndex], this.heap[index]];
            index = parentIndex;
        }
    }
    sinkDown() {
        let index = 0;
        while (true) {
            let leftChild = 2 * index + 1;
            let rightChild = 2 * index + 2;
            let smallest = index;
            if (leftChild < this.heap.length && this.heap[leftChild].priority < this.heap[smallest].priority) smallest = leftChild;
            if (rightChild < this.heap.length && this.heap[rightChild].priority < this.heap[smallest].priority) smallest = rightChild;
            if (smallest === index) break;
            [this.heap[index], this.heap[smallest]] = [this.heap[smallest], this.heap[index]];
            index = smallest;
        }
    }
}

/**
 * A* Pathfinding Routine
 */
function findOptimalPath(origin, dest, allianceTag, activeTaxPosts = []) {
    const startX = Math.floor(origin.x / CELL_SIZE);
    const startY = Math.floor(origin.y / CELL_SIZE);
    const endX = Math.floor(dest.x / CELL_SIZE);
    const endY = Math.floor(dest.y / CELL_SIZE);

    const pq = new PriorityQueue();
    const cameFrom = new Map();
    const gScore = new Map();
    const fScore = new Map();

    const startKey = `${startX},${startY}`;
    gScore.set(startKey, 0);
    fScore.set(startKey, Math.abs(startX - endX) + Math.abs(startY - endY));
    pq.push({ x: startX, y: startY, priority: fScore.get(startKey) });

    while (pq.size() > 0) {
        const current = pq.pop();
        if (current.x === endX && current.y === endY) {
            return reconstructPath(cameFrom, current);
        }

        const neighbors = [
            { x: current.x + 1, y: current.y }, { x: current.x - 1, y: current.y },
            { x: current.x, y: current.y + 1 }, { x: current.x, y: current.y - 1 }
        ];

        for (const neighbor of neighbors) {
            const cost = getNodeCost(neighbor.x, neighbor.y, allianceTag, activeTaxPosts);
            if (cost === Infinity) continue;

            const neighborKey = `${neighbor.x},${neighbor.y}`;
            const tentativeGScore = gScore.get(`${current.x},${current.y}`) + cost;

            if (!gScore.has(neighborKey) || tentativeGScore < gScore.get(neighborKey)) {
                cameFrom.set(neighborKey, { x: current.x, y: current.y });
                gScore.set(neighborKey, tentativeGScore);
                const h = Math.abs(neighbor.x - endX) + Math.abs(neighbor.y - endY);
                fScore.set(neighborKey, tentativeGScore + h);
                pq.push({ x: neighbor.x, y: neighbor.y, priority: fScore.get(neighborKey) });
            }
        }
    }

    return []; // No path found
}

function reconstructPath(cameFrom, current) {
    const path = [];
    let curr = current;
    while (curr) {
        path.unshift({ x: curr.x * CELL_SIZE + CELL_SIZE / 2, y: curr.y * CELL_SIZE + CELL_SIZE / 2 });
        curr = cameFrom.get(`${curr.x},${curr.y}`);
    }
    return path;
}

module.exports = { findOptimalPath };

