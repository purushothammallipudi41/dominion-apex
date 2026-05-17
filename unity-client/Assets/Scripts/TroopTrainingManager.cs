using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace DominionApex.Systems
{
    [Serializable]
    public class TrainingTask
    {
        public TroopData UnitTypeData;
        public int Quantity;
        public float TimeElapsedForCurrent;
        public float CurrentUnitProgress => UnitTypeData != null ? Mathf.Clamp01(TimeElapsedForCurrent / UnitTypeData.TrainingDuration) : 0f;

        public TrainingTask(TroopData data, int qty)
        {
            UnitTypeData = data;
            Quantity = qty;
            TimeElapsedForCurrent = 0f;
        }
    }

    /// <summary>
    /// Governs concurrent training queues, resource consumption validation, and HUD timer sync.
    /// </summary>
    public class TroopTrainingManager : MonoBehaviour
    {
        public static TroopTrainingManager Instance { get; private set; }

        [Header("Chamber Settings")]
        [Tooltip("The level of the barracks structure, scaling maximum concurrent slots and training speed.")]
        public int BarracksLevel = 1;

        [Tooltip("Active queue of training batches.")]
        public List<TrainingTask> TrainingQueue = new List<TrainingTask>();

        [Header("State Fallback Resources")]
        [SerializeField] private int playerWood = 50000;
        [SerializeField] private int playerFood = 40000;
        [SerializeField] private int playerGold = 10000;

        [Header("Events")]
        public Action<TrainingTask> OnTrainingBegan;
        public Action<TroopData, int> OnTrainingCompleted;
        public Action OnQueueUpdated;

        private Coroutine activeTrainingRoutine;

        private void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        /// <summary>
        /// Attempts to append a batch of troops to the training queue, verifying resource costs first.
        /// </summary>
        public bool EnqueueTroopTraining(TroopData troop, int quantity)
        {
            if (troop == null || quantity <= 0) return false;

            // Calculate total costs
            int totalWood = troop.WoodCost * quantity;
            int totalFood = troop.FoodCost * quantity;
            int totalGold = troop.GoldCost * quantity;

            if (playerWood < totalWood || playerFood < totalFood || playerGold < totalGold)
            {
                Debug.LogWarning($"[MILITARY] Training failed: Insufficient resources! " +
                                 $"Need W:{totalWood} F:{totalFood} G:{totalGold}. " +
                                 $"Have W:{playerWood} F:{playerFood} G:{playerGold}");
                return false;
            }

            // Deduct resources
            playerWood -= totalWood;
            playerFood -= totalFood;
            playerGold -= totalGold;

            // Add batch to queue
            TrainingTask newTask = new TrainingTask(troop, quantity);
            TrainingQueue.Add(newTask);
            OnQueueUpdated?.Invoke();

            Debug.Log($"[MILITARY] Enqueued {quantity}x {troop.UnitName} into Barracks training.");

            // Start processing if idle
            if (activeTrainingRoutine == null)
            {
                activeTrainingRoutine = StartCoroutine(TrainingProcessor());
            }

            return true;
        }

        /// <summary>
        /// Background processing coroutine updating countdown progress on training batches.
        /// </summary>
        private IEnumerator TrainingProcessor()
        {
            while (TrainingQueue.Count > 0)
            {
                TrainingTask activeTask = TrainingQueue[0];
                OnTrainingBegan?.Invoke(activeTask);

                while (activeTask.Quantity > 0)
                {
                    // Barracks level scales training efficiency (e.g. +10% speed per level)
                    float speedMultiplier = 1.0f + (BarracksLevel - 1) * 0.10f;
                    activeTask.TimeElapsedForCurrent += Time.deltaTime * speedMultiplier;

                    if (activeTask.TimeElapsedForCurrent >= activeTask.UnitTypeData.TrainingDuration)
                    {
                        activeTask.Quantity--;
                        activeTask.TimeElapsedForCurrent = 0f;

                        // Single unit finished
                        OnTrainingCompleted?.Invoke(activeTask.UnitTypeData, 1);
                        Debug.Log($"[MILITARY] 1x {activeTask.UnitTypeData.UnitName} finished training! Left in batch: {activeTask.Quantity}");
                        
                        OnQueueUpdated?.Invoke();
                    }
                    yield return null;
                }

                // Batch finished
                TrainingQueue.RemoveAt(0);
                OnQueueUpdated?.Invoke();
            }

            activeTrainingRoutine = null;
            Debug.Log("[MILITARY] All training batches processed. Barracks idle.");
        }

        // ==========================================
        // Sandbox Testing Context Menus
        // ==========================================

        [ContextMenu("Test Enqueue 5x Archers")]
        public void TestEnqueueArchers()
        {
            // Build a mock TroopData
            TroopData mockArcher = ScriptableObject.CreateInstance<TroopData>();
            mockArcher.UnitName = "Vanguard Archer";
            mockArcher.ClassCategory = TroopType.Archer;
            mockArcher.TrainingDuration = 1.5f; // Fast test
            mockArcher.WoodCost = 100;
            mockArcher.FoodCost = 50;
            mockArcher.GoldCost = 5;

            // Seed fallback reserves
            playerWood = 5000;
            playerFood = 5000;
            playerGold = 1000;

            EnqueueTroopTraining(mockArcher, 5);
        }
    }
}
