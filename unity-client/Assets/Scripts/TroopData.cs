using UnityEngine;

namespace DominionApex.Systems
{
    public enum TroopType
    {
        Infantry,
        Cavalry,
        Archer
    }

    /// <summary>
    /// ScriptableObject definition for tactical troop metadata, resource training costs, and basic stats.
    /// </summary>
    [CreateAssetMenu(fileName = "NewTroopData", menuName = "DominionApex/TroopData", order = 1)]
    public class TroopData : ScriptableObject
    {
        [Header("Classification")]
        [Tooltip("The unique identifying name of the unit type.")]
        public string UnitName = "Imperial Guard";

        [Tooltip("Categorization of the military unit class.")]
        public TroopType ClassCategory = TroopType.Infantry;

        [Header("Sovereign Power & Level")]
        [Tooltip("Passive military might score added to the player's profile upon training.")]
        public int MightRating = 120;

        [Tooltip("Base duration in seconds required to train a single unit.")]
        public float TrainingDuration = 10.0f;

        [Header("Resource Smelting Costs")]
        [Tooltip("Wood reserves required per unit.")]
        public int WoodCost = 250;

        [Tooltip("Food resources consumed per unit.")]
        public int FoodCost = 150;

        [Tooltip("Sovereign gold coins required to train the unit.")]
        public int GoldCost = 20;

        [Header("Tactical Combat Stats")]
        [Tooltip("Base maximum health of the unit.")]
        public float BaseHealth = 100.0f;

        [Tooltip("Base damage dealt during combat round calculations.")]
        public float BaseAttack = 15.0f;
    }
}
