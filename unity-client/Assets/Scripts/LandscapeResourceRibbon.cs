using System;
using UnityEngine;
using UnityEngine.UI;
using TMPro;

namespace DominionApex.UI
{
    [Serializable]
    public class ResourceEntry
    {
        public Image Icon;
        public TextMeshProUGUI ValueText;
    }

    /// <summary>
    /// Manages the top-level resource ribbon for the tactical HUD, providing compact numeric formatting.
    /// </summary>
    [RequireComponent(typeof(HorizontalLayoutGroup))]
    public class LandscapeResourceRibbon : MonoBehaviour
    {
        [Header("Resource Entries")]
        public ResourceEntry Timber;
        public ResourceEntry Gold;
        public ResourceEntry Food;
        public ResourceEntry StateStatus;

        private void Awake()
        {
            ConfigureLayout();
        }

        /// <summary>
        /// Forces the Horizontal Layout Group to maintain tight, uniform spacing as per the design layout.
        /// </summary>
        private void ConfigureLayout()
        {
            HorizontalLayoutGroup layout = GetComponent<HorizontalLayoutGroup>();
            if (layout != null)
            {
                layout.childForceExpandWidth = false;
                layout.childForceExpandHeight = false;
                layout.childControlWidth = true;
                layout.childControlHeight = true;
                layout.spacing = 15f; // Standard tactical spacing
            }
        }

        /// <summary>
        /// Updates the visual value of a specific resource using compact formatting.
        /// </summary>
        /// <param name="resourceType">The key identifying the resource (e.g., TIMBER, GOLD).</param>
        /// <param name="amount">The raw numeric amount.</param>
        public void UpdateResourceDisplay(string resourceType, long amount)
        {
            string formattedValue = FormatAmount(amount);
            
            switch (resourceType.ToUpper())
            {
                case "TIMBER":
                case "WOOD":
                    if (Timber.ValueText != null) Timber.ValueText.text = formattedValue;
                    break;
                case "GOLD":
                case "CURRENCY":
                    if (Gold.ValueText != null) Gold.ValueText.text = formattedValue;
                    break;
                case "FOOD":
                    if (Food.ValueText != null) Food.ValueText.text = formattedValue;
                    break;
                case "STATE":
                case "STATUS":
                    if (StateStatus.ValueText != null) StateStatus.ValueText.text = formattedValue;
                    break;
                default:
                    Debug.LogWarning($"[HUD] Unknown resource type: {resourceType}");
                    break;
            }
        }

        /// <summary>
        /// Converts large numbers into compact tactical strings (e.g., 14.3k, 46.8m).
        /// </summary>
        private string FormatAmount(long amount)
        {
            if (amount >= 1000000)
            {
                return (amount / 1000000.0f).ToString("F1").ToLower() + "m";
            }
            
            if (amount >= 1000)
            {
                return (amount / 1000.0f).ToString("F1").ToLower() + "k";
            }

            return amount.ToString();
        }

        // Context menu for easy debugging in the Editor
        [ContextMenu("Test Formatting")]
        private void TestFormatting()
        {
            UpdateResourceDisplay("TIMBER", 46800000);
            UpdateResourceDisplay("GOLD", 14300);
            UpdateResourceDisplay("FOOD", 950);
            UpdateResourceDisplay("STATE", 1200);
        }
    }
}
