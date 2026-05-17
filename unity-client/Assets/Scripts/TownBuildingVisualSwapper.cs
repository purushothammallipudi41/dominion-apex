using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace DominionApex.Logic
{
    public class TownBuildingVisualSwapper : MonoBehaviour
    {
        [Header("Tiers Configuration")]
        [SerializeField] private List<BuildingTierVisuals> visualTiers = new List<BuildingTierVisuals>();
        
        [Header("Anchors")]
        [SerializeField] private Transform visualAnchor;

        private GameObject currentVisualInstance;
        private int currentLevel = 0;
        private bool isSwapping = false;

        private void Start()
        {
            if (visualAnchor == null) visualAnchor = transform;
            
            // Auto-initialize if tiers are set
            if (visualTiers.Count > 0) UpgradeVisualsToLevel(1);
        }

        /// <summary>
        /// Initiates an asynchronous visual swap for the building.
        /// </summary>
        public void UpgradeVisualsToLevel(int newLevel)
        {
            if (isSwapping || newLevel == currentLevel) return;
            
            BuildingTierVisuals targetTier = GetTierForLevel(newLevel);
            if (targetTier != null)
            {
                StartCoroutine(SwapVisualsCoroutine(targetTier));
                currentLevel = newLevel;
            }
        }

        private BuildingTierVisuals GetTierForLevel(int level)
        {
            BuildingTierVisuals bestMatch = null;
            
            // Find the highest tier that is <= the requested level
            foreach (var tier in visualTiers)
            {
                if (level >= tier.requiredLevel)
                {
                    if (bestMatch == null || tier.requiredLevel > bestMatch.requiredLevel)
                    {
                        bestMatch = tier;
                    }
                }
            }
            return bestMatch;
        }

        private IEnumerator SwapVisualsCoroutine(BuildingTierVisuals tier)
        {
            isSwapping = true;

            // 1. Start Async Loading
            ResourceRequest loadRequest = Resources.LoadAsync<GameObject>(tier.resourcePath);
            
            // Trigger construction effect if present
            if (tier.constructionEffect != null)
            {
                tier.constructionEffect.Play();
            }

            yield return loadRequest;

            if (loadRequest.asset == null)
            {
                Debug.LogError($"[Swapper] Failed to load visual at: {tier.resourcePath}");
                isSwapping = false;
                yield break;
            }

            // 2. Instantiate New Visual
            GameObject newVisual = Instantiate(loadRequest.asset as GameObject, visualAnchor);
            newVisual.transform.localPosition = Vector3.zero;
            newVisual.transform.localRotation = Quaternion.identity;
            newVisual.transform.localScale = Vector3.one;

            // 3. Destroy Old Visual
            if (currentVisualInstance != null)
            {
                Destroy(currentVisualInstance);
            }

            currentVisualInstance = newVisual;
            isSwapping = false;
            
            Debug.Log($"[Swapper] Visuals updated to Level {currentLevel}");
        }
    }
}
