using System;
using System.Collections.Generic;
using UnityEngine;
using DominionApex.UI;

namespace DominionApex.Systems
{
    /// <summary>
    /// Data structure representing a barter transaction opportunity offered by overworld merchants.
    /// </summary>
    [Serializable]
    public struct BarterTrade
    {
        [Tooltip("The resource type required from the player (e.g. Timber, Gold, Food).")]
        public string inputResourceType;

        [Tooltip("The quantity of the input resource required to make the trade.")]
        public int inputAmount;

        [Tooltip("The name of the reward item or resource received (e.g. Gold, 1-Hour Speedup).")]
        public string rewardItemName;

        [Tooltip("The quantity of the reward item received.")]
        public int rewardAmount;

        [Tooltip("Has this specific caravan trade already been executed and completed?")]
        public bool isSoldOut;
    }

    /// <summary>
    /// Generates randomized commercial trade deals, manages barter transactions, 
    /// verifies resource pools, and modifies player inventories.
    /// </summary>
    public class MerchantCaravanController : MonoBehaviour
    {
        public static MerchantCaravanController Instance { get; private set; }

        [Header("Active Caravan Deals")]
        [Tooltip("The list of active trades currently available at the caravan (always exactly 4 deals).")]
        public List<BarterTrade> activeDeals = new List<BarterTrade>();

        [Header("Resource Integration")]
        [Tooltip("Optional reference to the HUD Data ScriptableObject for real-time resource sync.")]
        [SerializeField] private RTSHUDData hudData;

        [Header("Standalone Inventory (Sandbox Fallback)")]
        [SerializeField] private int standaloneTimber = 150000;
        [SerializeField] private int standaloneGold = 100000;
        [SerializeField] private int standaloneFood = 120000;

        [Tooltip("Local inventory repository for speedups and miscellaneous reward items.")]
        public Dictionary<string, int> itemInventory = new Dictionary<string, int>();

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

        private void Start()
        {
            // Auto-generate deals upon startup
            GenerateCaravanDeals();
        }

        /// <summary>
        /// Populates the caravan shop with 4 randomized, distinct barter trade transactions.
        /// </summary>
        [ContextMenu("Generate New Deals")]
        public void GenerateCaravanDeals()
        {
            activeDeals.Clear();

            string[] inputTypes = { "Timber", "Food", "Gold" };
            int[] inputAmounts = { 20000, 40000, 60000, 80000, 100000 };

            string[] rewardNames = { "Gold", "1-Hour Speedup", "5-Min Speedup", "Gilded Lion Horn", "Timber Pack" };
            int[] rewardAmounts = { 15000, 1, 10, 1, 2 };

            for (int i = 0; i < 4; i++)
            {
                int inputTypeIdx = UnityEngine.Random.Range(0, inputTypes.Length);
                int inputAmt = inputAmounts[UnityEngine.Random.Range(0, inputAmounts.Length)];
                int rewardNameIdx = UnityEngine.Random.Range(0, rewardNames.Length);
                int rewardAmt = rewardAmounts[UnityEngine.Random.Range(0, rewardAmounts.Length)];

                // Ensure the deal isn't redundant (e.g. trading Gold for Gold)
                if (inputTypes[inputTypeIdx] == rewardNames[rewardNameIdx])
                {
                    rewardNameIdx = (rewardNameIdx + 1) % rewardNames.Length;
                }

                BarterTrade newTrade = new BarterTrade
                {
                    inputResourceType = inputTypes[inputTypeIdx],
                    inputAmount = inputAmt,
                    rewardItemName = rewardNames[rewardNameIdx],
                    rewardAmount = rewardAmt,
                    isSoldOut = false
                };

                activeDeals.Add(newTrade);
            }

            Debug.Log("[CARAVAN] Successfully generated 4 randomized BarterTrade deals!");
        }

        /// <summary>
        /// Attempts to execute a barter transaction at the specified caravan slot index.
        /// Deducts input resources, issues rewards, and sets the sold out flag.
        /// </summary>
        /// <param name="slotIndex">The 0-indexed position of the deal (0 to 3).</param>
        public void ExecuteTrade(int slotIndex)
        {
            if (slotIndex < 0 || slotIndex >= activeDeals.Count)
            {
                Debug.LogError($"[CARAVAN] Trade failed: Invalid slot index {slotIndex}!");
                return;
            }

            BarterTrade deal = activeDeals[slotIndex];

            if (deal.isSoldOut)
            {
                Debug.LogWarning($"[CARAVAN] Trade failed: Slot index {slotIndex} is already sold out!");
                return;
            }

            // 1. Verify player has sufficient input resources
            int availableAmount = GetPlayerResource(deal.inputResourceType);
            if (availableAmount < deal.inputAmount)
            {
                Debug.LogWarning($"[CARAVAN] Trade failed: Insufficient {deal.inputResourceType}! " +
                                 $"Required: {deal.inputAmount}, Available: {availableAmount}");
                return;
            }

            // 2. Deduct input resources
            ModifyPlayerResource(deal.inputResourceType, -deal.inputAmount);

            // 3. Award reward item/resources
            AwardPlayerReward(deal.rewardItemName, deal.rewardAmount);

            // 4. Update the barter trade struct in the list (re-assign since structs are copy-by-value)
            deal.isSoldOut = true;
            activeDeals[slotIndex] = deal;

            Debug.Log($"[CARAVAN] Trade succeeded! Swapped {deal.inputAmount}x {deal.inputResourceType} " +
                      $"for {deal.rewardAmount}x {deal.rewardItemName}. Slot {slotIndex} marked SOLD OUT.");
        }

