using UnityEngine;

namespace DominionApex.Logic
{
    public static class GridUtility
    {
        public const float CellSize = 1.0f;

        /// <summary>
        /// Snaps a world position to the nearest grid intersection.
        /// Optimized for 2.5D/Isometric ground planes.
        /// </summary>
        public static Vector3 SnapToGrid(Vector3 worldPosition)
        {
            float snappedX = Mathf.Round(worldPosition.x / CellSize) * CellSize;
            float snappedZ = Mathf.Round(worldPosition.z / CellSize) * CellSize;
            
            return new Vector3(snappedX, worldPosition.y, snappedZ);
        }

        /// <summary>
        /// Converts a world position to discrete grid coordinates.
        /// </summary>
        public static Vector3Int WorldToGridCoords(Vector3 worldPosition)
        {
            return new Vector3Int(
                Mathf.RoundToInt(worldPosition.x / CellSize),
                0,
                Mathf.RoundToInt(worldPosition.z / CellSize)
            );
        }
    }
}
