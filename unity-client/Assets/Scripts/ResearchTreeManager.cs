using System.Collections.Generic;
using UnityEngine;

namespace DominionApex.Systems
{
    /// <summary>
    /// Manages the player's research progression, verifies prerequisite technology nodes, 
    /// and tracks active passive buffs.
    /// </summary>
    public class ResearchTreeManager : MonoBehaviour
    {
        public static ResearchTreeManager Instance { get; private set; }

        [Header("Research Catalog")]
        [Tooltip("Active list of all research nodes that have been unlocked (at least level 1).")]
        public List<ResearchNode> unlockedNodes = new List<ResearchNode>();

        private void Awake()
        {
            // Singleton setup
            if (Instance == null)
            {
                Instance = this;
            }
            else
            {
                Destroy(gameObject);
                return;
            }
        }

        /// <summary>
        /// Validates whether a given technology node is eligible to be researched/upgraded.
        /// Verifies prerequisite levels are met and that the technology isn't already capped.
        /// </summary>
        /// <param name="node">The research node to evaluate.</param>
        /// <returns>True if all requirements are met; otherwise false.</returns>
        public bool CanResearch(ResearchNode node)
        {
            if (node == null)
            {
                Debug.LogError("[RESEARCH] CanResearch validation failed: ResearchNode is null!");
                return false;
            }

            // 1. Check if already at maximum technology level
            if (node.currentLevel >= node.maxLevel)
            {
                Debug.LogWarning($"[RESEARCH] {node.techName} is already at its maximum level ({node.maxLevel}/{node.maxLevel})!");
                return false;
            }

            // 2. Validate all prerequisite dependencies
            foreach (var prerequisite in node.prerequisites)
            {
                ResearchNode prereqNode = prerequisite.prerequisiteNode;
                if (prereqNode == null) continue;

                int requiredLvl = prerequisite.requiredLevel;

                // Prerequisite must be researched to at least the required level
                if (prereqNode.currentLevel < requiredLvl)
                {
                    Debug.LogWarning($"[RESEARCH] Cannot research {node.techName}: " +
                                     $"Prerequisite '{prereqNode.techName}' is level {prereqNode.currentLevel}, " +
                                     $"but must be at least level {requiredLvl}!");
                    return false;
                }
            }

            // All validations succeeded
            return true;
        }

        /// <summary>
        /// Initiates the research/upgrade process for a node, incrementing its level and buff yields.
        /// </summary>
        /// <param name="node">The target research node to upgrade.</param>
        public bool ResearchTech(ResearchNode node)
        {
            if (!CanResearch(node))
            {
                Debug.LogWarning($"[RESEARCH] Upgrade failed: Prerequisites not satisfied for '{node.techName}'.");
                return false;
            }

            // Perform upgrade
            node.UpgradeLevel();

            // Append to unlocked nodes database if this is the initial research unlock (Level 1)
            if (node.currentLevel == 1 && !unlockedNodes.Contains(node))
            {
                unlockedNodes.Add(node);
            }

            Debug.Log($"[RESEARCH] Research upgraded! '{node.techName}' is now Level {node.currentLevel}/{node.maxLevel}. " +
                      $"Passive Buff: +{(node.passiveBuffValue * 100f):F1}% ({node.researchCategory} Category)");

            return true;
        }

        // ==========================================
        // Sandbox Testing Context Menus
        // ==========================================

        [ContextMenu("Test Sandbox Research Progression")]
        public void TestSandboxResearch()
        {
            // Clean state for testing
            unlockedNodes.Clear();

            // 1. Create a base prerequisite node (Agriculture)
            ResearchNode agricultureNode = ScriptableObject.CreateInstance<ResearchNode>();
            agricultureNode.nodeID = "AGRI_01";
            agricultureNode.techName = "Advanced Agriculture";
            agricultureNode.researchCategory = ResearchCategory.Production;
            agricultureNode.currentLevel = 0;
            agricultureNode.maxLevel = 5;
            agricultureNode.buffIncrementPerLevel = 0.05f; // +5% yield per level

            // 2. Create a child node (Granary Logistics) that depends on Agriculture Level 2
            ResearchNode granaryNode = ScriptableObject.CreateInstance<ResearchNode>();
            granaryNode.nodeID = "GRAN_01";
            granaryNode.techName = "Granary Expansion";
            granaryNode.researchCategory = ResearchCategory.Logistics;
            granaryNode.currentLevel = 0;
            granaryNode.maxLevel = 3;
            granaryNode.buffIncrementPerLevel = 0.02f; // +2% storage per level

            // Add prerequisite connection
            ResearchPrerequisite req = new ResearchPrerequisite
            {
                prerequisiteNode = agricultureNode,
                requiredLevel = 2
            };
            granaryNode.prerequisites.Add(req);

            Debug.Log("[RESEARCH TEST] --- Sandbox Research Test Initiated ---");
            Debug.Log($"[RESEARCH TEST] 1. Agriculture prerequisites met? {CanResearch(agricultureNode)} (Expected: True)");
            ResearchTech(agricultureNode); // Upgrade Agriculture to Level 1
            
            Debug.Log($"[RESEARCH TEST] 2. Granary prerequisites met? {CanResearch(granaryNode)} (Expected: False - Agri is Lv. 1)");
            
            ResearchTech(agricultureNode); // Upgrade Agriculture to Level 2
            Debug.Log($"[RESEARCH TEST] 3. Agriculture upgraded to Level {agricultureNode.currentLevel}. Granary prerequisites met? {CanResearch(granaryNode)} (Expected: True)");

            if (CanResearch(granaryNode))
            {
                ResearchTech(granaryNode); // Research Granary Level 1
            }

            Debug.Log($"[RESEARCH TEST] 4. Unlocked nodes count: {unlockedNodes.Count} (Expected: 2)");
            foreach (var node in unlockedNodes)
            {
                Debug.Log($"[RESEARCH TEST] - Unlocked: {node.techName} (Lv. {node.currentLevel}, Buff: +{node.passiveBuffValue * 100f}%)");
            }
            Debug.Log("[RESEARCH TEST] --- Sandbox Research Test Completed ---");
        }
    }
}
