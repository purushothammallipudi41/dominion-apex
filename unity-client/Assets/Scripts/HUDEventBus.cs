using System;
using UnityEngine;

namespace DominionApex.UI
{
    public static class HUDEventBus
    {
        public static Action<RTSHUDData> OnResourcesChanged;
        public static Action<Vector2Int> OnCoordinatesChanged;
        public static Action<string> OnStatusMessageReceived;
        
        // Placement Events
        public static Action<Vector3Int, string> OnBuildingPlaced;
    }
}
