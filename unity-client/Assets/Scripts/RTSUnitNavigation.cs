using UnityEngine;
using UnityEngine.AI;
using System.Collections;

[RequireComponent(typeof(NavMeshAgent))]
public class RTSUnitNavigation : MonoBehaviour
{
    private NavMeshAgent agent;
    private float lastSyncTime;
    private const float SYNC_INTERVAL = 0.033f; // 30Hz

    void Start()
    {
        // 1. COMPONENT INTEGRATION
        agent = GetComponent<NavMeshAgent>();

        // 3. SEPARATION & STEERING FLOCKING: High Quality Avoidance
        agent.obstacleAvoidanceType = ObstacleAvoidanceType.HighQualityObstacleAvoidance;
        agent.avoidancePriority = Random.Range(1, 100); // Randomize priority to prevent stacking
        
        // Slight randomized offset to start times
        agent.acceleration += Random.Range(-1f, 1f);
    }

    // 2. MULTI-TARGET COORDINATE ASSIGNMENT
    public void MoveToTargetPosition(Vector3 targetWorldCoordinates)
    {
        if (agent == null) return;
        
        // Apply slight randomized offset to destination to prevent units from merging at one point
        Vector3 offset = new Vector3(Random.Range(-0.5f, 0.5f), 0, Random.Range(-0.5f, 0.5f));
        agent.SetDestination(targetWorldCoordinates + offset);
        
        Debug.Log($"[Nav] Unit {gameObject.name} marching to {targetWorldCoordinates}");
    }

    // 4. SERVER COORDINATE SYNC (30Hz)
    void FixedUpdate()
    {
        if (agent.velocity.sqrMagnitude > 0.01f)
        {
            if (Time.time - lastSyncTime >= SYNC_INTERVAL)
            {
                lastSyncTime = Time.time;
                EmitPositionToServer();
            }
        }
    }

    private void EmitPositionToServer()
    {
        if (WebSocketClient.Instance != null)
        {
            // Serialize and transmit to Backend for validation
            Vector3 pos = transform.position;
            WebSocketClient.Instance.SendMovementCommand(pos.x, pos.z);
        }
    }
}
创新
