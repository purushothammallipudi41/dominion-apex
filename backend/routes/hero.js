const express = require('express');
const router = express.Router();
const Hero = require('../models/Hero');

// @route   POST /api/hero/upgrade-skill
// @desc    Upgrade a specific hero skill using SkillPoints
router.post('/upgrade-skill', async (req, res) => {
  const { userId, skillName } = req.body;

  try {
    const hero = await Hero.findOne({ userId });
    if (!hero) return res.status(404).json({ msg: 'Hero not found' });

    if (hero.skillPoints < 1) {
      return res.status(400).json({ msg: 'Insufficient SkillPoints' });
    }

    if (hero.skills[skillName] !== undefined) {
      hero.skillPoints -= 1;
      hero.skills[skillName] += 2; // +2% per point
      await hero.save();
      res.json(hero);
    } else {
      res.status(400).json({ msg: 'Invalid skill' });
    }
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// Helper: Award XP and Handle Level Ups
router.awardHeroXP = async (userId, xpAmount) => {
  try {
    let hero = await Hero.findOne({ userId });
    if (!hero) {
        hero = new Hero({ userId });
    }

    hero.experience += xpAmount;
    const xpNeeded = hero.level * 100;

    if (hero.experience >= xpNeeded) {
      hero.level += 1;
      hero.experience -= xpNeeded;
      hero.skillPoints += 3;
      console.log(`[RPG] Hero ${userId} Leveled Up! Now Level ${hero.level}`);
      await hero.save();
      return { leveledUp: true, hero };
    }

    await hero.save();
    return { leveledUp: false, hero };
  } catch (err) {
    console.error(err);
  }
};

module.exports = router;
