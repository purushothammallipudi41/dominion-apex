using UnityEngine;
using UnityEngine.UIElements;

namespace DominionApex.UI
{
    [RequireComponent(typeof(UIDocument))]
    public class LandscapeLockManager : MonoBehaviour
    {
        private VisualElement rotationOverlay;

        private void Awake()
        {
            // Enforce Landscape on Mobile
            if (Application.isMobilePlatform)
            {
                Screen.orientation = ScreenOrientation.LandscapeLeft;
                Screen.autorotateToPortrait = false;
                Screen.autorotateToPortraitUpsideDown = false;
            }
        }

        private void OnEnable()
        {
            var root = GetComponent<UIDocument>().rootVisualElement;
            rotationOverlay = root.Q<VisualElement>("rotation-overlay");
        }

        private void Update()
        {
            // Check current screen state
            if (Screen.width < Screen.height) // Portrait detection
            {
                ShowOverlay();
            }
            else
            {
                HideOverlay();
            }
        }

        private void ShowOverlay()
        {
            if (rotationOverlay != null && rotationOverlay.ClassListContains("hidden"))
            {
                rotationOverlay.RemoveFromClassList("hidden");
                Debug.LogWarning("[HUD] Portrait detected. Showing orientation lock overlay.");
            }
        }

        private void HideOverlay()
        {
            if (rotationOverlay != null && !rotationOverlay.ClassListContains("hidden"))
            {
                rotationOverlay.AddToClassList("hidden");
            }
        }
    }
}
