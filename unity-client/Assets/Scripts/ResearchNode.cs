using System;
using System.Collections.Generic;
using UnityEngine;

namespace DominionApex.Systems
{
    /// <summary>
    /// Categorized sectors of technological and administrative research.
    /// </summary>
    public enum ResearchCategory
    {
        Production,
        Military,
        Logistics,
        Siege
    }

    /// <summary>
    /// Struct defining prerequisite node requirements for research progression.
    /// </summary>
    [Serializable]
    public struct ResearchPrerequisite
    {
        [Tooltip("The prerequisite technology node that must be researched first.")]
        public ResearchNode prerequisiteNode;

        [Tooltip("The minimum level required of the prerequisite node to unlock this technology.")]
        public int requiredLevel;
    }

    /// <summary>
    /// ScriptableObject defining static requirements and level state of a single research technology.
    /// </summary>
    [CreateAssetMenu(fileName = "NewResearchNode", menuName = "RTS/Research Node")]
    public class ResearchNode : ScriptableObject
    {
        [Header("Node Identification")]
        [Tooltip("Unique technical key identifying this technology node.")]
        public string nodeID;

        [Tooltip("User-friendly name of the researched technology.")]
        public string techName;

        [Header("Level Configuration")]
        [Tooltip("The current researched level of the technology.")]
        public int currentLevel;

        [Tooltip("The maximum researchable level for this technology.")]
        public int maxLevel = 5;

        [Header("Classification")]
        [Tooltip("The category of the technology node.")]
        public ResearchCategory researchCategory;

        [Header("Buff Configuration")]
        [Tooltip("The current passive modifier buff multiplier/value applied to the player (scales with each level).")]
        public float passiveBuffValue;

        [Tooltip("The amount by which the passive buff value increments per research level.")]
        public float buffIncrementPerLevel = 0.02f; // e.g. +2% per level

        [Header("Unlocking Requirements")]
        [Tooltip("List of prerequisite research nodes and required levels needed to unlock this research.")]
        public List<ResearchPrerequisite> prerequisites = new List<ResearchPrerequisite>();

        /// <summary>
        /// Increments the current level and scales the passive buff accordingly.
        /// </summary>
        public void UpgradeLevel()
        {
            if (currentLevel < maxLevel)
            {
                currentLevel++;
                passiveBuffValue = currentLevel * buffIncrementPerLevel;
            }
        }

        /// <summary>
        /// Resets the node state back to the unresearched state (Level 0).
        /// </summary>
        public void ResetNode()
        {
            currentLevel = 0;
            passiveBuffValue = 0f;
        }

        private void OnValidate()
        {
            // Keep passive buff preview updated in real time inside the inspector
            passiveBuffValue = currentLevel * buffIncrementPerLevel;
        }
    }
}
