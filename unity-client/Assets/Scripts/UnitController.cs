using UnityEngine;
using UnityEngine.AI;

public class UnitController : MonoBehaviour
{
    public NavMeshAgent agent;
    public string unitId;
    public string team;

    void Start()
    {
        if (agent == null) agent = GetComponent<NavMeshAgent>();
    }

    public void MoveTo(Vector3 targetPosition)
    {
        agent.SetDestination(targetPosition);
        Debug.Log($"[Military] Unit {unitId} marching to {targetPosition}");
    }
    
    // Logic to sync with backend position updates
    public void SyncPosition(float x, float y)
    {
        transform.position = new Vector3(x, 0, y);
    }
}
创新
