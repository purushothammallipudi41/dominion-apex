using UnityEngine;
using UnityEngine.UI;
using TMPro;
using DominionApex.UI;

public class HUDManager : MonoBehaviour
{
    public static HUDManager Instance;

    [Header("Resource Display (Legacy uGUI)")]
    public TextMeshProUGUI timberText;
    public TextMeshProUGUI goldText;
    public TextMeshProUGUI foodText;

    [Header("Selection Info")]
    public GameObject selectionPanel;
    public TextMeshProUGUI unitNameText;

    void Awake()
    {
        Instance = this;
    }

    void OnEnable()
    {
        // 1. Hook into the new High-Fidelity Event Bus
        HUDEventBus.OnResourcesChanged += HandleResourceUpdate;
    }

    void OnDisable()
    {
        HUDEventBus.OnResourcesChanged -= HandleResourceUpdate;
    }

    private void HandleResourceUpdate(RTSHUDData data)
    {
        UpdateResources(data.timber, data.gold, data.food);
    }

    public void UpdateResources(int timber, int gold, int food)
    {
        if (timberText != null) timberText.text = timber.ToString();
        if (goldText != null) goldText.text = gold.ToString();
        if (foodText != null) foodText.text = food.ToString();
    }

    public void ShowSelection(string name)
    {
        if (selectionPanel != null) selectionPanel.SetActive(true);
        if (unitNameText != null) unitNameText.text = name;
    }

    public void HideSelection()
    {
        if (selectionPanel != null) selectionPanel.SetActive(false);
    }
}
