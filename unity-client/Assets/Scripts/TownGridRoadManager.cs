using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Tilemaps;
using DominionApex.UI;

namespace DominionApex.Logic
{
    public class TownGridRoadManager : MonoBehaviour
    {
        [Header("Grid Configuration")]
        [SerializeField] private int gridWidth = 50;
        [SerializeField] private int gridHeight = 50;
        [SerializeField] private Vector2Int townCenterPos = new Vector2Int(25, 25);

        [Header("Visuals")]
        [SerializeField] private Tilemap roadTilemap;
        [SerializeField] private TileBase dirtRoadTile;

        private TileType[,] grid;

        private void Awake()
        {
            grid = new TileType[gridWidth, gridHeight];
            InitializeGrid();
        }

        private void OnEnable()
        {
            HUDEventBus.OnBuildingPlaced += HandleBuildingPlaced;
        }

        private void OnDisable()
        {
            HUDEventBus.OnBuildingPlaced -= HandleBuildingPlaced;
        }

        private void InitializeGrid()
        {
            for (int x = 0; x < gridWidth; x++)
            {
                for (int y = 0; y < gridHeight; y++)
                {
                    grid[x, y] = TileType.Empty;
                }
            }
            
            // Mark Town Center
            grid[townCenterPos.x, townCenterPos.y] = TileType.Building;
        }

        private void HandleBuildingPlaced(Vector3Int worldGridPos)
        {
            Vector2Int pos = new Vector2Int(worldGridPos.x, worldGridPos.z);
            
            if (!IsInsideGrid(pos)) return;

            // 1. Mark Footprint
            grid[pos.x, pos.y] = TileType.Building;

            // 2. Calculate Road Path from Town Center to Building
            List<Vector2Int> path = Pathfinder.FindPath(townCenterPos, pos, grid, gridWidth, gridHeight);

            if (path != null)
            {
                PaintRoads(path);
            }
        }

        private void PaintRoads(List<Vector2Int> path)
        {
            foreach (var pos in path)
            {
                // Only paint over empty tiles, don't overwrite buildings
                if (grid[pos.x, pos.y] == TileType.Empty)
                {
                    grid[pos.x, pos.y] = TileType.Road;
                    
                    if (roadTilemap != null && dirtRoadTile != null)
                    {
                        // Convert grid pos to tilemap pos
                        Vector3Int tilePos = new Vector3Int(pos.x, pos.y, 0);
                        roadTilemap.SetTile(tilePos, dirtRoadTile);
                    }
                }
            }
            
            Debug.Log($"[Roads] Painted {path.Count} road tiles.");
        }

        private bool IsInsideGrid(Vector2Int pos)
        {
            return pos.x >= 0 && pos.x < gridWidth && pos.y >= 0 && pos.y < gridHeight;
        }
    }
}
