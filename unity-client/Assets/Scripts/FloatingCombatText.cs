using UnityEngine;
using TMPro;

namespace DominionApex.Systems
{
    /// <summary>
    /// Manages animated damage numbers and status text that pop up in the world during combat.
    /// </summary>
    public class FloatingCombatText : MonoBehaviour
    {
        public static FloatingCombatText Instance;

        [Header("Text Config")]
        public GameObject TextPrefab; // TextMeshPro prefab
        public float FloatSpeed = 2.0f;
        public float FadeSpeed = 1.0f;

        private void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        /// <summary>
        /// Displays floating text at a world position.
        /// </summary>
        public void ShowText(Vector3 position, string content, Color color)
        {
            if (TextPrefab == null)
            {
                Debug.Log($"[COMBAT TEXT] {content}");
                return;
            }

            GameObject textObj = Instantiate(TextPrefab, position, Quaternion.identity);
            TextMeshPro textMesh = textObj.GetComponent<TextMeshPro>();
            
            if (textMesh != null)
            {
                textMesh.text = content;
                textMesh.color = color;
            }

            // Simple auto-destruct and move logic
            Destroy(textObj, 2.0f);
        }
    }
}
