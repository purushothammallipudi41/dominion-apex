using System.Collections.Generic;
using UnityEngine;

namespace DominionApex.UI
{
    public class MapLabelCullingSystem : MonoBehaviour
    {
        public static MapLabelCullingSystem Instance { get; private set; }

        [Header("Thresholds")]
        [SerializeField] private float closeZoom = 5f;  // Fully visible
        [SerializeField] private float farZoom = 15f;   // Fully hidden

        private Camera mainCam;
        private List<WorldLabel> activeLabels = new List<WorldLabel>();

        private void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
            
            mainCam = Camera.main;
        }

        public void RegisterLabel(WorldLabel label)
        {
            if (!activeLabels.Contains(label)) activeLabels.Add(label);
        }

        public void UnregisterLabel(WorldLabel label)
        {
            activeLabels.Remove(label);
        }

        private void Update()
        {
            if (mainCam == null) return;

            float currentZoom = mainCam.orthographicSize;
            
            // Calculate alpha based on zoom distance
            // 1.0 at CloseZoom, 0.0 at FarZoom
            float alpha = Mathf.InverseLerp(farZoom, closeZoom, currentZoom);

            // Optimized sweep: Only update if the value has changed significantly
            // or if we need absolute precision every frame.
            UpdateAllLabels(alpha);
        }

        private void UpdateAllLabels(float alpha)
        {
            for (int i = 0; i < activeLabels.Count; i++)
            {
                if (activeLabels[i] != null)
                {
                    activeLabels[i].SetAlpha(alpha);
                }
            }
        }
    }
}
