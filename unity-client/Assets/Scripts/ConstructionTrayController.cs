using UnityEngine;
using UnityEngine.UIElements;

namespace DominionApex.UI
{
    [RequireComponent(typeof(UIDocument))]
    public class ConstructionTrayController : MonoBehaviour
    {
        private VisualElement tray;
        private Button toggleBtn;
        private bool isExpanded = false;

        private void OnEnable()
        {
            var root = GetComponent<UIDocument>().rootVisualElement;
            tray = root.Q<VisualElement>("build-tray");
            toggleBtn = root.Q<Button>("build-tray-toggle");

            if (toggleBtn != null)
            {
                toggleBtn.clicked += ToggleTray;
            }
        }

        private void ToggleTray()
        {
            isExpanded = !isExpanded;

            if (isExpanded)
            {
                tray.RemoveFromClassList("tray-collapsed");
                tray.AddToClassList("tray-expanded");
                toggleBtn.style.rotate = new Rotate(45); // Visual feedback
            }
            else
            {
                tray.RemoveFromClassList("tray-expanded");
                tray.AddToClassList("tray-collapsed");
                toggleBtn.style.rotate = new Rotate(0);
            }
        }
    }
}
