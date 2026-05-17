using UnityEngine;

public class NetworkUnitAnimator : MonoBehaviour
{
    private Animator animator;
    private SpriteRenderer spriteRenderer;
    private Vector3 lastPosition;
    private float velocity;

    void Start()
    {
        // 1. ANIMATOR INITIALIZATION
        animator = GetComponent<Animator>();
        spriteRenderer = GetComponent<SpriteRenderer>();
        lastPosition = transform.position;
    }

    void Update()
    {
        HandleMovementAnimation();
    }

    // 2. DELTA VELOCITY EVALUATION
    private void HandleMovementAnimation()
    {
        Vector3 currentPos = transform.position;
        Vector3 movementDelta = currentPos - lastPosition;
        velocity = movementDelta.magnitude / Time.deltaTime;

        if (animator != null)
        {
            // Trigger move state if velocity is significant
            bool isMoving = velocity > 0.05f;
            animator.SetBool("IsMoving", isMoving);
        }

        // 3. FLIP VECTOR LOGIC
        if (spriteRenderer != null && movementDelta.x != 0)
        {
            // Flip sprite based on horizontal direction
            spriteRenderer.flipX = movementDelta.x < 0;
        }

        lastPosition = currentPos;
    }

    // 4. SERVER COMBAT TRIGGER LOBBY
    public void TriggerNetworkAttack(Vector3 targetCombatCoordinates)
    {
        if (animator == null) return;

        // Calculate direction to target for facing
        Vector3 direction = targetCombatCoordinates - transform.position;
        if (spriteRenderer != null)
        {
            spriteRenderer.flipX = direction.x < 0;
        }

        // Execute localized attack animation immediately
        animator.SetTrigger("Attack");
        Debug.Log($"[Animation] Unit {gameObject.name} attacking target at {targetCombatCoordinates}");
    }
}
创新
