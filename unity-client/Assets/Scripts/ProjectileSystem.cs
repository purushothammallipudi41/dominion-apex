using UnityEngine;

namespace DominionApex.Systems
{
    /// <summary>
    /// Handles visual projectiles with animated trails for towers and military units.
    /// </summary>
    public class ProjectileSystem : MonoBehaviour
    {
        public float Speed = 20.0f;
        public float Damage = 10.0f;
        public GameObject ImpactEffect;

        private Transform target;

        public void Seek(Transform targetTransform)
        {
            target = targetTransform;
        }

        private void Update()
        {
            if (target == null)
            {
                Destroy(gameObject);
                return;
            }

            Vector3 dir = target.position - transform.position;
            float distanceThisFrame = Speed * Time.deltaTime;

            if (dir.magnitude <= distanceThisFrame)
            {
                HitTarget();
                return;
            }

            transform.Translate(dir.normalized * distanceThisFrame, Space.World);
            transform.LookAt(target);
        }

        private void HitTarget()
        {
            if (ImpactEffect != null)
            {
                Instantiate(ImpactEffect, transform.position, transform.rotation);
            }

            // Apply Damage to Raider AI if applicable
            var raider = target.GetComponent<AI.EnemyRaiderAI>();
            if (raider != null)
            {
                raider.TakeDamage(Damage);
                
                // Trigger Floating Combat Text
                if (FloatingCombatText.Instance != null)
                {
                    FloatingCombatText.Instance.ShowText(target.position + Vector3.up * 2, $"-{Damage} HP", Color.red);
                }
            }

            Destroy(gameObject);
        }
    }
}
