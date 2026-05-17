using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace DominionApex.UI
{
    [RequireComponent(typeof(UIDocument))]
    public class HUDBadgeManager : MonoBehaviour
    {
        private VisualElement root;
        
        // Dictionary for O(1) lookup of badge containers
        private Dictionary<string, VisualElement> badgeRegistry = new Dictionary<string, VisualElement>();

        private void OnEnable()
        {
            root = GetComponent<UIDocument>().rootVisualElement;
            InitializeRegistry();
        }

        private void InitializeRegistry()
        {
            badgeRegistry.Clear();
            
            // Manually register known badges from UXML
            RegisterBadge("Quest", root.Q<VisualElement>("badge-quest"));
            RegisterBadge("Mail", root.Q<VisualElement>("badge-mail"));
        }

        private void RegisterBadge(string key, VisualElement element)
        {
            if (element != null)
            {
                badgeRegistry[key] = element;
            }
        }

        /// <summary>
        /// Updates the badge count for a specific menu item.
        /// Use "Mail", "Quest", etc.
        /// </summary>
        public void UpdateBadgeCount(string menuKey, int count)
        {
            if (badgeRegistry.TryGetValue(menuKey, out VisualElement badge))
            {
                if (count > 0)
                {
                    badge.RemoveFromClassList("hidden");
                    var label = badge.Q<Label>();
                    if (label != null) label.text = count > 99 ? "99+" : count.ToString();
                }
                else
                {
                    badge.AddToClassList("hidden");
                }
            }
            else
            {
                Debug.LogWarning($"[Badge] No badge registered for key: {menuKey}");
            }
        }
    }
}
