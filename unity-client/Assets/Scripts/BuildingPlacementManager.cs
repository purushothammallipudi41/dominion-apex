using UnityEngine;
using UnityEngine.EventSystems;
using System.Collections;
using UnityEngine.Networking;

public class BuildingPlacementManager : MonoBehaviour
{
    public static BuildingPlacementManager Instance;

    [Header("Ghost Settings")]
    public GameObject currentGhost;
    public Material ghostMaterial; // Semi-transparent blue/green
    private string pendingBuildingType;
    private bool isPlacing = false;

    [Header("Grid Settings")]
    public float gridSize = 50f;

    void Awake()
    {
        Instance = this;
    }

    public void StartPlacement(string type, GameObject prefab)
    {
        if (currentGhost != null) Destroy(currentGhost);

        pendingBuildingType = type;
        currentGhost = Instantiate(prefab);
        ApplyGhostMaterial(currentGhost);
        isPlacing = true;
        
        Debug.Log($"[Construction] Ghost initialized for {type}");
    }

    void Update()
    {
        if (!isPlacing || currentGhost == null) return;

        MoveGhostToMouse();

        if (Input.GetMouseButtonDown(0) && !EventSystem.current.IsPointerOverGameObject())
        {
            FinalizePlacement();
        }

        if (Input.GetKeyDown(KeyCode.Escape))
        {
            CancelPlacement();
        }
    }

    private void MoveGhostToMouse()
    {
        Ray ray = Camera.main.ScreenPointToRay(Input.mousePosition);
        if (Physics.Raycast(ray, out RaycastHit hit))
        {
            // Snap to grid
            float x = Mathf.Round(hit.point.x / gridSize) * gridSize;
            float z = Mathf.Round(hit.point.z / gridSize) * gridSize;
            currentGhost.transform.position = new Vector3(x, 0, z);
        }
    }

    private void ApplyGhostMaterial(GameObject ghost)
    {
        Renderer[] renderers = ghost.GetComponentsInChildren<Renderer>();
        foreach (var r in renderers)
        {
            r.material = ghostMaterial;
        }
    }

    private void FinalizePlacement()
    {
        Vector3 finalPos = currentGhost.transform.position;
        StartCoroutine(SendPlacementRequest(pendingBuildingType, finalPos));
        
        isPlacing = false;
        Destroy(currentGhost);
    }

    private void CancelPlacement()
    {
        isPlacing = false;
        Destroy(currentGhost);
        Debug.Log("[Construction] Placement cancelled.");
    }

    IEnumerator SendPlacementRequest(string type, Vector3 position)
    {
        string url = "http://localhost:3000/api/building/place";
        var payload = new {
            type = type,
            x = position.x,
            y = position.z,
            userId = PlayerPrefs.GetString("rts_userId", "")
        };

        string json = JsonUtility.ToJson(payload);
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
                Debug.Log($"[Construction] Building {type} successfully deployed at {position}");
                // The server will broadcast the new building, which our AssetLoader will handle
            }
        }
    }
}
创新
