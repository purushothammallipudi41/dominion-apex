const CampaignLevels = {
    'mission_1_1': {
        missionId: 'mission_1_1',
        chapter: 1,
        title: 'The Outskirts',
        description: 'Clear the bandit camp on the edge of the dominion.',
        prerequisite: null,
        mapGridData: [
            // Simplified grid layout (0: grass, 1: wall)
            [1, 1, 1, 1, 1],
            [1, 0, 0, 0, 1],
            [1, 0, 1, 0, 1],
            [1, 0, 0, 0, 1],
            [1, 1, 1, 1, 1]
        ],
        enemySpawns: [
            { type: 'BANDIT_INFANTRY', x: 2, y: 1, health: 50, damage: 10 },
            { type: 'BANDIT_INFANTRY', x: 3, y: 3, health: 50, damage: 10 }
        ],
        rewards: {
            gold: 1500,
            timber: 1000,
            unlockHeroSkillId: 'BASIC_STRIKE'
        }
    },
    'mission_1_2': {
        missionId: 'mission_1_2',
        chapter: 1,
        title: 'Forest Ambush',
        description: 'Survive the ambush in the deep woods.',
        prerequisite: 'mission_1_1',
        mapGridData: [
            [0, 1, 0, 1, 0],
            [1, 0, 1, 0, 1],
            [0, 1, 0, 1, 0],
            [1, 0, 1, 0, 1],
            [0, 1, 0, 1, 0]
        ],
        enemySpawns: [
            { type: 'BANDIT_ARCHER', x: 0, y: 0, health: 40, damage: 15 },
            { type: 'BANDIT_ARCHER', x: 4, y: 4, health: 40, damage: 15 },
            { type: 'BANDIT_CAVALRY', x: 2, y: 2, health: 100, damage: 25 }
        ],
        rewards: {
            gold: 3000,
            timber: 2500,
            unlockHeroSkillId: 'SWIFT_WIND'
        }
    }
};

module.exports = CampaignLevels;
创新
