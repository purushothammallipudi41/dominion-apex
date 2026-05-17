const User = require('../models/User');
const City = require('../models/City');

// RTS Combat Balance Parameters
const AFFINITY_MULTIPLIER = 1.5;
const BASE_DAMAGE = 10;

async function executeCombatResolution(rally, targetCityId) {
    const targetCity = await City.findById(targetCityId);
    if (!targetCity) return { error: 'Target city not found' };

    // 1. Accumulate Rally Troops
    let attacker = {
        infantry: 0,
        cavalry: 0,
        archers: 0
    };

    rally.joinedArmies.forEach(army => {
        attacker.infantry += army.infantryCount;
        attacker.cavalry += army.cavalryCount;
        attacker.archers += army.archerCount;
    });

    let defender = {
        infantry: targetCity.military.infantry,
        cavalry: targetCity.military.cavalry,
        archers: targetCity.military.archers
    };

    const initialAttacker = { ...attacker };
    const initialDefender = { ...defender };

    // 1. DETERMINISTIC COMBAT MATH: Proportional Losses & Round History
    const { getAllianceModifiers } = require('../utils/TechModifiers');
    const { AllianceTreasury } = require('../models/AllianceTreasury');
    const { TOWN_SKIN_CATALOG } = require('../models/User');
    
    const attackerMods = await getAllianceModifiers(rally.allianceTag);
    const defenderMods = await getAllianceModifiers(null); 

    // CROSS-REALM OVERRIDE: Inject invasive shadow tech buffs if attacker is foreign
    const currentServerId = process.env.SERVER_ID || 'SERVER_01';
    if (rally.serverOriginId && rally.serverOriginId !== currentServerId) {
        const InvasiveUserShadow = require('../models/InvasiveUserShadow');
        const shadow = await InvasiveUserShadow.findOne({ userId: rally.leaderId });
        if (shadow && shadow.techBuffs) {
            attackerMods.troopDamageMultiplier = (attackerMods.troopDamageMultiplier || 1) * (shadow.techBuffs.damageMult || 1.15);
        }
    }

    // Fetch Defender Town Skin Buffs
    const defenderUser = await User.findById(targetCity.userId).select('activeSkins');
    const activeTownSkinId = defenderUser ? (defenderUser.activeSkins?.town || 'default_saloon') : 'default_saloon';
    const townSkin = TOWN_SKIN_CATALOG.find(s => s.skinId === activeTownSkinId) || TOWN_SKIN_CATALOG[0];
    
    // Inject Skin Buffs into defender modifiers
    defenderMods.wallHpMult = townSkin.buffs?.wallHpMult || 1.0;
    // (If wall HP mechanic existed, it would be multiplied by this value here)

    // Execution Morale Buff Injection
    const attackerMorale = await AllianceTreasury.findOne({ 
        allianceTag: rally.allianceTag,
        "activeFactionBuffs.executionMorale.isActive": true,
        "activeFactionBuffs.executionMorale.expiresAt": { $gt: new Date() }
    });
    if (attackerMorale) {
        attackerMods.troopDamageMultiplier = (attackerMods.troopDamageMultiplier || 1) * 1.10;
    }

    while (
        (attacker.infantry + attacker.cavalry + attacker.archers > 0) &&
        (defender.infantry + defender.cavalry + defender.archers > 0) &&
        round <= 100 
    ) {
        const prevAtk = { ...attacker };
        const prevDef = { ...defender };

        const atkDmg = calculateDamage(attacker, defender, attackerMods, defenderMods);
        const defDmg = calculateDamage(defender, attacker, defenderMods, attackerMods);

        applyLosses(defender, atkDmg);
        applyLosses(attacker, defDmg);

        roundHistory.push({
            roundNumber: round,
            attackerLosses: {
                infantry: prevAtk.infantry - attacker.infantry,
                cavalry: prevAtk.cavalry - attacker.cavalry,
                archers: prevAtk.archers - attacker.archers
            },
            defenderLosses: {
                infantry: prevDef.infantry - defender.infantry,
                cavalry: prevDef.cavalry - defender.cavalry,
                archers: prevDef.archers - defender.archers
            }
        });

        round++;
    }

    const survivorRatio = (attacker.infantry + attacker.cavalry + attacker.archers) / (initialAttacker.infantry + initialAttacker.cavalry + initialAttacker.archers || 1);

    rally.joinedArmies = rally.joinedArmies.map(army => {
        return {
            ...army,
            infantryCount: Math.floor(army.infantryCount * survivorRatio),
            cavalryCount: Math.floor(army.cavalryCount * survivorRatio),
            archerCount: Math.floor(army.archerCount * survivorRatio),
            troopCount: Math.floor(army.troopCount * survivorRatio)
        };
    });

    // Update Target City
    targetCity.military.infantry = Math.max(0, defender.infantry);
    targetCity.military.cavalry = Math.max(0, defender.cavalry);
    targetCity.military.archers = Math.max(0, defender.archers);
    await targetCity.save();

    const finalReport = await generateCombatReport(rally, targetCity, initialAttacker, attacker, initialDefender, defender, roundHistory);

    // BOUNTY SYSTEM HOOK: Check if the defeated defender has an active bounty
    const attackerWon = (attacker.infantry + attacker.cavalry + attacker.archers > 0);
    if (attackerWon) {
        try {
            const BountyContract = require('../models/BountyContract');
            const activeBounty = await BountyContract.findOne({ 
                targetUserId: targetCity.userId, 
                status: 'ACTIVE' 
            });

            if (activeBounty) {
                console.log(`[Bounty] Bounty Claimed! Target: ${targetCity.userId}, Hunter: ${rally.leaderId}`);
                activeBounty.status = 'CLAIMED';
                activeBounty.hunterId = rally.leaderId;
                await activeBounty.save();

                await City.updateOne(
                    { userId: rally.leaderId },
                    { $inc: {
                        "resources.wood": activeBounty.escrowReward.wood,
                        "resources.iron": activeBounty.escrowReward.iron,
                        "resources.stone": activeBounty.escrowReward.stone,
                        "resources.food": activeBounty.escrowReward.food
                    }}
                );

                // BOUNTY HUNTER STATS HOOK: Tracking Achievement and Leaderboard Points
                try {
                    const BountyHunterStats = require('../models/BountyHunterStats');
                    const hunterUser = await User.findById(rally.leaderId).select('username currentAvatarId');
                    
                    const pointBoost = 100 + Math.floor((
                        activeBounty.escrowReward.wood + 
                        activeBounty.escrowReward.iron + 
                        activeBounty.escrowReward.stone + 
                        activeBounty.escrowReward.food
                    ) / 100);

                    await BountyHunterStats.findOneAndUpdate(
                        { userId: rally.leaderId },
                        { 
                            $setOnInsert: { username: hunterUser.username, currentAvatarId: hunterUser.currentAvatarId },
                            $inc: {
                                contractsClaimedCount: 1,
                                totalBountyPoints: pointBoost,
                                "totalResourcesPillaged.wood": activeBounty.escrowReward.wood,
                                "totalResourcesPillaged.iron": activeBounty.escrowReward.iron,
                                "totalResourcesPillaged.stone": activeBounty.escrowReward.stone,
                                "totalResourcesPillaged.food": activeBounty.escrowReward.food
                            }
                        },
                        { upsert: true, new: true }
                    );
                } catch (statErr) {
                    console.error('[Bounty Stats] Error updating hunter stats:', statErr);
                }

                const { sendInGameMail } = require('../utils/AlertManager');
                await sendInGameMail(rally.leaderId, 'SYSTEM', 'Bounty Contract Claimed', `The contract on ${activeBounty.targetUsername} has been fulfilled. Rewards transferred.`);
                await sendInGameMail(targetCity.userId, 'SYSTEM', 'Wanted Poster Executed', `You have been brought to justice by ${rally.leaderId}. Bounty claimed.`);
            }
        } catch (_) {}
    }

    return {
        winner: (attacker.infantry + attacker.cavalry + attacker.archers > 0) ? 'ATTACKER' : 'DEFENDER',
        attackerCasualties: {
            infantry: initialAttacker.infantry - attacker.infantry,
            cavalry: initialAttacker.cavalry - attacker.cavalry,
            archers: initialAttacker.archers - attacker.archers
        },
        defenderCasualties: {
            infantry: initialDefender.infantry - defender.infantry,
            cavalry: initialDefender.cavalry - defender.cavalry,
            archers: initialDefender.archers - defender.archers
        },
        survivingRallyArmies: rally.joinedArmies,
        reportId: finalReport._id,
        rounds: round - 1
    };
}

