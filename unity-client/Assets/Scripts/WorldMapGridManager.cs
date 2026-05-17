using UnityEngine;
using UnityEngine.Tilemaps;
using UnityEngine.Networking;
using System.Collections;
using System.Collections.Generic;

[System.Serializable]
public class MapNode
{
    public int x;
    public int y;
    public string ownerName;
    public string allianceTag;
    public bool isCity;
}

[System.Serializable]
public class MapDataWrapper
{
    public List<MapNode> nodes;
}

public class WorldMapGridManager : MonoBehaviour
{
    [Header("Tilemap Components")]
    public Tilemap terrainTilemap;
    public Tilemap cityTilemap;
    public TileBase wildernessTile;
    public TileBase cityTile;

    [Header("Camera Settings")]
    public float panSpeed = 0.5f;
    private Vector3 lastMousePosition;

    void Start()
    {
        // 1. GRID SEEDING MATRIX
        StartCoroutine(FetchWorldMapData());
    }

    IEnumerator FetchWorldMapData()
    {
        string url = "http://localhost:3000/api/v1/public/leaderboard/active";
        using (UnityWebRequest webRequest = UnityWebRequest.Get(url))
        {
            yield return webRequest.SendWebRequest();

            if (webRequest.result == UnityWebRequest.Result.Success)
            {
                MapDataWrapper data = JsonUtility.FromJson<MapDataWrapper>(webRequest.downloadHandler.text);
                // 2. AUTOMATED TILE PLACEMENT
                GenerateMap(data.nodes);
            }
        }
    }

    void GenerateMap(List<MapNode> nodes)
    {
        foreach (var node in nodes)
        {
            Vector3Int pos = new Vector3Int(node.x, node.y, 0);
            terrainTilemap.SetTile(pos, wildernessTile);
            
            if (node.isCity)
            {
                cityTilemap.SetTile(pos, cityTile);
                // Reveal area around city (Vision Radius 3)
                if (FogOfWarManager.Instance != null)
                {
                    FogOfWarManager.Instance.RevealArea(node.x, node.y, 3);
                }
            }
        }
        Debug.Log($"[WorldMap] Kingdom layout generated with {nodes.Count} sectors.");
    }

    void Update()
    {
        HandleCameraPan();
        HandleMapInteraction();
    }

    // 3. SMOOTH CAMERA DRAG SCROLLING
    void HandleCameraPan()
    {
        if (Input.GetMouseButtonDown(0))
        {
            lastMousePosition = Input.mousePosition;
        }

        if (Input.GetMouseButton(0))
        {
            Vector3 delta = Input.mousePosition - lastMousePosition;
            Camera.main.transform.Translate(-delta.x * panSpeed * Time.deltaTime, -delta.y * panSpeed * Time.deltaTime, 0);
            lastMousePosition = Input.mousePosition;
        }
    }

    // 4. COORDINATE TARGET CLICKS
    void HandleMapInteraction()
    {
        if (Input.GetMouseButtonDown(0))
        {
            Vector3 worldPos = Camera.main.ScreenToWorldPoint(Input.mousePosition);
            Vector3Int cellPos = cityTilemap.WorldToCell(worldPos);

            if (cityTilemap.HasTile(cellPos))
            {
                Debug.Log($"[WorldMap] Hostile structure detected at {cellPos.x}, {cellPos.y}. Initializing battle instance...");
                // Invoke WebSocket connection to launch RTS battle
                WebSocketClient.Instance.SendMovementCommand(cellPos.x, cellPos.y); 
            }
        }
    }
}
创新
