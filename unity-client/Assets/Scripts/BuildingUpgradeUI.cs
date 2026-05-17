using UnityEngine;
using UnityEngine.UI;
using TMPro;
using System.Collections;
using UnityEngine.Networking;

[System.Serializable]
public class UpgradeRequirements
{
    public int timber;
    public int gold;
    public int food;
    public int timeInSeconds;
}

public class BuildingUpgradeUI : MonoBehaviour
{
    public static BuildingUpgradeUI Instance;

    [Header("UI Components")]
    public GameObject upgradePanel;
    public TextMeshProUGUI buildingNameText;
    public TextMeshProUGUI currentLevelText;
    public TextMeshProUGUI timberCostText;
    public TextMeshProUGUI goldCostText;
    public TextMeshProUGUI foodCostText;
    public Button upgradeButton;

    private BuildingController currentBuilding;

    void Awake()
    {
        Instance = this;
        upgradePanel.SetActive(false);
    }

    public void ShowUpgradeWindow(BuildingController building)
    {
        currentBuilding = building;
        buildingNameText.text = building.type;
        currentLevelText.text = $"Level {building.level}";
        
        upgradePanel.SetActive(true);
        StartCoroutine(FetchUpgradeCosts(building.type, building.level + 1));
    }

    IEnumerator FetchUpgradeCosts(string type, int nextLevel)
    {
        string url = $"http://localhost:3000/api/building/costs?type={type}&level={nextLevel}";
        using (UnityWebRequest webRequest = UnityWebRequest.Get(url))
        {
            string token = PlayerPrefs.GetString("rts_token", "");
            webRequest.SetRequestHeader("Authorization", $"Bearer {token}");

            yield return webRequest.SendWebRequest();

            if (webRequest.result == UnityWebRequest.Result.Success)
            {
                UpgradeRequirements req = JsonUtility.FromJson<UpgradeRequirements>(webRequest.downloadHandler.text);
                timberCostText.text = req.timber.ToString();
                goldCostText.text = req.gold.ToString();
                foodCostText.text = req.food.ToString();
                
                upgradeButton.interactable = true;
            }
        }
    }

    public void OnUpgradeClicked()
    {
        if (currentBuilding == null) return;
        StartCoroutine(SendUpgradeRequest());
    }

    IEnumerator SendUpgradeRequest()
    {
        string url = "http://localhost:3000/api/building/upgrade";
        string json = JsonUtility.ToJson(new { buildingId = currentBuilding.buildingId });
        
        using (UnityWebRequest webRequest = UnityWebRequest.PostWwwForm(url, json))
        {
            byte[] bodyRaw = System.Text.Encoding.UTF8.GetBytes(json);
            webRequest.uploadHandler = new UploadHandlerRaw(bodyRaw);
            webRequest.downloadHandler = new DownloadHandlerBuffer();
            webRequest.SetRequestHeader("Content-Type", "application/json");
            
            string token = PlayerPrefs.GetString("rts_token", "");
            webRequest.SetRequestHeader("Authorization", $"Bearer {token}");

            yield return webRequest.SendWebRequest();

            if (webRequest.result == UnityWebRequest.Result.Success)
            {
                Debug.Log("[Construction] Upgrade started successfully.");
                upgradePanel.SetActive(false);
                // Trigger local visual or countdown
            }
        }
    }
}
创新
