/**
 * Dominion Apex - Spatial Hash Grid for Netcode Optimization
 */

class SpatialGrid {
    constructor(cellSize = 50) {
        this.cellSize = cellSize;
        this.grid = {}; // 'x_y' -> Set(socketIds)
    }

    getCellKey(x, y) {
        const gx = Math.floor(x / this.cellSize);
        const gy = Math.floor(y / this.cellSize);
        return `${gx}_${gy}`;
    }

    registerSocket(socketId, x, y) {
        const key = this.getCellKey(x, y);
        if (!this.grid[key]) this.grid[key] = new Set();
        this.grid[key].add(socketId);
        return key;
    }

    unregisterSocket(socketId, lastKey) {
        if (this.grid[lastKey]) {
            this.grid[lastKey].delete(socketId);
            if (this.grid[lastKey].size === 0) delete this.grid[lastKey];
        }
    }

    getSurroundingRooms(x, y) {
        const gx = Math.floor(x / this.cellSize);
        const gy = Math.floor(y / this.cellSize);
        const rooms = [];
        
        for (let ix = -1; ix <= 1; ix++) {
            for (let iy = -1; iy <= 1; iy++) {
                rooms.push(`${gx + ix}_${gy + iy}`);
            }
        }
        return rooms;
    }

    updateSocketPosition(socket, x, y) {
        const newKey = this.getCellKey(x, y);
        if (socket.lastGridKey !== newKey) {
            // Unsubscribe from old neighbors, subscribe to new ones
            const oldNeighbors = socket.lastGridKey ? this.getSurroundingRoomsByCell(socket.lastGridKey) : [];
            const newNeighbors = this.getSurroundingRooms(x, y);

            // Leave rooms no longer in range
            oldNeighbors.forEach(room => {
                if (!newNeighbors.includes(room)) socket.leave(`grid_${room}`);
            });

            // Join new rooms
            newNeighbors.forEach(room => {
                if (!oldNeighbors.includes(room)) socket.join(`grid_${room}`);
            });

            this.unregisterSocket(socket.id, socket.lastGridKey);
            this.registerSocket(socket.id, x, y);
            socket.lastGridKey = newKey;
        }
    }

    getSurroundingRoomsByCell(cellKey) {
        const [gx, gy] = cellKey.split('_').map(Number);
        const rooms = [];
        for (let ix = -1; ix <= 1; ix++) {
            for (let iy = -1; iy <= 1; iy++) {
                rooms.push(`${gx + ix}_${gy + iy}`);
            }
        }
        return rooms;
    }
}

module.exports = new SpatialGrid(50);
创新
