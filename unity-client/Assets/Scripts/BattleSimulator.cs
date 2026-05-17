using System;
using System.Collections.Generic;
using UnityEngine;

namespace DominionApex.Systems
{
    [Serializable]
    public class ArmyStack
    {
        public TroopData Troop;
        public int Count;

        public ArmyStack(TroopData troop, int count)
        {
            Troop = troop;
            Count = count;
        }
    }

    [Serializable]
    public class CombatResultLog
    {
        public bool PlayerVictor;
        public List<ArmyStack> SurvivingPlayerArmy = new List<ArmyStack>();
        public List<ArmyStack> SurvivingHostileArmy = new List<ArmyStack>();
        public int PlayerKills;
        public int PlayerLossesDead;
        public int PlayerLossesWounded;
        public string CombatTimeline;
    }

    /// <summary>
    /// Implements high-fidelity, deterministic round-based combat calculations with tactical rock-paper-scissors counters and hospital integration.
    /// </summary>
    public class BattleSimulator : MonoBehaviour
    {
        public static BattleSimulator Instance { get; private set; }

        private void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        /// <summary>
        /// Deterministically resolves an engagement between player stacks and hostile stacks.
        /// </summary>
        public CombatResultLog ResolveCombat(List<ArmyStack> playerArmy, List<ArmyStack> hostileArmy, float terrainMultiplier = 1.0f)
        {
            CombatResultLog result = new CombatResultLog();
            
            // Deep copy armies to avoid mutating the original inventory stacks
            List<ArmyStack> activePlayer = CloneArmy(playerArmy);
            List<ArmyStack> activeHostile = CloneArmy(hostileArmy);

            System.Text.StringBuilder timeline = new System.Text.StringBuilder();
            timeline.AppendLine("--- BATTLE INITIATED ---");

            int initialPlayerCount = GetTotalTroops(activePlayer);
            int initialHostileCount = GetTotalTroops(activeHostile);

            int round = 1;
            const int maxRounds = 50; // Prevention against infinite loops

            while (GetTotalTroops(activePlayer) > 0 && GetTotalTroops(activeHostile) > 0 && round <= maxRounds)
            {
                timeline.AppendLine($"\n[ROUND {round}]");

                // Calculate cumulative attack power
                float playerPower = CalculateArmyAttack(activePlayer, activeHostile, out float playerTotalHp);
                float hostilePower = CalculateArmyAttack(activeHostile, activePlayer, out float hostileTotalHp);

                // Apply terrain advantages
                playerPower *= terrainMultiplier;

                timeline.AppendLine($"Player Army: {GetTotalTroops(activePlayer)} troops (Attack: {playerPower:F1}, HP Pool: {playerTotalHp:F1})");
                timeline.AppendLine($"Hostile Army: {GetTotalTroops(activeHostile)} troops (Attack: {hostilePower:F1}, HP Pool: {hostileTotalHp:F1})");

                // Resolve simultaneous round damage
                ApplyDamageToArmy(activePlayer, hostilePower);
                ApplyDamageToArmy(activeHostile, playerPower);

                round++;
            }

            int finalPlayerCount = GetTotalTroops(activePlayer);
            int finalHostileCount = GetTotalTroops(activeHostile);

            result.PlayerVictor = finalPlayerCount > 0 && finalHostileCount == 0;
            result.PlayerKills = initialHostileCount - finalHostileCount;
            
            int totalPlayerLosses = initialPlayerCount - finalPlayerCount;

            // Integrate with WallDefenseManager hospital capacity limits
            int hospitalCapacity = 5000;
            if (WallDefenseManager.Instance != null)
            {
                hospitalCapacity = WallDefenseManager.Instance.woundedHospitalCapacity;
            }

            // 60% of casualties are wounded, capped by hospital capacity; rest are dead
            int calculatedWounded = Mathf.FloorToInt(totalPlayerLosses * 0.60f);
            result.PlayerLossesWounded = Mathf.Min(calculatedWounded, hospitalCapacity);
            result.PlayerLossesDead = totalPlayerLosses - result.PlayerLossesWounded;

            result.SurvivingPlayerArmy = activePlayer;
            result.SurvivingHostileArmy = activeHostile;

            timeline.AppendLine("\n--- ENGAGEMENT CONCLUDED ---");
            timeline.AppendLine(result.PlayerVictor ? "Outcome: VICTORY for the Player!" : "Outcome: DEFEAT for the Player!");
            timeline.AppendLine($"Player Losses: {result.PlayerLossesDead} Dead, {result.PlayerLossesWounded} Wounded (Hospital Capacity: {hospitalCapacity})");
            timeline.AppendLine($"Hostile Casualties: {result.PlayerKills} Slain");

            result.CombatTimeline = timeline.ToString();
            return result;
        }

        private List<ArmyStack> CloneArmy(List<ArmyStack> source)
        {
            List<ArmyStack> clone = new List<ArmyStack>();
            foreach (var s in source)
            {
                if (s.Troop != null && s.Count > 0)
                {
                    clone.Add(new ArmyStack(s.Troop, s.Count));
                }
            }
            return clone;
        }

