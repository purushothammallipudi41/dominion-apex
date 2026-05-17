using UnityEngine;
using System.Collections.Generic;

public class RTSUnitController : MonoBehaviour
{
    public static RTSUnitController Instance;

    [Header("Selection Settings")]
    public LayerMask unitLayer;
    public LayerMask buildingLayer;
    public List<UnitController> selectedUnits = new List<UnitController>();

    private Vector3 dragStartPosition;
    private bool isDragging = false;

    [Header("UI Visuals")]
    public Texture2D selectionTexture; // Translucent green texture

    void Awake()
    {
        Instance = this;
    }

    void Update()
    {
        HandleSelection();
        HandleMovement();
    }

    // 1. GESTURE INPUT LISTENERS
    private void HandleSelection()
    {
        if (Input.GetMouseButtonDown(0))
        {
            dragStartPosition = Input.mousePosition;
            isDragging = true;
        }

        if (Input.GetMouseButtonUp(0))
        {
            SelectUnitsInBox();
            isDragging = false;
        }
    }

    // 3. RAYCAST & OVERLAP CAPTURE
    private void SelectUnitsInBox()
    {
        // Clear previous selection
        selectedUnits.Clear();
        if (BuildingUpgradeUI.Instance != null) BuildingUpgradeUI.Instance.upgradePanel.SetActive(false);

        Vector3 dragEndPosition = Input.mousePosition;
        
        // Single click detection (very small drag)
        if (Vector3.Distance(dragStartPosition, dragEndPosition) < 5.0f)
        {
            Ray ray = Camera.main.ScreenPointToRay(dragEndPosition);
            
            // Try Building Selection First
            if (Physics.Raycast(ray, out RaycastHit bHit, 100f, buildingLayer))
            {
                var building = bHit.collider.GetComponent<BuildingController>();
                if (building != null)
                {
                    BuildingUpgradeUI.Instance.ShowUpgradeWindow(building);
                    return;
                }
            }

            // Fallback to Unit Selection
            if (Physics.Raycast(ray, out RaycastHit hit, 100f, unitLayer))
            {
                var unit = hit.collider.GetComponent<UnitController>();
                if (unit != null && unit.team == "player")
                {
                    selectedUnits.Add(unit);
                    HUDManager.Instance.ShowSelection(unit.unitId);
                }
            }
            return;
        }

        // Box selection math
        Rect selectionRect = GetScreenRect(dragStartPosition, dragEndPosition);
        UnitController[] allUnits = FindObjectsOfType<UnitController>();

        foreach (var unit in allUnits)
        {
            if (unit.team == "player")
            {
                Vector3 screenPos = Camera.main.WorldToScreenPoint(unit.transform.position);
                if (selectionRect.Contains(screenPos))
                {
                    selectedUnits.Add(unit);
                }
            }
        }
        
        if (selectedUnits.Count > 0) 
            HUDManager.Instance.ShowSelection($"{selectedUnits.Count} Units Selected");
    }

    // 4. TRAVEL COMMANDS
    private void HandleMovement()
    {
        if (Input.GetMouseButtonDown(1) && selectedUnits.Count > 0)
        {
            Ray ray = Camera.main.ScreenPointToRay(Input.mousePosition);
            if (Physics.Raycast(ray, out RaycastHit hit))
            {
                Vector3 targetPos = hit.point;
                Debug.Log($"[Tactical] Issuing move command to {targetPos}");
                
                // Emit to Network
                WebSocketClient.Instance.SendMovementCommand(targetPos.x, targetPos.z);
                
                // Local visual confirmation
                foreach(var unit in selectedUnits)
                {
                    unit.MoveTo(targetPos);
                }
            }
        }
    }

    // 2. BOX RENDERING (OnGUI)
    private void OnGUI()
    {
        if (isDragging)
        {
            var rect = GetScreenRect(dragStartPosition, Input.mousePosition);
            DrawScreenRect(rect, new Color(0.2f, 1f, 0.2f, 0.25f));
            DrawScreenRectBorder(rect, 2, new Color(0.2f, 1f, 0.2f, 1f));
        }
    }

    // Helper Math
    private Rect GetScreenRect(Vector3 screenPos1, Vector3 screenPos2)
    {
        screenPos1.y = Screen.height - screenPos1.y;
        screenPos2.y = Screen.height - screenPos2.y;
        var topLeft = Vector3.Min(screenPos1, screenPos2);
        var bottomRight = Vector3.Max(screenPos1, screenPos2);
        return Rect.MinMaxRect(topLeft.x, topLeft.y, bottomRight.x, bottomRight.y);
    }

    private void DrawScreenRect(Rect rect, Color color)
    {
        GUI.color = color;
        GUI.DrawTexture(rect, Texture2D.whiteTexture);
        GUI.color = Color.white;
    }

    private void DrawScreenRectBorder(Rect rect, float thickness, Color color)
    {
        DrawScreenRect(new Rect(rect.xMin, rect.yMin, rect.width, thickness), color); // Top
        DrawScreenRect(new Rect(rect.xMin, rect.yMax - thickness, rect.width, thickness), color); // Bottom
        DrawScreenRect(new Rect(rect.xMin, rect.yMin, thickness, rect.height), color); // Left
        DrawScreenRect(new Rect(rect.xMax - thickness, rect.yMin, thickness, rect.height), color); // Right
    }
}
创新
