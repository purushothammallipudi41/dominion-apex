const express = require('express');
const router = express.Router();
const CustomMap = require('../models/CustomMap');

// @route   POST /api/maps/save
// @desc    Save a custom map layout
router.post('/save', async (req, res) => {
  const { userId, mapName, gridData } = req.body;

  try {
    const newMap = new CustomMap({
      creatorId: userId,
      mapName,
      gridData
    });
    await newMap.save();
    res.json(newMap);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/maps/:id
// @desc    Get custom map by ID
router.get('/:id', async (req, res) => {
    try {
        const map = await CustomMap.findById(req.params.id);
        if (!map) return res.status(404).json({ msg: 'Map not found' });
        res.json(map);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
});

module.exports = router;
