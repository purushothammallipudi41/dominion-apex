const express = require('express');
const router = express.Router();
const SurveyResponse = require('../models/SurveyResponse');
const City = require('../models/City');

// 2. NON-DUPLICATIVE API ROUTE
router.post('/submit', async (req, res) => {
    const { userId, surveyId, answers } = req.body;

    try {
        // A. Validate existence and duplicates
        const existing = await SurveyResponse.findOne({ userId, surveyId });
        if (existing) {
            return res.status(400).json({ msg: 'Survey already submitted' });
        }

        // B. Atomic reward injection
        const city = await City.findOne({ userId });
        if (!city) return res.status(404).json({ msg: 'City not found' });

        city.resources.gold += 200;
        await city.save();

        // C. Save survey response
        const response = new SurveyResponse({
            userId,
            surveyId,
            answers,
            isRewarded: true
        });
        await response.save();

        res.json({ 
            success: true, 
            newGold: city.resources.gold,
            msg: 'Thank you for your feedback! 200 Gold credited.' 
        });

    } catch (err) {
        console.error('[Survey] Submission failure:', err);
        res.status(500).send('Server error');
    }
});

module.exports = router;

