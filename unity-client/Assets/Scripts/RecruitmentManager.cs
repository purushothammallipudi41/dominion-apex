using System;
using System.Collections.Generic;
using UnityEngine;

namespace DominionApex.Systems
{
    [Serializable]
    public class RecruitmentSlot
    {
        public string UnitType;
        public float RemainingTime;
        public float TotalTime;
        public bool IsActive;
    }

    /// <summary>
    /// Handles troop recruitment queues and HUD progress synchronization.
    /// </summary>
    public class RecruitmentManager : MonoBehaviour
    {
        public static RecruitmentManager Instance;

        [Header("Config")]
        public int MaxSlots = 3;
        public List<RecruitmentSlot> ActiveSlots = new List<RecruitmentSlot>();

        [Header("Events")]
        public Action<string, float> OnRecruitmentStarted;
        public Action<string> OnRecruitmentComplete;

        private void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        private void Update()
        {
            ProcessQueues();
        }

        private void ProcessQueues()
        {
            for (int i = ActiveSlots.Count - 1; i >= 0; i--)
            {
                var slot = ActiveSlots[i];
                if (!slot.IsActive) continue;

                slot.RemainingTime -= Time.deltaTime;

                if (slot.RemainingTime <= 0)
                {
                    CompleteRecruitment(i);
                }
            }
        }

        /// <summary>
        /// Starts a new recruitment task if a slot is available.
        /// </summary>
        public bool StartRecruitment(string unitType, float duration)
        {
            if (ActiveSlots.Count >= MaxSlots)
            {
                Debug.LogWarning("[MILITARY] Recruitment queue is full!");
                return false;
            }

            RecruitmentSlot newSlot = new RecruitmentSlot
            {
                UnitType = unitType,
                RemainingTime = duration,
                TotalTime = duration,
                IsActive = true
            };

            ActiveSlots.Add(newSlot);
            OnRecruitmentStarted?.Invoke(unitType, duration);
            Debug.Log($"[MILITARY] Recruiting {unitType} (ETA: {duration}s)");
            return true;
        }

        private void CompleteRecruitment(int index)
        {
            string unit = ActiveSlots[index].UnitType;
            ActiveSlots.RemoveAt(index);
            OnRecruitmentComplete?.Invoke(unit);
            Debug.Log($"[MILITARY] Recruitment Complete: {unit}");
            
            // In a real scenario, this would increment the unit count in the StateManager
        }

        [ContextMenu("Test Recruit Cavalry")]
        public void TestRecruit()
        {
            StartRecruitment("Imperial Cavalry", 60.0f);
        }
    }
}
