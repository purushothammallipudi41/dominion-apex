using UnityEngine;
using UnityEngine.UI;

namespace DominionApex.UI
{
    /// <summary>
    /// Manages the tactical HUD layout for landscape orientation and handles safe area (notch) offsets.
    /// </summary>
    public class LandscapeHUDManager : MonoBehaviour
    {
        [Header("UI Panel References")]
        public RectTransform TopRibbon;
        public RectTransform BottomDock;
        public RectTransform LeftWing;
        public RectTransform RightWing;

        private void Awake()
        {
            // Force Landscape Left orientation for the Tactical HUD
            if (Application.isMobilePlatform)
            {
                Screen.orientation = ScreenOrientation.LandscapeLeft;
            }

            // Initialize layout
            AnchorHUDPanels();
            ApplySafeArea();
        }

        /// <summary>
        /// Programmatically sets the anchor points for the core HUD panels.
        /// </summary>
        private void AnchorHUDPanels()
        {
            if (TopRibbon != null)
            {
                // Stretch across top (Y: 0.9 to 1.0)
                TopRibbon.anchorMin = new Vector2(0, 0.9f);
                TopRibbon.anchorMax = new Vector2(1, 1.0f);
                TopRibbon.offsetMin = Vector2.zero;
                TopRibbon.offsetMax = Vector2.zero;
            }

            if (BottomDock != null)
            {
                // Stretch across bottom (Y: 0.0 to 0.15)
                BottomDock.anchorMin = new Vector2(0, 0);
                BottomDock.anchorMax = new Vector2(1, 0.15f);
                BottomDock.offsetMin = Vector2.zero;
                BottomDock.offsetMax = Vector2.zero;
            }

            if (LeftWing != null)
            {
                // Flush Left
                LeftWing.anchorMin = new Vector2(0, 0.15f);
                LeftWing.anchorMax = new Vector2(0.2f, 0.9f);
                LeftWing.offsetMin = Vector2.zero;
                LeftWing.offsetMax = Vector2.zero;
            }

            if (RightWing != null)
            {
                // Flush Right
                RightWing.anchorMin = new Vector2(0.8f, 0.15f);
                RightWing.anchorMax = new Vector2(1, 0.9f);
                RightWing.offsetMin = Vector2.zero;
                RightWing.offsetMax = Vector2.zero;
            }
        }

        /// <summary>
        /// Calculates the device's safe area and applies it as an offset to prevent notch overlap.
        /// </summary>
        private void ApplySafeArea()
        {
            Rect safeArea = Screen.safeArea;

            // Convert safe area pixels to normalized anchor values (0.0 to 1.0)
            Vector2 anchorMin = safeArea.position;
            Vector2 anchorMax = safeArea.position + safeArea.size;

            anchorMin.x /= Screen.width;
            anchorMin.y /= Screen.height;
            anchorMax.x /= Screen.width;
            anchorMax.y /= Screen.height;

            // Apply safe area constraints to the panels
            // This ensures they stay within the visible bounds of devices with notches
            ApplyConstraintsToPanel(TopRibbon, anchorMin, anchorMax);
            ApplyConstraintsToPanel(BottomDock, anchorMin, anchorMax);
            ApplyConstraintsToPanel(LeftWing, anchorMin, anchorMax);
            ApplyConstraintsToPanel(RightWing, anchorMin, anchorMax);
            
            Debug.Log($"[HUD] Safe Area Applied: {safeArea}. Anchors: {anchorMin} to {anchorMax}");
        }

        private void ApplyConstraintsToPanel(RectTransform panel, Vector2 min, Vector2 max)
        {
            if (panel == null) return;

            // Adjust the anchors based on the safe area
            Vector2 pMin = panel.anchorMin;
            Vector2 pMax = panel.anchorMax;

            pMin.x = Mathf.Max(pMin.x, min.x);
            pMin.y = Mathf.Max(pMin.y, min.y);
            pMax.x = Mathf.Min(pMax.x, max.x);
            pMax.y = Mathf.Min(pMax.y, max.y);

            panel.anchorMin = pMin;
            panel.anchorMax = pMax;
        }

        // Optional: Update layout if screen size changes (e.g., in editor)
        #if UNITY_EDITOR
        private void Update()
        {
            if (Input.GetKeyDown(KeyCode.L))
            {
                ApplySafeArea();
            }
        }
        #endif
    }
}
