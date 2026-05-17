using UnityEngine;

namespace DominionApex.Systems
{
    /// <summary>
    /// Adds procedural camera shake for construction and combat events in Unity.
    /// </summary>
    public class ScreenShakeManager : MonoBehaviour
    {
        public static ScreenShakeManager Instance;

        private Vector3 originalPos;
        private float shakeDuration = 0f;
        private float shakeAmount = 0.7f;
        private float decreaseFactor = 1.0f;

        private void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        private void OnEnable()
        {
            originalPos = transform.localPosition;
        }

        private void Update()
        {
            if (shakeDuration > 0)
            {
                transform.localPosition = originalPos + Random.insideUnitSphere * shakeAmount;
                shakeDuration -= Time.deltaTime * decreaseFactor;
            }
            else
            {
                shakeDuration = 0f;
                transform.localPosition = originalPos;
            }
        }

        /// <summary>
        /// Triggers a screen shake effect.
        /// </summary>
        /// <param name="duration">Duration in seconds.</param>
        /// <param name="amount">Intensity of the shake.</param>
        public void TriggerShake(float duration = 0.5f, float amount = 0.2f)
        {
            shakeDuration = duration;
            shakeAmount = amount;
            originalPos = transform.localPosition;
        }

        // Example trigger for debugging
        [ContextMenu("Test Shake")]
        public void TestShake()
        {
            TriggerShake(0.5f, 0.3f);
        }
    }
}
