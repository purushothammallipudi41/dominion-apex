using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace DominionApex.Systems
{
    /// <summary>
    /// Type classification for overworld grid tiles.
    /// </summary>
    public enum TileType
    {
        EmptyWilderness,
        PlayerCastle,
        ResourceNode,
        MonsterCamp
    }

    /// <summary>
    /// Data class representing a grid square on the overworld map.
    /// </summary>
    [Serializable]
    public class MapTile
    {
        [Tooltip("The unique grid X, Y coordinates of this overworld tile.")]
        public Vector2Int coordinates;

        [Tooltip("The classification of what structure or feature sits on this tile.")]
        public TileType tileType;
    }

    /// <summary>
    /// Data class representing the tactical report returned by scouting operations.
    /// </summary>
    [Serializable]
    public class ScoutReportLog
    {
        [Tooltip("Coordinates of the scouted overworld target.")]
        public Vector2Int targetCoordinates;

        [Tooltip("Detailed feature data of the target tile.")]
        public MapTile tileData;

        [Tooltip("Timestamp when the scouting report was completed.")]
        public string timestamp;

        [Tooltip("Detailed description of hostiles or resources scanned.")]
        public string details;
    }

    /// <summary>
    /// Coordinates overworld grid views, transitions between Town View and the World Map, 
    /// and handles tactical march unit simulation and scouting pipelines.
    /// </summary>
    public class WorldMapCoordinator : MonoBehaviour
    {
        public static WorldMapCoordinator Instance { get; private set; }

        [Header("State Settings")]
        [Tooltip("Is the strategic overworld map currently loaded and visible?")]
        [SerializeField] private bool isWorldMapActive = false;

        [Header("Overworld Generation Cache")]
        [Tooltip("Procedural grid caching database for coordinates lookup.")]
        public Dictionary<Vector2Int, MapTile> worldGrid = new Dictionary<Vector2Int, MapTile>();

        // Public event triggered when a scouting march finishes and the report returns
        public Action<ScoutReportLog> OnScoutReportReturned;

        // View State Property
        public bool IsWorldMapActive => isWorldMapActive;

        private void Awake()
        {
            // Singleton Initialization
            if (Instance == null)
            {
                Instance = this;
            }
            else
            {
                Destroy(gameObject);
                return;
            }
        }

        /// <summary>
        /// Initiates UI and scene transition from Town View to overworld World Map.
        /// </summary>
        public void TransitionToWorldMap()
        {
            isWorldMapActive = true;
            Debug.Log("[MAP] Transitioned from local Town View to overworld World Map.");
        }

        /// <summary>
        /// Initiates UI and scene transition from overworld World Map back to local Town View.
        /// </summary>
        public void TransitionToTownView()
        {
            isWorldMapActive = false;
            Debug.Log("[MAP] Transitioned from overworld World Map to local Town View.");
        }

        /// <summary>
        /// Launches a scout march unit towards specified overworld coordinates.
        /// </summary>
        /// <param name="targetCoordinates">Coordinates of the overworld tile to explore.</param>
        /// <param name="travelDuration">Total time in seconds for the scout unit to reach the destination.</param>
        public void LaunchScout(Vector2Int targetCoordinates, float travelDuration)
        {
            if (travelDuration < 0f) travelDuration = 0f;

            Debug.Log($"[MAP] Scout launched to coordinates {targetCoordinates}. March travel duration: {travelDuration}s.");
            StartCoroutine(ScoutMarchRoutine(targetCoordinates, travelDuration));
        }

        /// <summary>
        /// Asynchronous coroutine counting down the march travel timer.
        /// </summary>
        private IEnumerator ScoutMarchRoutine(Vector2Int coords, float duration)
        {
            float elapsed = 0f;
            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                yield return null;
            }

            // March duration ended: Get the tile information
            MapTile scoutedTile = GetOrCreateTile(coords);

            // Generate the Scout Report Data Log
            ScoutReportLog report = new ScoutReportLog
            {
                targetCoordinates = coords,
                tileData = scoutedTile,
                timestamp = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                details = $"Scout scan completed successfully at coordinates {coords}. " +
                          $"Target identified as a [{scoutedTile.tileType.ToString().ToUpper()}]."
            };

            Debug.Log($"[MAP] Scout completed scanning {coords}. Report returned successfully!");

            // Fire event callback
            OnScoutReportReturned?.Invoke(report);
        }

        /// <summary>
        /// Retrieves tile at specified coordinates from dictionary, or procedurally initializes it if uncached.
        /// </summary>
        public MapTile GetOrCreateTile(Vector2Int coords)
        {
            if (worldGrid.TryGetValue(coords, out MapTile existingTile))
            {
                return existingTile;
            }

            // Procedural generation fallback using a determinative coordinate hash seed
            TileType generatedType = TileType.EmptyWilderness;
            int coordinateHash = (coords.x * 73856093) ^ (coords.y * 19349663);
            int selectionIndex = Mathf.Abs(coordinateHash) % 4;

            switch (selectionIndex)
            {
                case 1: generatedType = TileType.PlayerCastle; break;
                case 2: generatedType = TileType.ResourceNode; break;
                case 3: generatedType = TileType.MonsterCamp; break;
            }

            MapTile newTile = new MapTile
            {
                coordinates = coords,
                tileType = generatedType
            };

            worldGrid.Add(coords, newTile);
            return newTile;
        }

        // ==========================================
        // Sandbox Testing Context Menus
        // ==========================================

        [ContextMenu("Test View Transitions")]
        public void TestViewTransitions()
        {
            TransitionToWorldMap();
            TransitionToTownView();
        }

        [ContextMenu("Test Launch 3-Second Scout to (42, 84)")]
        public void TestLaunchScout()
        {
            // Set up a listener logging when the report returns
            Action<ScoutReportLog> testListener = null;
            testListener = (report) =>
            {
                Debug.Log($"[SANDBOX EVENT] Scout Report Received! Coords: {report.targetCoordinates}, " +
                          $"Type: {report.tileData.tileType}, Time: {report.timestamp}, Details: {report.details}");
                
                // Unregister listener to avoid leakage during multiple tests
                OnScoutReportReturned -= testListener;
            };

            OnScoutReportReturned += testListener;

            // Launch scout with a short 3-second travel delay to target coords (42, 84)
            LaunchScout(new Vector2Int(42, 84), 3.0f);
        }
    }
}
