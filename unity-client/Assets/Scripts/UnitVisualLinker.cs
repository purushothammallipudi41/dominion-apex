using UnityEngine;

[RequireComponent(typeof(SpriteRenderer))]
public class UnitVisualLinker : MonoBehaviour
{
    public string assetLabel; // e.g., "Soldier_Level_1"
    private SpriteRenderer spriteRenderer;

    void Start()
    {
        spriteRenderer = GetComponent<SpriteRenderer>();
        LoadVisuals();
    }

    public void LoadVisuals()
    {
        if (string.IsNullOrEmpty(assetLabel)) return;

        Debug.Log($"[Assets] Requesting Addressable Sprite for {assetLabel}...");
        
        // 1. LINKING TO THE ADDRESSABLE LOADER
        AddressableAssetLoader.Instance.LoadUnitSpriteAsync(assetLabel, (loadedSprite) => {
            if (loadedSprite != null)
            {
                spriteRenderer.sprite = loadedSprite;
                Debug.Log($"[Assets] Visuals for {assetLabel} successfully applied.");
            }
        });
    }

    // Optional: Update label and reload visuals (e.g., on upgrade)
    public void UpdateUnitType(string newLabel)
    {
        this.assetLabel = newLabel;
        LoadVisuals();
    }
}
创新
