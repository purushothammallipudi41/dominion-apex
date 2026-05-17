using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using DominionApex.UI;

namespace DominionApex.Systems
{
    /// <summary>
    /// Manages settlement wall levels, hospital healing capacity scales, 
    /// and tactical trap manufacturing pipelines.
    /// </summary>
    public class WallDefenseManager : MonoBehaviour
    {
        public static WallDefenseManager Instance { get; private set; }

        [Header("Wall Configuration")]
        [Tooltip("The current level of the settlement's defensive walls.")]
        [SerializeField] private int wallLevel = 1;

        [Tooltip("Total hospital capacity, scaled automatically at 5,000 slots per wall level.")]
        [SerializeField] private int woundedHospitalCapacity;

        [Header("Resource Integration")]
        [Tooltip("Optional reference to the primary HUD Data scriptable object for resource sync.")]
        [SerializeField] private RTSHUDData hudData;

        [Tooltip("Standalone resource pool utilized if no HUD Data ScriptableObject is referenced.")]
        [SerializeField] private int standaloneResourcePool = 10000;

        [Header("Defense Inventory")]
        [Tooltip("Inventory tracking currently deployed and active wall traps.")]
        public Dictionary<string, int> activeTrapInventory = new Dictionary<string, int>();

        // Public properties
        public int WallLevel
        {
            get => wallLevel;
            set
            {
                wallLevel = value;
                UpdateHospitalCapacity();
            }
        }

        public int WoundedHospitalCapacity => woundedHospitalCapacity;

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

            UpdateHospitalCapacity();
        }

        private void OnValidate()
        {
            // Ensure editor inspector values stay perfectly in-sync in real time
            UpdateHospitalCapacity();
        }

        /// <summary>
        /// Recalculates hospital capacity bounds based on current wall level.
        /// </summary>
        private void UpdateHospitalCapacity()
        {
            woundedHospitalCapacity = wallLevel * 5000;
        }

        /// <summary>
        /// Attempts to manufacture a batch of tactical traps. Deducts costs from the pool
        /// and initiates a production pipeline that adds units to inventory upon completion.
        /// </summary>
        /// <param name="trap">The TrapData ScriptableObject defining cost and build time.</param>
        /// <param name="quantity">The number of trap units to construct.</param>
        public void BuildTraps(TrapData trap, int quantity)
        {
            if (trap == null)
            {
                Debug.LogError("[DEFENSE] BuildTraps failed: TrapData is null!");
                return;
            }

            if (quantity <= 0)
            {
                Debug.LogWarning("[DEFENSE] BuildTraps failed: Quantity must be greater than zero.");
                return;
            }

            int totalCost = trap.resourceCost * quantity;
            int availablePool = GetAvailableResources();

            if (availablePool < totalCost)
            {
                Debug.LogWarning($"[DEFENSE] Insufficient resources to build {quantity}x {trap.trapName}! " +
                                 $"Required: {totalCost}, Available: {availablePool}");
                return;
            }

            // Deduct the cost
            DeductResources(totalCost);
            Debug.Log($"[DEFENSE] Initiating build of {quantity}x {trap.trapName}. Cost deducted: {totalCost}");

            // Spawn production routine
            StartCoroutine(ProduceTrapsRoutine(trap, quantity));
        }

        /// <summary>
        /// Asynchronously tracks manufacturing timers, then updates active inventory.
        /// </summary>
        private IEnumerator ProduceTrapsRoutine(TrapData trap, int quantity)
        {
            // The production time scales by quantity (serial queue manufacturing)
            float totalTime = trap.productionTime * quantity;
            yield return new WaitForSeconds(totalTime);

            // Add the manufactured traps to the inventory layout
            if (activeTrapInventory.ContainsKey(trap.trapName))
            {
                activeTrapInventory[trap.trapName] += quantity;
            }
            else
            {
                activeTrapInventory.Add(trap.trapName, quantity);
            }

            // Output mandatory completion log
            Debug.Log($"[DEFENSE] Production Complete! Produced {quantity}x {trap.trapName}(s). " +
                      $"Added to activeTrapInventory. Total Active: {activeTrapInventory[trap.trapName]}");
        }

        // Helper resource getters and setters
        private int GetAvailableResources()
        {
            if (hudData != null)
            {
                return hudData.gold;
            }
            return standaloneResourcePool;
        }

        private void DeductResources(int amount)
        {
            if (hudData != null)
            {
                int remainingGold = hudData.gold - amount;
                hudData.UpdateResources(hudData.timber, remainingGold, hudData.food);
            }
            else
            {
                standaloneResourcePool -= amount;
            }
        }

        // Context Menus for easy sandbox testing directly from Unity Editor
        [ContextMenu("Test Build 5 Spike Traps (1s each)")]
        public void TestBuildSpikes()
        {
            TrapData testSpikes = ScriptableObject.CreateInstance<TrapData>();
            testSpikes.trapName = "Iron Spike Pit";
            testSpikes.structuralDamage = 250;
            testSpikes.resourceCost = 150;
            testSpikes.productionTime = 1.0f;

            BuildTraps(testSpikes, 5);
        }

        [ContextMenu("Test Build 1 Boiling Oil (5s each)")]
        public void TestBuildOil()
        {
            TrapData testOil = ScriptableObject.CreateInstance<TrapData>();
            testOil.trapName = "Boiling Aether Oil";
            testOil.structuralDamage = 600;
            testOil.resourceCost = 450;
            testOil.productionTime = 5.0f;

            BuildTraps(testOil, 1);
        }
    }
}
