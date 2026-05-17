using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using System.Collections;

public class AdaptiveGraphicsManager : MonoBehaviour
{
    public static AdaptiveGraphicsManager Instance;

    [Header("Rendering Components")]
    public Volume globalVolume;
    private Bloom bloom;
    private ChromaticAberration chromaticAberration;
    private UniversalAdditionalCameraData cameraData;

    [Header("Performance Settings")]
    public float targetFPSFloor = 45f;
    private float currentFPS;
    private bool isLowPowerActive = false;

    void Awake()
    {
        Instance = this;
    }

    void Start()
    {
        // 1. COMPONENT GRAPH BINDING
        if (globalVolume != null && globalVolume.profile.TryGet(out bloom)) { }
        if (globalVolume != null && globalVolume.profile.TryGet(out chromaticAberration)) { }
        
        cameraData = Camera.main.GetComponent<UniversalAdditionalCameraData>();

        StartCoroutine(PerformanceMonitoringLoop());
    }

    // 2. ADAPTIVE GRAPHIC SCALE EVENT
    public void SetGraphicsProfile(bool enableLowPowerMode)
    {
        isLowPowerActive = enableLowPowerMode;

        if (enableLowPowerMode)
        {
            Debug.Log("[Graphics] Performance fallback active: Disabling post-processing...");
            if (bloom != null) bloom.active = false;
            if (chromaticAberration != null) chromaticAberration.active = false;
            
            // Scale down Anti-Aliasing
            if (cameraData != null) cameraData.antialiasing = AntialiasingMode.None;
            
            // 2. DYNAMIC RESOLUTION SCALING: Drop to 75% for performance
            UnityEngine.Rendering.Universal.UniversalRenderPipelineAsset urpAsset = (UnityEngine.Rendering.Universal.UniversalRenderPipelineAsset)GraphicsSettings.currentRenderPipeline;
            if (urpAsset != null) urpAsset.renderScale = 0.75f;
        }
        else
        {
            Debug.Log("[Graphics] Restoring high-fidelity visual profile.");
            if (bloom != null) bloom.active = true;
            if (chromaticAberration != null) chromaticAberration.active = true;
            if (cameraData != null) cameraData.antialiasing = AntialiasingMode.FastApproximateAntialiasing;

            // Restore 100% resolution
            UnityEngine.Rendering.Universal.UniversalRenderPipelineAsset urpAsset = (UnityEngine.Rendering.Universal.UniversalRenderPipelineAsset)GraphicsSettings.currentRenderPipeline;
            if (urpAsset != null) urpAsset.renderScale = 1.0f;
        }
    }

    // 3. PERFORMANCE FRAME DETECTOR
    IEnumerator PerformanceMonitoringLoop()
    {
        while (true)
        {
            float frameCount = 0;
            float dt = 0;
            
            // Measure over 4 seconds
            while (dt < 4.0f)
            {
                dt += Time.unscaledDeltaTime;
                frameCount++;
                yield return null;
            }

            currentFPS = frameCount / dt;

            if (currentFPS < targetFPSFloor && !isLowPowerActive)
            {
                SetGraphicsProfile(true);
            }
        }
    }

    // 4. SYSTEM SAVER INTEGRATION (Call this from Battery Monitor)
    public void OnBatteryStatusUpdate(float batteryLevel, bool isPlugged)
    {
        if (batteryLevel < 0.20f && !isPlugged && !isLowPowerActive)
        {
            Debug.Log("[Graphics] Critical Battery (<20%): Forcing Low Power Graphics.");
            SetGraphicsProfile(true);
        }
    }
}
创新