async function generateCombatReport(rally, targetCity, initAtk, currAtk, initDef, currDef, roundHistory) {
    const CombatReport = require('../models/CombatReport');
    const { AllianceTreasury, TreasuryLedger } = require('../models/AllianceTreasury');
    const result = (currAtk.infantry + currAtk.cavalry + currAtk.archers > 0) ? 'VICTORY' : 'DEFEAT';
    
    // PLUNDERABLE RESOURCES — Gold is structurally protected and NEVER looted
    // SECURITY RULE: gold key is intentionally excluded from all loot pools
    const LOOTABLE_KEYS = ['wood', 'iron', 'stone', 'food'];
    const LOOT_RATE = result === 'VICTORY' ? 0.1 : 0; // 10% of defender warehouse on breach

    const lootPool = {};
    let totalLootPool = 0;
    for (const key of LOOTABLE_KEYS) {
        const amount = Math.floor((targetCity.resources[key] || 0) * LOOT_RATE);
        lootPool[key] = amount;
        totalLootPool += amount;
    }

    let taxedResources = {};
    for (const key of LOOTABLE_KEYS) taxedResources[key] = 0;

    if (result === 'VICTORY' && rally.allianceTag) {
        const treasury = await AllianceTreasury.findOne({ allianceTag: rally.allianceTag });
        if (treasury) {
            const inc = {};
            for (const key of LOOTABLE_KEYS) {
                taxedResources[key] = Math.floor(lootPool[key] * treasury.taxRate);
                lootPool[key] -= taxedResources[key];
                inc[`balance.${key}`] = taxedResources[key];
            }
            await AllianceTreasury.updateOne({ allianceTag: rally.allianceTag }, { $inc: inc });
            await TreasuryLedger.create({
                allianceTag: rally.allianceTag,
                type: 'TAX_DEPOSIT',
                amount: taxedResources,
                timestamp: new Date()
            });
        }
    }

    // CROSS-SERVER SCORING & ESCROW PROTOCOL
    const currentServerId = process.env.SERVER_ID || 'SERVER_01';
    const isInvader = rally.serverOriginId && rally.serverOriginId !== currentServerId;
    
    if (isInvader && result === 'VICTORY') {
        try {
            const FrontierInvasion = require('../models/FrontierInvasion');
            const InvasiveUserShadow = require('../models/InvasiveUserShadow');

            // 1. Escrow Plunder into Shadow
            await InvasiveUserShadow.updateOne(
                { userId: rally.leaderId },
                { $inc: {
                    "escrowResources.wood": lootPool.wood,
                    "escrowResources.iron": lootPool.iron,
                    "escrowResources.stone": lootPool.stone,
                    "escrowResources.food": lootPool.food
                }}
            );

            // 2. Atomic War Points Increment
            const warPointsGained = Math.floor(totalLootPool / 100) + 500; // 500 base for victory + scaling
            await FrontierInvasion.updateOne(
                { targetServerId: currentServerId, status: 'WAR_ACTIVE', "allianceScores.allianceTag": rally.allianceTag },
                { $inc: { "allianceScores.$.warPoints": warPointsGained } }
            );

            console.log(`[CrossRealm-Combat] ${rally.allianceTag} earned ${warPointsGained} war points.`);
        } catch (err) {
            console.error('[CrossRealm-Combat] Error updating scores:', err);
        }
    }

    // DEDUCTION PROTOCOL: Substract only base resources from defender warehouse
    const defenderDeduction = {};
    for (const key of LOOTABLE_KEYS) {
        const totalStolen = (lootPool[key] || 0) + (taxedResources[key] || 0);
        if (totalStolen > 0) {
            defenderDeduction[`resources.${key}`] = -totalStolen;
        }
    }
    
    if (Object.keys(defenderDeduction).length > 0) {
        await City.updateOne({ _id: targetCity._id }, { $inc: defenderDeduction });
    }

    const powerWeights = rally.joinedArmies.map(army => {
        return army.infantryCount * 1.0 + army.cavalryCount * 1.5 + army.archerCount * 1.2;
    });
    const totalPower = powerWeights.reduce((a, b) => a + b, 0) || 1;

    const report = new CombatReport({
        rallyId: rally._id,
        allianceTag: rally.allianceTag,
        targetCoordinates: rally.targetCoordinates,
        result: result,
        attackerTotals: {
            initial: initAtk,
            remaining: currAtk,
            losses: {
                infantry: initAtk.infantry - currAtk.infantry,
                cavalry: initAtk.cavalry - currAtk.cavalry,
                archers: initAtk.archers - currAtk.archers
            }
        },
        defenderTotals: {
            initial: initDef,
            remaining: currDef,
            losses: {
                infantry: initDef.infantry - currDef.infantry,
                cavalry: initDef.cavalry - currDef.cavalry,
                archers: initDef.archers - currDef.archers
            }
        },
        playerContributions: rally.joinedArmies.map((army, idx) => {
            const share = powerWeights[idx] / totalPower;
            // Distribute loot (no gold)
            const gained = {};
            for (const key of LOOTABLE_KEYS) gained[key] = Math.floor(lootPool[key] * share);
            return {
                userId: army.userId,
                username: 'Commander',
                troopsSent: { infantry: army.infantryCount, cavalry: army.cavalryCount, archers: army.archerCount },
                troopsLost: {
                    infantry: Math.floor(army.infantryCount * (1 - (currAtk.infantry / initAtk.infantry || 0))),
                    cavalry: Math.floor(army.cavalryCount * (1 - (currAtk.cavalry / initAtk.cavalry || 0))),
                    archers: Math.floor(army.archerCount * (1 - (currAtk.archers / initAtk.archers || 0)))
                },
                lootGained: gained // gold key intentionally absent
            };
        }),
        roundHistory: roundHistory
    });

    await report.save();

    // COMBAT ANALYTICS HOOK: Record Lifetime Force Kills for Profile Inspector
    try {
        const BountyHunterStats = require('../models/BountyHunterStats');
        const atkLosses = (initAtk.infantry - currAtk.infantry) + (initAtk.cavalry - currAtk.cavalry) + (initAtk.archers - currAtk.archers);
        const defLosses = (initDef.infantry - currDef.infantry) + (initDef.cavalry - currDef.cavalry) + (initDef.archers - currDef.archers);

        // Attacker Kills (Defenders lost)
        if (defLosses > 0) {
            const leader = await User.findById(rally.leaderId).select('username currentAvatarId');
            await BountyHunterStats.findOneAndUpdate(
                { userId: rally.leaderId },
                { 
                    $setOnInsert: { username: leader.username, currentAvatarId: leader.currentAvatarId },
                    $inc: { lifetimeForceKills: defLosses } 
                },
                { upsert: true }
            );
        }

        // Defender Kills (Attackers lost)
        if (atkLosses > 0) {
            const defender = await User.findById(targetCity.userId).select('username currentAvatarId');
            await BountyHunterStats.findOneAndUpdate(
                { userId: targetCity.userId },
                { 
                    $setOnInsert: { username: defender.username, currentAvatarId: defender.currentAvatarId },
                    $inc: { lifetimeForceKills: atkLosses } 
                },
                { upsert: true }
            );
        }
    } catch (statErr) {
        console.error('[Combat Stats] Error updating kills:', statErr);
    }

    // WAR SCORE HOOKS: Update score if alliances are at war
    const { AllianceWar } = require('../models/AllianceWar');
    const activeWar = await AllianceWar.findOne({
        $or: [
            { challengerTag: rally.allianceTag, targetTag: targetCity.allianceTag },
            { challengerTag: targetCity.allianceTag, targetTag: rally.allianceTag }
        ],
        status: 'ACTIVE'
    });

    if (activeWar) {
        const totalTroopsLost = (initAtk.infantry - currAtk.infantry) + (initAtk.cavalry - currAtk.cavalry) + (initAtk.archers - currAtk.archers);
        const defenderTroopsLost = (initDef.infantry - currDef.infantry) + (initDef.cavalry - currDef.cavalry) + (initDef.archers - currDef.archers);
        
        const attackerPoints = Math.floor(defenderTroopsLost / 100); // 1 point per 100 kills
        const defenderPoints = Math.floor(totalTroopsLost / 100);

        if (activeWar.challengerTag === rally.allianceTag) {
            await AllianceWar.updateOne({ _id: activeWar._id }, { 
                $inc: { "warScore.challenger": attackerPoints, "warScore.target": defenderPoints } 
            });
        } else {
            await AllianceWar.updateOne({ _id: activeWar._id }, { 
                $inc: { "warScore.challenger": defenderPoints, "warScore.target": attackerPoints } 
            });
        }
    }
    
    // 5. ALLIANCE QUESTS: Increment KILLS
    const { AllianceQuestProgress } = require('../models/AllianceQuest');
    const attackerKills = (initDef.infantry - currDef.infantry) + (initDef.cavalry - currDef.cavalry) + (initDef.archers - currDef.archers);
    const defenderKills = (initAtk.infantry - currAtk.infantry) + (initAtk.cavalry - currAtk.cavalry) + (initAtk.archers - currAtk.archers);

    if (rally.allianceTag && attackerKills > 0) {
        await AllianceQuestProgress.updateOne(
            { allianceTag: rally.allianceTag, "activeQuests.metricType": "KILLS" },
            { $inc: { "activeQuests.$.currentValue": attackerKills } }
        ).catch(() => {}); // Silent catch if quest not active
    }
    if (targetCity.allianceTag && defenderKills > 0) {
        await AllianceQuestProgress.updateOne(
            { allianceTag: targetCity.allianceTag, "activeQuests.metricType": "KILLS" },
            { $inc: { "activeQuests.$.currentValue": defenderKills } }
        ).catch(() => {});
    }

    return report;
}

