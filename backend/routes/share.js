const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const sharesDir = path.join(__dirname, '../../public/shares');
if (!fs.existsSync(sharesDir)) {
    fs.mkdirSync(sharesDir, { recursive: true });
}

// @route   POST /api/share/upload
// @desc    Upload base64 image and generate share link
router.post('/upload', (req, res) => {
    try {
        const { imageData } = req.body;
        if (!imageData) return res.status(400).send('No image data provided');

        // Extract base64 payload from data URI
        const base64Data = imageData.replace(/^data:image\/jpeg;base64,/, "");
        const shareId = uuidv4();
        const filePath = path.join(sharesDir, `${shareId}.jpg`);

        fs.writeFileSync(filePath, base64Data, 'base64');

        const shareUrl = `${req.protocol}://${req.get('host')}/api/share/view/${shareId}`;
        res.json({ success: true, shareUrl, shareId });
    } catch (err) {
        console.error('[Share] Upload error:', err);
        res.status(500).send('Failed to process snapshot');
    }
});

// @route   GET /api/share/view/:shareId
// @desc    Serve OpenGraph wrapped landing page for the image
router.get('/view/:shareId', (req, res) => {
    const { shareId } = req.params;
    const imageUrl = `${req.protocol}://${req.get('host')}/shares/${shareId}.jpg`;
    const gameUrl = `${req.protocol}://${req.get('host')}`;

    // Simple OpenGraph HTML wrapper
    const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Dominion Apex - Epic Base Layout</title>
        
        <!-- OpenGraph Meta Tags for Rich Previews -->
        <meta property="og:title" content="Dominion Apex - Check out my Empire!" />
        <meta property="og:description" content="I'm building an unstoppable fortress in Dominion Apex. Join me!" />
        <meta property="og:image" content="${imageUrl}" />
        <meta property="og:url" content="${gameUrl}" />
        <meta property="og:type" content="website" />
        
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="Dominion Apex - Check out my Empire!">
        <meta name="twitter:description" content="I'm building an unstoppable fortress in Dominion Apex. Join me!">
        <meta name="twitter:image" content="${imageUrl}">

        <style>
            body { margin: 0; padding: 0; background: #0b0e14; color: white; font-family: sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
            img { max-width: 90%; max-height: 70vh; border: 4px solid #00f2ff; border-radius: 12px; box-shadow: 0 0 20px rgba(0, 242, 255, 0.4); margin-bottom: 20px; }
            .btn { background: #00f2ff; color: black; font-weight: bold; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-size: 18px; transition: transform 0.2s; }
            .btn:hover { transform: scale(1.05); }
        </style>
    </head>
    <body>
        <h1 style="color: #00f2ff; margin-bottom: 5px;">Dominion Apex: Tactical World</h1>
        <p style="color: #cbd5e1; margin-bottom: 20px;">Commander's Layout Snapshot</p>
        <img src="${imageUrl}" alt="Game Snapshot">
        <a href="${gameUrl}" class="btn">PLAY DOMINION APEX NOW</a>
    </body>
    </html>
    `;

    res.send(html);
});

module.exports = router;
创新
