using System.Collections.Generic;
using UnityEngine;

namespace DominionApex.Logic
{
    public enum TileType { Empty, Blocked, Building, Road }

    public static class Pathfinder
    {
        private static readonly Vector2Int[] Directions = {
            new Vector2Int(0, 1), new Vector2Int(0, -1),
            new Vector2Int(1, 0), new Vector2Int(-1, 0)
        };

        /// <summary>
        /// Finds a path between two grid points using Breadth-First Search.
        /// </summary>
        public static List<Vector2Int> FindPath(Vector2Int start, Vector2Int end, TileType[,] grid, int width, int height)
        {
            Queue<Vector2Int> queue = new Queue<Vector2Int>();
            Dictionary<Vector2Int, Vector2Int> cameFrom = new Dictionary<Vector2Int, Vector2Int>();
            
            queue.Enqueue(start);
            cameFrom[start] = start;

            while (queue.Count > 0)
            {
                Vector2Int current = queue.Dequeue();

                if (current == end)
                {
                    return RetracePath(start, end, cameFrom);
                }

                foreach (var dir in Directions)
                {
                    Vector2Int neighbor = current + dir;

                    if (IsValidTile(neighbor, width, height) && !cameFrom.ContainsKey(neighbor))
                    {
                        // Can move through Empty or Road tiles
                        if (grid[neighbor.x, neighbor.y] == TileType.Empty || grid[neighbor.x, neighbor.y] == TileType.Road)
                        {
                            cameFrom[neighbor] = current;
                            queue.Enqueue(neighbor);
                        }
                        // If it's the target building, we found it
                        else if (neighbor == end)
                        {
                            cameFrom[neighbor] = current;
                            return RetracePath(start, end, cameFrom);
                        }
                    }
                }
            }

            return null; // No path found
        }

        private static bool IsValidTile(Vector2Int pos, int width, int height)
        {
            return pos.x >= 0 && pos.x < width && pos.y >= 0 && pos.y < height;
        }

        private static List<Vector2Int> RetracePath(Vector2Int start, Vector2Int end, Dictionary<Vector2Int, Vector2Int> cameFrom)
        {
            List<Vector2Int> path = new List<Vector2Int>();
            Vector2Int current = end;

            while (current != start)
            {
                path.Add(current);
                current = cameFrom[current];
            }
            
            path.Reverse();
            return path;
        }
    }
}
