using UnityEngine;
using UnityEngine.InputSystem;
using DominionApex.UI;
using DominionApex.Logic;

namespace DominionApex.Gameplay
{
    public class GhostPlacementManager : MonoBehaviour
    {
        [Header("Configuration")]
        [SerializeField] private LayerMask terrainLayer;
        [SerializeField] private LayerMask obstacleLayer;
        [SerializeField] private Color validColor = new Color(0, 1, 0, 0.5f);
        [SerializeField] private Color blockedColor = new Color(1, 0, 0, 0.5f);

        private GameObject currentGhost;
        private Material ghostMaterial;
        private bool isPlacing = false;
        private Camera mainCam;

        private void Start()
        {
            mainCam = Camera.main;
        }

        /// <summary>
        /// Public entry point to start the placement of a specific building.
        /// Call this from UI buttons.
        /// </summary>
        public void StartPlacement(GameObject ghostPrefab)
        {
            if (isPlacing) CancelPlacement();

            currentGhost = Instantiate(ghostPrefab);
            
            // Assuming the prefab has a renderer we can tint
            var renderer = currentGhost.GetComponentInChildren<Renderer>();
            if (renderer != null)
            {
                ghostMaterial = renderer.material; // Note: Creates an instance
            }

            isPlacing = true;
        }

        private void Update()
        {
            if (!isPlacing || currentGhost == null) return;

            HandleInput();
        }

        private void HandleInput()
        {
            // Unity 6 / New Input System check
            if (Touchscreen.current == null && Mouse.current == null) return;

            Vector2 screenPos = Vector2.zero;
            bool isPressing = false;
            bool releasedThisFrame = false;

            if (Touchscreen.current != null && Touchscreen.current.primaryTouch.press.isPressed)
            {
                screenPos = Touchscreen.current.primaryTouch.position.ReadValue();
                isPressing = true;
            }
            else if (Mouse.current != null)
            {
                screenPos = Mouse.current.position.ReadValue();
                isPressing = Mouse.current.leftButton.isPressed;
                releasedThisFrame = Mouse.current.leftButton.wasReleasedThisFrame;
            }

            // Also check touch release
            if (Touchscreen.current != null && Touchscreen.current.primaryTouch.press.wasReleasedThisFrame)
            {
                releasedThisFrame = true;
            }

            if (isPressing || releasedThisFrame)
            {
                UpdateGhostPosition(screenPos);
                bool isValid = ValidatePlacement();

                if (releasedThisFrame)
                {
                    if (isValid) ConfirmPlacement();
                    else CancelPlacement();
                }
            }
        }

        private void UpdateGhostPosition(Vector2 screenPos)
        {
            Ray ray = mainCam.ScreenPointToRay(screenPos);
            if (Physics.Raycast(ray, out RaycastHit hit, 1000f, terrainLayer))
            {
                Vector3 snappedPos = GridUtility.SnapToGrid(hit.point);
                currentGhost.transform.position = snappedPos;
            }
        }

        private bool ValidatePlacement()
        {
            // Check for overlaps using a Box overlap based on the ghost's bounds
            // Using a slightly smaller box to avoid edge cases with neighbors
            Collider[] obstacles = Physics.OverlapBox(
                currentGhost.transform.position + Vector3.up * 0.5f, 
                new Vector3(0.45f, 0.45f, 0.45f), 
                Quaternion.identity, 
                obstacleLayer
            );

            bool isBlocked = obstacles.Length > 0;
            
            // Update Visual Feedback
            if (ghostMaterial != null)
            {
                ghostMaterial.color = isBlocked ? blockedColor : validColor;
            }

            return !isBlocked;
        }

        private void ConfirmPlacement()
        {
            Vector3Int gridCoords = GridUtility.WorldToGridCoords(currentGhost.transform.position);
            
            Debug.Log($"[Placement] Confirmed at {gridCoords}");
            HUDEventBus.OnBuildingPlaced?.Invoke(gridCoords);
            
            Cleanup();
        }

        private void CancelPlacement()
        {
            Debug.Log("[Placement] Cancelled or Blocked");
            Cleanup();
        }

        private void Cleanup()
        {
            if (currentGhost != null) Destroy(currentGhost);
            currentGhost = null;
            ghostMaterial = null;
            isPlacing = false;
        }
    }
}
