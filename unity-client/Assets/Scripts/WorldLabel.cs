using UnityEngine;

namespace DominionApex.UI
{
    [RequireComponent(typeof(CanvasGroup))]
    public class WorldLabel : MonoBehaviour
    {
        [SerializeField] private bool isMacroIndicator = false; // Macro indicators don't cull
        private CanvasGroup canvasGroup;

        private void Awake()
        {
            canvasGroup = GetComponent<CanvasGroup>();
        }

        private void OnEnable()
        {
            if (MapLabelCullingSystem.Instance != null)
            {
                MapLabelCullingSystem.Instance.RegisterLabel(this);
            }
        }

        private void OnDisable()
        {
            if (MapLabelCullingSystem.Instance != null)
            {
                MapLabelCullingSystem.Instance.UnregisterLabel(this);
            }
        }

        public void SetAlpha(float alpha)
        {
            if (isMacroIndicator)
            {
                canvasGroup.alpha = 1f;
                return;
            }

            // Smoothly update alpha
            canvasGroup.alpha = alpha;
            
            // Optional: Disable interactivity when hidden
            canvasGroup.blocksRaycasts = alpha > 0.1f;
        }
    }
}
