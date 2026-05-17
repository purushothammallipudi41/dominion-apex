using System.Collections;
using UnityEngine;
using UnityEngine.AI;

namespace DominionApex.AI
{
    public enum VillagerState { Spawning, TravelingToWork, Working, ReturningToStorage, Resting }

    [RequireComponent(typeof(NavMeshAgent))]
    public class VillagerAI : MonoBehaviour
    {
        [Header("Settings")]
        [SerializeField] private float workDuration = 5f;
        [SerializeField] private float restDuration = 2f;
        [SerializeField] private GameObject payloadVisual; // e.g., log or gold bag

        private NavMeshAgent agent;
        private Animator animator;
        private Transform workTarget;
        private Transform storageTarget;
        private VillagerState currentState = VillagerState.Spawning;
        private string currentJobAnimTag = "IsWorking";

        private void Awake()
        {
            agent = GetComponent<NavMeshAgent>();
            animator = GetComponentInChildren<Animator>();
            if (payloadVisual != null) payloadVisual.SetActive(false);
        }

        public void Initialize(Transform jobSite, Transform dropOff, string jobAnimTag = "IsWorking")
        {
            workTarget = jobSite;
            storageTarget = dropOff;
            currentJobAnimTag = jobAnimTag;
            StartCoroutine(BehaviorLoop());
        }

        private IEnumerator BehaviorLoop()
        {
            while (true)
            {
                if (workTarget == null || storageTarget == null) yield break;

                switch (currentState)
                {
                    case VillagerState.Spawning:
                        currentState = VillagerState.TravelingToWork;
                        break;

                    case VillagerState.TravelingToWork:
                        yield return StartCoroutine(MoveTo(workTarget.position));
                        currentState = VillagerState.Working;
                        break;

                    case VillagerState.Working:
                        SetAnimation(currentJobAnimTag, true);
                        yield return new WaitForSeconds(workDuration);
                        SetAnimation(currentJobAnimTag, false);
                        if (payloadVisual != null) payloadVisual.SetActive(true);
                        currentState = VillagerState.ReturningToStorage;
                        break;

                    case VillagerState.ReturningToStorage:
                        yield return StartCoroutine(MoveTo(storageTarget.position));
                        if (payloadVisual != null) payloadVisual.SetActive(false);
                        currentState = VillagerState.Resting;
                        break;

                    case VillagerState.Resting:
                        SetAnimation("IsIdle", true);
                        yield return new WaitForSeconds(restDuration);
                        SetAnimation("IsIdle", false);
                        currentState = VillagerState.TravelingToWork;
                        break;
                }
                
                yield return new WaitForSeconds(0.2f);
            }
        }

        private IEnumerator MoveTo(Vector3 destination)
        {
            if (agent == null) yield break;

            agent.SetDestination(destination);
            SetAnimation("IsWalking", true);

            // Wait until agent reaches destination or is close enough
            while (agent.pathPending || agent.remainingDistance > 1.2f)
            {
                yield return new WaitForSeconds(0.5f); // Throttled check
            }

            SetAnimation("IsWalking", false);
            agent.ResetPath();
        }

        private void SetAnimation(string paramName, bool value)
        {
            if (animator != null)
            {
                // Support both direct bools and triggers
                foreach (var param in animator.parameters)
                {
                    if (param.name == paramName)
                    {
                        if (param.type == AnimatorControllerParameterType.Bool)
                            animator.SetBool(paramName, value);
                        else if (param.type == AnimatorControllerParameterType.Trigger && value)
                            animator.SetTrigger(paramName);
                        break;
                    }
                }
            }
        }
    }
}