        private int GetTotalTroops(List<ArmyStack> army)
        {
            int count = 0;
            foreach (var s in army) count += s.Count;
            return count;
        }

        /// <summary>
        /// Calculates cumulative army stats while applying the rock-paper-scissors counter coefficients.
        /// </summary>
        private float CalculateArmyAttack(List<ArmyStack> attacker, List<ArmyStack> defender, out float totalHp)
        {
            float totalAttack = 0f;
            totalHp = 0f;

            // Determine dominant defender class to evaluate counters
            TroopType? dominantDefenderType = GetDominantType(defender);

            foreach (var stack in attacker)
            {
                if (stack.Troop == null || stack.Count <= 0) continue;

                float stackHp = stack.Troop.BaseHealth * stack.Count;
                float stackAttack = stack.Troop.BaseAttack * stack.Count;

                // Apply tactical rock-paper-scissors counters (+25% damage):
                // Infantry > Cavalry > Archers > Infantry
                if (dominantDefenderType.HasValue)
                {
                    TroopType defType = dominantDefenderType.Value;
                    if (stack.Troop.ClassCategory == TroopType.Infantry && defType == TroopType.Cavalry)
                    {
                        stackAttack *= 1.25f;
                    }
                    else if (stack.Troop.ClassCategory == TroopType.Cavalry && defType == TroopType.Archer)
                    {
                        stackAttack *= 1.25f;
                    }
                    else if (stack.Troop.ClassCategory == TroopType.Archer && defType == TroopType.Infantry)
                    {
                        stackAttack *= 1.25f;
                    }
                }

                totalAttack += stackAttack;
                totalHp += stackHp;
            }

            return totalAttack;
        }

        private TroopType? GetDominantType(List<ArmyStack> army)
        {
            if (army.Count == 0) return null;

            Dictionary<TroopType, int> counts = new Dictionary<TroopType, int>
            {
                { TroopType.Infantry, 0 },
                { TroopType.Cavalry, 0 },
                { TroopType.Archer, 0 }
            };

            foreach (var stack in army)
            {
                if (stack.Troop != null)
                {
                    counts[stack.Troop.ClassCategory] += stack.Count;
                }
            }

            TroopType dominant = TroopType.Infantry;
            int maxCount = -1;

            foreach (var kvp in counts)
            {
                if (kvp.Value > maxCount)
                {
                    maxCount = kvp.Value;
                    dominant = kvp.Key;
                }
            }

            return maxCount > 0 ? (TroopType?)dominant : null;
        }

        /// <summary>
        /// Distributes incoming round damage proportionally across all surviving troop stacks.
        /// </summary>
        private void ApplyDamageToArmy(List<ArmyStack> army, float damage)
        {
            int initialTotal = GetTotalTroops(army);
            if (initialTotal <= 0 || damage <= 0) return;

            for (int i = army.Count - 1; i >= 0; i--)
            {
                var stack = army[i];
                // Proportional damage share based on stack size ratio
                float ratio = (float)stack.Count / initialTotal;
                float stackDamage = damage * ratio;

                float troopHpPool = stack.Troop.BaseHealth;
                int casualties = Mathf.FloorToInt(stackDamage / troopHpPool);

                stack.Count = Mathf.Max(0, stack.Count - casualties);
                if (stack.Count == 0)
                {
                    army.RemoveAt(i);
                }
            }
        }

        // ==========================================
        // Sandbox Testing Context Menus
        // ==========================================

        [ContextMenu("Simulate Sandbox Battle: Cavalry vs. Infantry")]
        public void TestSimulateBattle()
        {
            // 1. Create Troop configurations
            TroopData playerCavalry = ScriptableObject.CreateInstance<TroopData>();
            playerCavalry.UnitName = "Royal Lancer";
            playerCavalry.ClassCategory = TroopType.Cavalry;
            playerCavalry.BaseHealth = 120.0f;
            playerCavalry.BaseAttack = 20.0f;

            TroopData enemyInfantry = ScriptableObject.CreateInstance<TroopData>();
            enemyInfantry.UnitName = "Barbarian Raider";
            enemyInfantry.ClassCategory = TroopType.Infantry;
            enemyInfantry.BaseHealth = 90.0f;
            enemyInfantry.BaseAttack = 14.0f;

            // 2. Build Armies
            List<ArmyStack> playerArmy = new List<ArmyStack>
            {
                new ArmyStack(playerCavalry, 500) // 500 Lancers
            };

            List<ArmyStack> hostileArmy = new List<ArmyStack>
            {
                new ArmyStack(enemyInfantry, 800) // 800 Raiders
            };

            Debug.Log("[BATTLE SIM] Starting tactical combat simulation in sandbox...");
            
            // 3. Run simulator
            CombatResultLog result = ResolveCombat(playerArmy, hostileArmy);

            // Print the battle narration
            Debug.Log(result.CombatTimeline);
        }
    }
}
