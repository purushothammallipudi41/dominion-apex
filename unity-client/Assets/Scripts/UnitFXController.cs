using UnityEngine;

public class UnitFXController : MonoBehaviour
{
    [Header("Particle Systems")]
    public ParticleSystem marchDust;
    public ParticleSystem combatFlash;
    public ParticleSystem deathExplosion;

    private RTSUnitNavigation nav;
    private bool isMoving = false;

    void Start()
    {
        nav = GetComponent<RTSUnitNavigation>();
        
        // Ensure loops are configured
        if (marchDust) {
            var main = marchDust.main;
            main.loop = true;
        }
    }

    void Update()
    {
        HandleMarchFX();
    }

    // 1. TACTICAL MARCH DUST
    private void HandleMarchFX()
    {
        if (nav == null || marchDust == null) return;

        // Check if unit is moving via NavMeshAgent velocity
        bool currentlyMoving = nav.GetComponent<UnityEngine.AI.NavMeshAgent>().velocity.sqrMagnitude > 0.1f;

        if (currentlyMoving && !isMoving)
        {
            marchDust.Play();
            isMoving = true;
        }
        else if (!currentlyMoving && isMoving)
        {
            marchDust.Stop();
            isMoving = false;
        }
    }

    // 2. COMBAT FEEDBACK
    public void PlayCombatFlash()
    {
        if (combatFlash)
        {
            combatFlash.Emit(10);
            Debug.Log("[FX] Combat flash triggered.");
        }
    }

    // 3. FINAL SACRIFICE FX
    public void PlayDeathFX()
    {
        if (deathExplosion)
        {
            Instantiate(deathExplosion, transform.position, Quaternion.identity);
            Debug.Log("[FX] Unit destroyed. Playing explosion.");
        }
    }
}
创新
