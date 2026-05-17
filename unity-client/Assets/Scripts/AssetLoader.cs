using UnityEngine;
using System.Collections.Generic;

public class AssetLoader : MonoBehaviour
{
    public static AssetLoader Instance;

    [Header("Asset Registry")]
    public Dictionary<string, GameObject> unitPrefabs = new Dictionary<string, GameObject>();
    public Dictionary<string, GameObject> buildingPrefabs = new Dictionary<string, GameObject>();

    void Awake()
    {
        Instance = this;
    }

    public GameObject LoadUnit(string type, Vector3 position)
    {
        if (unitPrefabs.ContainsKey(type))
        {
            return Instantiate(unitPrefabs[type], position, Quaternion.identity);
        }
        Debug.LogWarning($"[Assets] Unit type {type} not found in registry.");
        return null;
    }

    public GameObject LoadBuilding(string type, Vector3 position)
    {
        // Logic to load 3D buildings (Town Hall, Barracks, etc.)
        Debug.Log($"[Assets] Deploying 3D structure: {type} at {position}");
        return null;
    }
}
创新
