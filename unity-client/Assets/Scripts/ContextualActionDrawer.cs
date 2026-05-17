using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace DominionApex.UI
{
    [RequireComponent(typeof(UIDocument))]
    public class ContextualActionDrawer : MonoBehaviour
    {
        private VisualElement drawer;
        private VisualElement contentContainer;
        private Label titleLabel;
        private Button deselectBtn;

        // Static event to simulate selection from elsewhere in the game
        public static Action<ISelectable> OnObjectSelected;

        private void OnEnable()
        {
            var root = GetComponent<UIDocument>().rootVisualElement;
            drawer = root.Q<VisualElement>("context-drawer");
            contentContainer = root.Q<VisualElement>("drawer-content");
            titleLabel = root.Q<Label>("drawer-title");
            deselectBtn = root.Q<Button>("deselect-btn");

            deselectBtn.clicked += CloseDrawer;
            OnObjectSelected += HandleSelection;
        }

        private void OnDisable()
        {
            OnObjectSelected -= HandleSelection;
        }

        private void HandleSelection(ISelectable selection)
        {
            if (selection == null || selection.Type == SelectionType.Ground)
            {
                CloseDrawer();
                return;
            }

            titleLabel.text = selection.DisplayName.ToUpper();
            PopulateContent(selection.Type);
            OpenDrawer();
        }

        private void OpenDrawer()
        {
            drawer.RemoveFromClassList("drawer-closed");
            drawer.AddToClassList("drawer-open");
        }

        private void CloseDrawer()
        {
            drawer.RemoveFromClassList("drawer-open");
            drawer.AddToClassList("drawer-closed");
        }

        private void PopulateContent(SelectionType type)
        {
            contentContainer.Clear();

            if (type == SelectionType.Military)
            {
                contentContainer.Add(CreateQueueButton("Train Infantry", 0.65f));
                contentContainer.Add(CreateQueueButton("Train Cavalry", 0.30f));
            }
            else if (type == SelectionType.Economic)
            {
                var guideBtn = new Button { text = "PLACE LUMBER MILL" };
                guideBtn.AddToClassList("queue-button");
                guideBtn.AddToClassList("button-label");
                contentContainer.Add(guideBtn);
            }
        }

        private VisualElement CreateQueueButton(string labelText, float progress)
        {
            var btn = new VisualElement();
            btn.AddToClassList("queue-button");

            var label = new Label(labelText);
            label.AddToClassList("button-label");
            btn.Add(label);

            var barBg = new VisualElement();
            barBg.AddToClassList("progress-bar-bg");
            
            var barFill = new VisualElement();
            barFill.AddToClassList("progress-fill");
            barFill.style.width = Length.Percent(progress * 100);
            
            barBg.Add(barFill);
            btn.Add(barBg);

            // Add click interaction
            btn.RegisterCallback<ClickEvent>(evt => Debug.Log($"[Drawer] Started {labelText}"));

            return btn;
        }
    }
}
