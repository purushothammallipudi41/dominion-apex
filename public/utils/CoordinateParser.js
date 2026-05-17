/**
 * Coordinate Link Parser Utility
 * Detects [x,y] patterns and converts them into interactive deep-links.
 */

const MAP_MAX = 1000;

function parseCoordinateLinks(messageText) {
    if (!messageText) return '';

    // Pattern: [x,y] or [ x , y ]
    const coordRegex = /\[\s*(\d{1,4})\s*,\s*(\d{1,4})\s*\]/g;

    return messageText.replace(coordRegex, (match, x, y) => {
        const targetX = parseInt(x);
        const targetY = parseInt(y);

        // Validation: Ignore coordinates outside the overworld grid boundaries
        if (targetX < 0 || targetX > MAP_MAX || targetY < 0 || targetY > MAP_MAX) {
            return match;
        }

        // Return interactive link
        return `<a href="#" class="coord-link text-cyan-400 hover:underline font-mono font-bold" data-x="${targetX}" data-y="${targetY}">[${targetX},${targetY}]</a>`;
    });
}

window.parseCoordinateLinks = parseCoordinateLinks;

