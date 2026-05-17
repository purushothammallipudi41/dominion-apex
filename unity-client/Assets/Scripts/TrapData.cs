using UnityEngine;

namespace DominionApex.Systems
{
    /// <summary>
    /// ScriptableObject defining static properties for tactical wall defense traps.
    /// </summary>
    [CreateAssetMenu(fileName = "NewTrapData", menuName = "RTS/Trap Data")]
    public class TrapData : ScriptableObject
    {
        [Header("Trap Information")]
        [Tooltip("The human-readable name of the defensive trap.")]
        public string trapName;

        [Tooltip("The amount of structural/combat damage the trap inflicts on hostile attackers.")]
        public int structuralDamage;

        [Header("Production Config")]
        [Tooltip("The resource pool (Gold/Timber) cost required to manufacture a single trap unit.")]
        public int resourceCost;

        [Tooltip("The time in seconds required to produce a single trap unit.")]
        public float productionTime;
    }
}
