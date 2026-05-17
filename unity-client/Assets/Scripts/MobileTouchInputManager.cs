using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.EnhancedTouch;
using Touch = UnityEngine.InputSystem.EnhancedTouch.Touch;

public class MobileTouchInputManager : MonoBehaviour
{
    public static MobileTouchInputManager Instance;

    [Header("Camera Zoom Settings")]
    public float zoomSpeed = 0.1f;
    public float minZoom = 4.0f;
    public float maxZoom = 12.0f;

    private bool isPinching = false;
    private float initialPinchDistance;
    private float initialZoom;

    void OnEnable()
    {
        EnhancedTouchSupport.Enable();
    }

    void OnDisable()
    {
        EnhancedTouchSupport.Disable();
    }

    void Awake()
    {
        Instance = this;
    }

    void Update()
    {
        HandleTouchInput();
    }

    private void HandleTouchInput()
    {
        var activeTouches = Touch.activeTouches;

        // 2. SINGLE FINGER: BOX SELECTION
        if (activeTouches.Count == 1 && !isPinching)
        {
            var touch = activeTouches[0];
            // Pass to RTSUnitController for selection logic
            // RTSUnitController.Instance.HandleMobileSelection(touch.screenPosition, touch.phase);
        }

        // 3. TWO FINGERS: PINCH-TO-ZOOM
        if (activeTouches.Count == 2)
        {
            isPinching = true;
            
            var touch1 = activeTouches[0];
            var touch2 = activeTouches[1];

            if (touch2.phase == TouchPhase.Began)
            {
                initialPinchDistance = Vector2.Distance(touch1.screenPosition, touch2.screenPosition);
                initialZoom = Camera.main.orthographicSize;
            }
            else if (touch1.phase == TouchPhase.Moved || touch2.phase == TouchPhase.Moved)
            {
                float currentPinchDistance = Vector2.Distance(touch1.screenPosition, touch2.screenPosition);
                
                if (initialPinchDistance > 0)
                {
                    float zoomDelta = (initialPinchDistance - currentPinchDistance) * zoomSpeed;
                    float targetZoom = initialZoom + zoomDelta;
                    
                    // Restrict camera scaling bounds
                    Camera.main.orthographicSize = Mathf.Clamp(targetZoom, minZoom, maxZoom);
                }
            }
        }
    }

    // 4. GESTURE RESET LIFECYCLE
    void LateUpdate()
    {
        if (Touch.activeTouches.Count == 0)
        {
            isPinching = false;
        }
    }

    public bool IsPinching() => isPinching;
}
创新
