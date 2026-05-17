using UnityEngine;
using UnityEngine.Tilemaps;
using System.Collections.Generic;

public class FogOfWarManager : MonoBehaviour
{
    public static FogOfWarManager Instance;

    [Header("Fog Components")]
    public Tilemap fogTilemap;
    public TileBase blackFogTile; // Solid black
    public TileBase shroudTile;   // Semi-transparent

    [Header("Map Settings")]
    public Vector2Int mapSize = new Vector2Int(100, 100);
    private HashSet<Vector3Int> revealedSectors = new HashSet<Vector3Int>();

    void Awake()
    {
        Instance = this;
    }

    void Start()
    {
        InitializeFog();
    }

    // 1. FOG INITIALIZATION: Fill the world with darkness
    public void InitializeFog()
    {
        for (int x = -mapSize.x / 2; x < mapSize.x / 2; x++)
        {
            for (int y = -mapSize.y / 2; y < mapSize.y / 2; y++)
            {
                fogTilemap.SetTile(new Vector3Int(x, y, 0), blackFogTile);
            }
        }
    }

    // 2. DISCOVERY SYSTEM: Reveal areas around a scout or city
    public void RevealArea(int centerX, int centerY, int radius)
    {
        for (int x = centerX - radius; x <= centerX + radius; x++)
        {
            for (int y = centerY - radius; y <= centerY + radius; y++)
            {
                Vector3Int pos = new Vector3Int(x, y, 0);
                
                // Euclidean check for circular reveal
                if (Vector3Int.Distance(new Vector3Int(centerX, centerY, 0), pos) <= radius)
                {
                    fogTilemap.SetTile(pos, null); // Clear the fog
                    revealedSectors.Add(pos);
                }
            }
        }
    }

    // 3. SHROUD PERSISTENCE: Re-shroud areas where units have moved away
    public void ApplyShroud(int centerX, int centerY, int radius)
    {
        foreach (var pos in revealedSectors)
        {
            if (Vector3Int.Distance(new Vector3Int(centerX, centerY, 0), pos) > radius)
            {
                fogTilemap.SetTile(pos, shroudTile);
            }
        }
    }
}
创新
