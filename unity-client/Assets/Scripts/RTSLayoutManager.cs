using UnityEngine;
using UnityEngine.UIElements;

namespace DominionApex.UI
{
    [RequireComponent(typeof(UIDocument))]
    public class RTSLayoutManager : MonoBehaviour
    {
        [Header("Data Reference")]
        [SerializeField] private RTSHUDData hudData;

        private VisualElement root;
        private Label timberLabel;
        private Label goldLabel;
        private Label foodLabel;
        private Label statusLabel;
        private Label coordsLabel;

        private void OnEnable()
        {
            root = GetComponent<UIDocument>().rootVisualElement;
            
            // Find Elements
            timberLabel = root.Q<Label>("timber-label");
            goldLabel = root.Q<Label>("gold-label");
            foodLabel = root.Q<Label>("food-label");
            statusLabel = root.Q<Label>("status-label");
            coordsLabel = root.Q<Label>("coords-display");

            // Initial Refresh
            if (hudData != null) RefreshUI(hudData);

            // Bind Events
            HUDEventBus.OnResourcesChanged += RefreshUI;
            HUDEventBus.OnCoordinatesChanged += UpdateCoords;

            // Apply Safe Area
            ApplySafeArea();
        }

        private void OnDisable()
        {
            HUDEventBus.OnResourcesChanged -= RefreshUI;
            HUDEventBus.OnCoordinatesChanged -= UpdateCoords;
        }

        private void ApplySafeArea()
        {
            var hudRoot = root.Q<VisualElement>("hud-root");
            if (hudRoot == null) return;

            // Convert Screen Safe Area to UI Toolkit Coordinates
            Rect safeArea = Screen.safeArea;
            
            // Apply padding to avoid notches
            hudRoot.style.paddingLeft = safeArea.x / Screen.width * 100 + "%";
            hudRoot.style.paddingTop = (Screen.height - safeArea.yMax) / Screen.height * 100 + "%";
            hudRoot.style.paddingRight = (Screen.width - safeArea.xMax) / Screen.width * 100 + "%";
            hudRoot.style.paddingBottom = safeArea.y / Screen.height * 100 + "%";
            
            Debug.Log($"[HUD] Safe Area Applied: {safeArea}");
        }

        private void RefreshUI(RTSHUDData data)
        {
            if (timberLabel != null) timberLabel.text = $"Timber: {data.timber}";
            if (goldLabel != null) goldLabel.text = $"Gold: {data.gold}";
            if (foodLabel != null) foodLabel.text = $"Food: {data.food}";
            if (statusLabel != null) statusLabel.text = $"STATE: {data.stateStatus.ToUpper()}";
        }

        private void UpdateCoords(Vector2Int coords)
        {
            if (coordsLabel != null) 
                coordsLabel.text = $"COORD: {coords.x:D4}, {coords.y:D4}";
        }

        private void Update()
        {
            // Lock Orientation Check (Simple implementation)
            if (Screen.orientation != ScreenOrientation.LandscapeLeft && 
                Screen.orientation != ScreenOrientation.LandscapeRight && 
                Application.isMobilePlatform)
            {
                // In a real project, we might show a 'Please Rotate' overlay
                // Screen.orientation = ScreenOrientation.LandscapeLeft;
            }
        }
    }
}
