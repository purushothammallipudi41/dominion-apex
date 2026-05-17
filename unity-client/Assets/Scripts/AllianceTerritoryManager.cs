using System;
using System.Collections.Generic;
using UnityEngine;

namespace DominionApex.Systems
{
    /// <summary>
    /// Manages team territorial boundaries on the overworld grid map, verifies coordinate coverage, 
    /// and grants passive gathering buffs to alliance members inside active zones.
    /// </summary>
    public class AllianceTerritoryManager : MonoBehaviour
    {
        public static AllianceTerritoryManager Instance { get; private set; }

        [Header("Alliance Configuration")]
        [Tooltip("The unique identifier string representing the alliance.")]
        public string allianceID = "ALLIANCE_KRAKEN_REACH";

        [Header("Territory Boundaries")]
        [Tooltip("List of overworld coordinates representing constructed alliance watchtowers.")]
        public List<Vector2Int> activeWatchtowerCoordinates = new List<Vector2Int>();

        [Header("Territory Buffs")]
        [Tooltip("Passive global gathering multiplier (normal = 1.0f, inside territory = 1.15f).")]
        public float gatheringSpeedModifier = 1.0f;

        private void Awake()
        {
            // Singleton Initialization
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
        /// Evaluates whether a given overworld coordinate point sits inside the alliance's territorial coverage.
        /// If inside, applies a passive +15% gathering multiplier (1.15f) for the alliance's commanders.
        /// </summary>
        /// <param name="checkCoord">The grid coordinate map point to evaluate.</param>
        /// <param name="watchtowerRadius">The circular coverage radius (in grid tiles) centered on each watchtower.</param>
        /// <returns>True if within territory bounds; otherwise false.</returns>
        public bool IsCoordinateInTerritory(Vector2Int checkCoord, float watchtowerRadius)
        {
            if (activeWatchtowerCoordinates == null || activeWatchtowerCoordinates.Count == 0)
            {
                gatheringSpeedModifier = 1.0f;
                return false;
            }

            foreach (Vector2Int watchtower in activeWatchtowerCoordinates)
            {
                // Calculate Euclidean distance on the 2D coordinate grid map plane
                float distance = Vector2.Distance(
                    new Vector2(watchtower.x, watchtower.y), 
                    new Vector2(checkCoord.x, checkCoord.y)
                );

                if (distance <= watchtowerRadius)
                {
                    // Coordinate sits within active alliance territory! Apply passive global multiplier
                    gatheringSpeedModifier = 1.15f;
                    return true;
                }
            }

            // Outside territorial boundaries: revert buff multiplier to baseline
            gatheringSpeedModifier = 1.0f;
            return false;
        }

        // ==========================================
        // Sandbox Testing Context Menus
        // ==========================================

        [ContextMenu("Test Sandbox Territory Check")]
        public void TestTerritoryCheck()
        {
            Debug.Log("[TERRITORY TEST] --- Sandbox Territory Boundaries Check Initiated ---");
            
            // Set up a mock watchtower layout
            activeWatchtowerCoordinates.Clear();
            activeWatchtowerCoordinates.Add(new Vector2Int(50, 50));
            activeWatchtowerCoordinates.Add(new Vector2Int(120, 200));
            
            float radius = 15.0f;
            Debug.Log($"[TERRITORY TEST] 2 Watchtowers established at (50, 50) and (120, 200) with a circular coverage radius of {radius} tiles.");

            // 1. Coordinate inside first watchtower's radius: (55, 55) => dist approx 7.07
            Vector2Int checkIn = new Vector2Int(55, 55);
            bool resultIn = IsCoordinateInTerritory(checkIn, radius);
            Debug.Log($"[TERRITORY TEST] Checking Coordinate {checkIn}: " +
                      $"Within territory? {resultIn} (Expected: True), " +
                      $"Current gatheringSpeedModifier: {gatheringSpeedModifier}x (Expected: 1.15x)");

            // 2. Coordinate outside watchtower coverage: (100, 100) => dist to both towers > 50.0
            Vector2Int checkOut = new Vector2Int(100, 100);
            bool resultOut = IsCoordinateInTerritory(checkOut, radius);
            Debug.Log($"[TERRITORY TEST] Checking Coordinate {checkOut}: " +
                      $"Within territory? {resultOut} (Expected: False), " +
                      $"Current gatheringSpeedModifier: {gatheringSpeedModifier}x (Expected: 1.0x)");

            Debug.Log("[TERRITORY TEST] --- Sandbox Territory Boundaries Check Completed ---");
        }
    }
}
