using UnityEngine;

public class BuildingController : MonoBehaviour
{
    public string buildingId;
    public int level = 1;
    public string type;

    [Header("Visual States")]
    public GameObject[] levelMeshes; // 3D Meshes for different levels

    public void Upgrade(int newLevel)
    {
        this.level = newLevel;
        UpdateVisuals();
        Debug.Log($"[Construction] {type} upgraded to Level {newLevel}");
    }

    private void UpdateVisuals()
    {
        for (int i = 0; i < levelMeshes.Length; i++)
        {
            levelMeshes[i].SetActive(i == level - 1);
        }
    }
}
创新
