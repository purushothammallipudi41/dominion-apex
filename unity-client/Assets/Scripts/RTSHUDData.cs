using UnityEngine;

namespace DominionApex.UI
{
    [CreateAssetMenu(fileName = "NewHUDData", menuName = "RTS/HUD Data")]
    public class RTSHUDData : ScriptableObject
    {
        [Header("Resources")]
        public int timber;
        public int gold;
        public int food;

        [Header("State")]
        public string stateStatus = "Peaceful";

        [Header("Coordinates")]
        public Vector2Int currentCoordinates;

        public void UpdateResources(int t, int g, int f)
        {
            timber = t;
            gold = g;
            food = f;
            HUDEventBus.OnResourcesChanged?.Invoke(this);
        }

        public void UpdateCoordinates(Vector2Int coords)
        {
            currentCoordinates = coords;
            HUDEventBus.OnCoordinatesChanged?.Invoke(coords);
        }
    }
}
