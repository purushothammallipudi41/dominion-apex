using UnityEngine;
using UnityEngine.AddressableAssets;
using UnityEngine.ResourceManagement.AsyncOperations;
using UnityEngine.UI;
using System.Collections;
using System.Collections.Generic;

public class AddressableAssetLoader : MonoBehaviour
{
    public static AddressableAssetLoader Instance;

    // 2. CACHE & MEMORY MANAGEMENT: Handle tracking dictionary
    private Dictionary<string, AsyncOperationHandle> activeHandles = new Dictionary<string, AsyncOperationHandle>();

    [Header("Fallback Settings")]
    public Sprite lowResPlaceholder;

    void Awake()
    {
        if (Instance == null) Instance = this;
        else Destroy(gameObject);
    }

    // 1. DYNAMIC SPRITE STREAMING
    public void LoadUnitSpriteAsync(string assetLabel, System.Action<Sprite> callback)
    {
        var handle = Addressables.LoadAssetAsync<Sprite>(assetLabel);
        
        handle.Completed += (op) => {
            if (op.Status == AsyncOperationStatus.Succeeded)
            {
                // Track handle for future release
                if (!activeHandles.ContainsKey(assetLabel))
                {
                    activeHandles.Add(assetLabel, op);
                }
                callback?.Invoke(op.Result);
            }
            else
            {
                // 4. LOCAL OFFLINE FALLBACK ENGINE
                Debug.LogWarning($"[Addressables] Failed to load {assetLabel}. Reverting to local placeholder.");
                callback?.Invoke(lowResPlaceholder);
            }
        };
    }

    // 3. VISUAL DOWNLOAD PROGRESS PROGRESSION
    public IEnumerator PreloadAssetGroup(string groupLabel, Slider progressSlider)
    {
        AsyncOperationHandle<long> getDownloadSize = Addressables.GetDownloadSizeAsync(groupLabel);
        yield return getDownloadSize;

        if (getDownloadSize.Result > 0)
        {
            var downloadHandle = Addressables.DownloadDependenciesAsync(groupLabel);
            while (!downloadHandle.IsDone)
            {
                float progress = downloadHandle.PercentComplete;
                if (progressSlider != null)
                {
                    progressSlider.value = progress;
                    Debug.Log($"[Addressables] Downloading {groupLabel}: {Mathf.RoundToInt(progress * 100)}%");
                }
                yield return null;
            }
            Addressables.Release(downloadHandle);
        }
        
        Debug.Log($"[Addressables] Preload for {groupLabel} finished.");
    }

    // Explicit Memory Cleanup
    public void ReleaseAllAssets()
    {
        foreach (var handle in activeHandles.Values)
        {
            Addressables.Release(handle);
        }
        activeHandles.Clear();
        Debug.Log("[Addressables] All asset handles released from VRAM.");
    }
}
创新
