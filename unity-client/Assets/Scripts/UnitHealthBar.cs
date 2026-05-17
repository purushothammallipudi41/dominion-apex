using UnityEngine;
using UnityEngine.UI;

public class UnitHealthBar : MonoBehaviour
{
    [Header("UI Bindings")]
    public Slider healthSlider;
    public Image fillImage;
    public Color highHealthColor = Color.green;
    public Color lowHealthColor = Color.red;

    private Camera mainCamera;

    void Start()
    {
        mainCamera = Camera.main;
        if (healthSlider == null) healthSlider = GetComponentInChildren<Slider>();
    }

    // 1. BILLBOARD EFFECT: Always face the camera
    void LateUpdate()
    {
        if (mainCamera != null)
        {
            transform.LookAt(transform.position + mainCamera.transform.rotation * Vector3.forward,
                             mainCamera.transform.rotation * Vector3.up);
        }
    }

    // 2. STATE SYNC: Update health value
    public void SetHealth(float currentHealth, float maxHealth)
    {
        float healthPercent = currentHealth / maxHealth;
        healthSlider.value = healthPercent;

        // 3. COLOR TRANSITION: Dynamic feedback
        fillImage.color = Color.Lerp(lowHealthColor, highHealthColor, healthPercent);

        // Hide if full health (optional, common in RTS)
        gameObject.SetActive(healthPercent < 1.0f);
    }

    // Call this from Network packets
    public void OnDamageReceived(float newHealth, float maxHealth)
    {
        SetHealth(newHealth, maxHealth);
        Debug.Log($"[Combat] Health updated to {newHealth}/{maxHealth}");
    }
}
创新
