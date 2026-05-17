using System;
using UnityEngine;

namespace DominionApex.Systems
{
    /// <summary>
    /// Syncs the Unity scene lighting, atmosphere, and environment state with real-world server time.
    /// </summary>
    public class DynamicTimeController : MonoBehaviour
    {
        [Header("Lighting References")]
        public Light SunLight;
        public Gradient AmbientColor;
        public Gradient SunColor;

        [Header("Day/Night Cycle Settings")]
        [Tooltip("How many seconds in real life equal 1 game day. Set to 86400 for 1:1 sync.")]
        public float SecondsPerDay = 86400f;
        
        [Range(0, 1)]
        public float CurrentTimeOfDay; // 0 = Midnight, 0.5 = Noon

        private float sunInitialIntensity;

        private void Start()
        {
            if (SunLight != null)
                sunInitialIntensity = SunLight.intensity;
        }

        private void Update()
        {
            // Sync with Real World Time
            TimeSpan currentTime = DateTime.Now.TimeOfDay;
            CurrentTimeOfDay = (float)currentTime.TotalSeconds / 86400f;

            UpdateEnvironment();
        }

        private void UpdateEnvironment()
        {
            float sunRotation = (CurrentTimeOfDay * 360f) - 90f;
            
            if (SunLight != null)
            {
                SunLight.transform.localRotation = Quaternion.Euler(sunRotation, 170f, 0);
                
                // Adjust intensity based on height
                float sunHeight = Mathf.Sin(CurrentTimeOfDay * Mathf.PI * 2);
                SunLight.intensity = Mathf.Max(0, sunHeight * sunInitialIntensity);
                
                // Color mapping
                SunLight.color = SunColor.Evaluate(CurrentTimeOfDay);
            }

            RenderSettings.ambientLight = AmbientColor.Evaluate(CurrentTimeOfDay);
            
            // Adjust Fog Density for morning/night
            if (CurrentTimeOfDay < 0.2f || CurrentTimeOfDay > 0.8f)
            {
                RenderSettings.fogDensity = Mathf.Lerp(RenderSettings.fogDensity, 0.05f, Time.deltaTime);
            }
            else
            {
                RenderSettings.fogDensity = Mathf.Lerp(RenderSettings.fogDensity, 0.01f, Time.deltaTime);
            }
        }
    }
}
