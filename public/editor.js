/**
 * Dominion Apex - Map Editor Logic
 */

const canvas = document.getElementById('editorCanvas');
const ctx = canvas.getContext('2d');
const brushBtns = document.querySelectorAll('.brush-btn');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const saveBtn = document.getElementById('save-btn');
const fileInput = document.getElementById('file-input');

const TILE_SIZE = 40;
const GRID_WIDTH = 50;
const GRID_HEIGHT = 50;

let grid = Array(GRID_HEIGHT).fill().map(() => Array(GRID_WIDTH).fill(0));
let activeBrush = 0;
let isPainting = false;

// Sizing
function resize() {
    canvas.width = window.innerWidth - 200;
    canvas.height = window.innerHeight;
    draw();
}
window.addEventListener('resize', resize);
resize();

// Brush Selection
brushBtns.forEach(btn => {
    btn.onclick = () => {
        brushBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeBrush = parseInt(btn.dataset.type);
    };
});

// Painting Listeners
canvas.addEventListener('mousedown', (e) => {
    isPainting = true;
    paint(e);
});
window.addEventListener('mouseup', () => isPainting = false);
canvas.addEventListener('mousemove', (e) => {
    if (isPainting) paint(e);
});

function paint(e) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / TILE_SIZE);
    const y = Math.floor((e.clientY - rect.top) / TILE_SIZE);
    if (x >= 0 && x < GRID_WIDTH && y >= 0 && y < GRID_HEIGHT) {
        grid[y][x] = activeBrush;
        draw();
    }
}

// Rendering
const COLORS = ['#059669', '#d97706', '#2563eb', '#14532d', '#facc15', '#475569'];
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
            ctx.fillStyle = COLORS[grid[y][x]];
            ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = 'rgba(255,255,255,0.05)';
            ctx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
    }
}

// Serialization
exportBtn.onclick = () => {
    const data = JSON.stringify(grid);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'custom_map.json';
    a.click();
};

importBtn.onclick = () => fileInput.click();
fileInput.onchange = (e) => {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
        grid = JSON.parse(event.target.result);
        draw();
    };
    reader.readAsText(file);
};

// Cloud Save
saveBtn.onclick = async () => {
    const mapName = prompt('Enter Map Name:');
    if (!mapName) return;

    const res = await fetch('/api/maps/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            userId: localStorage.getItem('rts_userId'),
            mapName,
            gridData: grid
        })
    });

    if (res.ok) alert('Map saved to Cloud!');
    else alert('Error saving map');
};