        // Helper resource getters and setters
        private int GetPlayerResource(string resourceType)
        {
            if (hudData != null)
            {
                if (resourceType.Equals("Timber", StringComparison.OrdinalIgnoreCase)) return hudData.timber;
                if (resourceType.Equals("Gold", StringComparison.OrdinalIgnoreCase)) return hudData.gold;
                if (resourceType.Equals("Food", StringComparison.OrdinalIgnoreCase)) return hudData.food;
            }
            else
            {
                if (resourceType.Equals("Timber", StringComparison.OrdinalIgnoreCase)) return standaloneTimber;
                if (resourceType.Equals("Gold", StringComparison.OrdinalIgnoreCase)) return standaloneGold;
                if (resourceType.Equals("Food", StringComparison.OrdinalIgnoreCase)) return standaloneFood;
            }
            return 0;
        }

        private void ModifyPlayerResource(string resourceType, int amount)
        {
            if (hudData != null)
            {
                int t = hudData.timber;
                int g = hudData.gold;
                int f = hudData.food;

                if (resourceType.Equals("Timber", StringComparison.OrdinalIgnoreCase)) t += amount;
                else if (resourceType.Equals("Gold", StringComparison.OrdinalIgnoreCase)) g += amount;
                else if (resourceType.Equals("Food", StringComparison.OrdinalIgnoreCase)) f += amount;

                hudData.UpdateResources(t, g, f);
            }
            else
            {
                if (resourceType.Equals("Timber", StringComparison.OrdinalIgnoreCase)) standaloneTimber += amount;
                else if (resourceType.Equals("Gold", StringComparison.OrdinalIgnoreCase)) standaloneGold += amount;
                else if (resourceType.Equals("Food", StringComparison.OrdinalIgnoreCase)) standaloneFood += amount;
            }
        }

        private void AwardPlayerReward(string rewardName, int amount)
        {
            // If the reward matches a direct resource pool type, add to resources
            if (rewardName.Equals("Timber", StringComparison.OrdinalIgnoreCase) ||
                rewardName.Equals("Gold", StringComparison.OrdinalIgnoreCase) ||
                rewardName.Equals("Food", StringComparison.OrdinalIgnoreCase))
            {
                ModifyPlayerResource(rewardName, amount);
            }
            else
            {
                // Otherwise, treat as an inventory item (e.g. Speedups)
                if (itemInventory.ContainsKey(rewardName))
                {
                    itemInventory[rewardName] += amount;
                }
                else
                {
                    itemInventory.Add(rewardName, amount);
                }
            }
        }

        // ==========================================
        // Sandbox Testing Context Menus
        // ==========================================

        [ContextMenu("Test Sandbox Barter Trade Slot 0")]
        public void TestCaravanTrade()
        {
            Debug.Log("[CARAVAN TEST] --- Sandbox Barter Transaction Initiated ---");
            
            // Print status before trade
            BarterTrade targetTrade = activeDeals[0];
            Debug.Log($"[CARAVAN TEST] Target Deal 0: Trade {targetTrade.inputAmount} {targetTrade.inputResourceType} " +
                      $"for {targetTrade.rewardAmount} {targetTrade.rewardItemName} (Sold Out: {targetTrade.isSoldOut})");

            // Give player resources if tested in standalone to guarantee success
            if (hudData == null)
            {
                standaloneTimber = 500000;
                standaloneGold = 500000;
                standaloneFood = 500000;
                Debug.Log($"[CARAVAN TEST] Standalone resources pre-loaded to 500k each for sandbox verification.");
            }

            int preInputVal = GetPlayerResource(targetTrade.inputResourceType);

            // Execute trade
            ExecuteTrade(0);

            int postInputVal = GetPlayerResource(targetTrade.inputResourceType);
            BarterTrade targetTradePost = activeDeals[0];

            Debug.Log($"[CARAVAN TEST] Verifying post-trade metrics: " +
                      $"Input Resource Pre: {preInputVal} -> Post: {postInputVal} (Deducted: {preInputVal - postInputVal}), " +
                      $"Slot 0 Sold Out Flag: {targetTradePost.isSoldOut}");

            Debug.Log("[CARAVAN TEST] --- Sandbox Barter Transaction Completed ---");
        }
    }
}
