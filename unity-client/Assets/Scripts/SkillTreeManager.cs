using UnityEngine;

namespace DominionApex.Systems
{
    /// <summary>
    /// Manages the Imperial Commander's skill tree buffs and applies them to the Unity engine systems.
    /// </summary>
    public class SkillTreeManager : MonoBehaviour
    {
        public static SkillTreeManager Instance;

        [Header("Active Buffs")]
        public float EconomicYieldMultiplier = 1.15f; // +15%
        public float MilitaryAttackMultiplier = 1.10f; // +10%
        public float ConstructionSpeedMultiplier = 1.05f; // +5%

        private void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        /// <summary>
        /// Applies the current buffs to a specific value.
        /// </summary>
        public float ApplyEconomicBuff(float baseValue)
        {
            return baseValue * EconomicYieldMultiplier;
        }

        public float ApplyMilitaryBuff(float baseValue)
        {
            return baseValue * MilitaryAttackMultiplier;
        }

        public float ApplyConstructionBuff(float baseValue)
        {
            return baseValue * ConstructionSpeedMultiplier;
        }

        /// <summary>
        /// Updates the multipliers based on HUD specialization data.
        /// </summary>
        public void UpdateMultipliers(float production, float attack, float construction)
        {
            EconomicYieldMultiplier = 1.0f + production;
            MilitaryAttackMultiplier = 1.0f + attack;
            ConstructionSpeedMultiplier = 1.0f + construction;
            
            Debug.Log($"[SKILLS] Multipliers Updated: Econ={EconomicYieldMultiplier}x, Mil={MilitaryAttackMultiplier}x");
        }
    }
}
