using UnityEngine;
using UnityEngine.Networking;
using System.Collections;
using TMPro;

// 1. DATA STRUCTURE (Serializable for JsonUtility)
[System.Serializable]
public class ResourceData
{
    public int timber;
    public int gold;
    public int food;
    public int townHallLevel;
}

public class CityDashboardController : MonoBehaviour
{
    [Header("UI Text Bindings")]
    public TextMeshProUGUI textTimber;
    public TextMeshProUGUI textGold;
    public TextMeshProUGUI textFood;
    public TextMeshProUGUI textTownHallLevel;

    [Header("Network Settings")]
    public string apiEndpoint = "http://localhost:3000/api/city/resources";
    
    void Start()
    {
        // 5. INTERVAL COROUTINE: Start the polling loop
        StartCoroutine(ResourceSyncLoop());
    }

    IEnumerator ResourceSyncLoop()
    {
        while (true)
        {
            yield return StartCoroutine(FetchResources());
            yield return new WaitForSeconds(5f);
        }
    }

    // 2. ASYNCHRONOUS SERVER FETCH
    IEnumerator FetchResources()
    {
        using (UnityWebRequest webRequest = UnityWebRequest.Get(apiEndpoint))
        {
            // Attach secure JWT token from MobileStorage/Preferences
            string token = PlayerPrefs.GetString("rts_token", "");
            webRequest.SetRequestHeader("Authorization", $"Bearer {token}");

            // Request and wait
            yield return webRequest.SendWebRequest();

            if (webRequest.result == UnityWebRequest.Result.Success)
            {
                // 3. JSON DESERIALIZATION
                string jsonResponse = webRequest.downloadHandler.text;
                ResourceData data = JsonUtility.FromJson<ResourceData>(jsonResponse);
                
                // 4. TEXT RENDERING MATRIX
                UpdateHUD(data);
            }
            else
            {
                Debug.LogWarning($"[City] Sync failed: {webRequest.error}");
            }
        }
    }

    private void UpdateHUD(ResourceData data)
    {
        if (textTimber) textTimber.text = data.timber.ToString();
        if (textGold) textGold.text = data.gold.ToString();
        if (textFood) textFood.text = data.food.ToString();
        if (textTownHallLevel) textTownHallLevel.text = $"Level {data.townHallLevel}";
        
        Debug.Log("[City] Resource HUD synchronized with backend.");
    }
}
创新
