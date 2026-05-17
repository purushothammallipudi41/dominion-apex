using System.Collections;
using UnityEngine;
using UnityEngine.AI;

namespace DominionApex.AI
{
    /// <summary>
    /// Hostile AI that spawns and raids player resource nodes.
    /// </summary>
    [RequireComponent(typeof(NavMeshAgent))]
    public class EnemyRaiderAI : MonoBehaviour
    {
        public enum RaiderState { Marching, Raiding, Returning, Combat }
        public RaiderState CurrentState = RaiderState.Marching;

        [Header("Targeting")]
        public Transform CurrentTarget;
        public float RaidDistance = 3.0f;
        public float RaidDuration = 10.0f;

        [Header("Stats")]
        public float Health = 50.0f;
        public float AttackPower = 5.0f;

        private NavMeshAgent agent;
        private float raidTimer = 0f;

        private void Start()
        {
            agent = GetComponent<NavMeshAgent>();
            FindNewTarget();
        }

        private void Update()
        {
            switch (CurrentState)
            {
                case RaiderState.Marching:
                    HandleMarching();
                    break;
                case RaiderState.Raiding:
                    HandleRaiding();
                    break;
                case RaiderState.Combat:
                    // Combat logic managed by DefensiveTower or combat system
                    break;
            }
        }

        private void HandleMarching()
        {
            if (CurrentTarget == null)
            {
                FindNewTarget();
                return;
            }

            agent.SetDestination(CurrentTarget.position);

            if (Vector3.Distance(transform.position, CurrentTarget.position) < RaidDistance)
            {
                CurrentState = RaiderState.Raiding;
                raidTimer = RaidDuration;
                Debug.Log($"[RAIDER] Commencing raid on {CurrentTarget.name}");
            }
        }

        private void HandleRaiding()
        {
            raidTimer -= Time.deltaTime;
            
            // Visual feedback (shaking target or particles) could be triggered here
            
            if (raidTimer <= 0)
            {
                Debug.Log("[RAIDER] Raid complete. Returning to shadows.");
                CurrentState = RaiderState.Returning;
                Destroy(gameObject, 2.0f); // Mock retreat
            }
        }

        private void FindNewTarget()
        {
            // In a real scenario, this would query the TownAmbientLifeManager for structure positions
            GameObject[] structures = GameObject.FindGameObjectsWithTag("ResourceStructure");
            if (structures.Length > 0)
            {
                CurrentTarget = structures[Random.Range(0, structures.Length)].transform;
            }
        }

        public void TakeDamage(float amount)
        {
            Health -= amount;
            if (Health <= 0)
            {
                Debug.Log("[RAIDER] Defeated!");
                Destroy(gameObject);
            }
        }
    }
}
