using UnityEngine;

namespace DominionApex.AI
{
    /// <summary>
    /// Defensive structure that detects and fires at hostile raiders.
    /// </summary>
    public class DefensiveTower : MonoBehaviour
    {
        [Header("Combat Settings")]
        public float AttackRange = 15.0f;
        public float AttackRate = 1.0f; // Attacks per second
        public float Damage = 10.0f;

        [Header("Visuals")]
        public Transform FirePoint;
        public GameObject ProjectilePrefab; // Mock or actual projectile

        private float nextAttackTime = 0f;
        private Transform currentTarget;

        private void Update()
        {
            FindTarget();

            if (currentTarget != null && Time.time >= nextAttackTime)
            {
                AttackTarget();
                nextAttackTime = Time.time + 1.0f / AttackRate;
            }
        }

        private void FindTarget()
        {
            // Only search if current target is out of range or null
            if (currentTarget != null)
            {
                if (Vector3.Distance(transform.position, currentTarget.position) > AttackRange)
                {
                    currentTarget = null;
                }
                else return;
            }

            // Find nearest hostile
            GameObject[] hostiles = GameObject.FindGameObjectsWithTag("Enemy");
            float minDistance = float.MaxValue;
            Transform nearest = null;

            foreach (var hostile in hostiles)
            {
                float dist = Vector3.Distance(transform.position, hostile.transform.position);
                if (dist < AttackRange && dist < minDistance)
                {
                    minDistance = dist;
                    nearest = hostile.transform;
                }
            }

            currentTarget = nearest;
        }

        private void AttackTarget()
        {
            Debug.Log($"[DEFENSE] Tower firing at {currentTarget.name}");
            
            // Visual trigger (e.g., spawn projectile or line renderer)
            if (FirePoint != null && ProjectilePrefab != null)
            {
                Instantiate(ProjectilePrefab, FirePoint.position, FirePoint.rotation);
            }

            // Apply damage
            EnemyRaiderAI raider = currentTarget.GetComponent<EnemyRaiderAI>();
            if (raider != null)
            {
                raider.TakeDamage(Damage);
            }
        }

        private void OnDrawGizmosSelected()
        {
            Gizmos.color = Color.red;
            Gizmos.DrawWireSphere(transform.position, AttackRange);
        }
    }
}