function calculateDamage(offense, defense, atkMods = { troopDamageMultiplier: 1 }, defMods = { infantryDefenseMultiplier: 1 }) {
    // 3. Rock-Paper-Scissors Affinity Matrix
    // Infantry > Cavalry, Cavalry > Archers, Archers > Infantry
    let totalDmg = 0;
    
    const globalAtkBonus = atkMods.troopDamageMultiplier || 1;

    // Infantry phase
    const infDmg = (offense.infantry * BASE_DAMAGE) * globalAtkBonus;
    totalDmg += infDmg * (defense.cavalry > 0 ? AFFINITY_MULTIPLIER : 1.0);
    
    // Cavalry phase
    const cavDmg = (offense.cavalry * BASE_DAMAGE) * globalAtkBonus;
    totalDmg += cavDmg * (defense.archers > 0 ? AFFINITY_MULTIPLIER : 1.0);
    
    // Archer phase
    const arcDmg = (offense.archers * BASE_DAMAGE) * globalAtkBonus;
    totalDmg += arcDmg * (defense.infantry > 0 ? AFFINITY_MULTIPLIER : 1.0);

    return totalDmg / 100; // Normalize
}

function applyLosses(army, damage) {
    const totalUnits = army.infantry + army.cavalry + army.archers;
    if (totalUnits <= 0) return;

    const infWeight = army.infantry / totalUnits;
    const cavWeight = army.cavalry / totalUnits;
    const arcWeight = army.archers / totalUnits;

    army.infantry = Math.max(0, Math.floor(army.infantry - damage * infWeight));
    army.cavalry = Math.max(0, Math.floor(army.cavalry - damage * cavWeight));
    army.archers = Math.max(0, Math.floor(army.archers - damage * arcWeight));
}

function calculateLossRatio(initial, current) {
    const initTotal = initial.infantry + initial.cavalry + initial.archers;
    const currTotal = current.infantry + current.cavalry + current.archers;
    return initTotal > 0 ? (initTotal - currTotal) / initTotal : 1;
}

module.exports = {
    executeCombatResolution
};

