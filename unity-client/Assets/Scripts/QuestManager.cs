using System;
using System.Collections.Generic;
using UnityEngine;

namespace DominionApex.Systems
{
    [Serializable]
    public class QuestObjective
    {
        public string Description;
        public int RequiredAmount;
        public int CurrentAmount;
        public bool IsCompleted => CurrentAmount >= RequiredAmount;
    }

    [Serializable]
    public class Quest
    {
        public string Title;
        public List<QuestObjective> Objectives;
        public bool IsActive;
        public bool AllObjectivesComplete()
        {
            return Objectives.TrueForAll(o => o.IsCompleted);
        }
    }

    /// <summary>
    /// Manages player quests and communicates completion status to the Tactical HUD.
    /// </summary>
    public class QuestManager : MonoBehaviour
    {
        public static QuestManager Instance;

        [Header("Active Quests")]
        public List<Quest> ActiveQuests = new List<Quest>();

        [Header("HUD Integration")]
        [Tooltip("Callback event when a quest status changes, used to update HUD badges.")]
        public Action<int> OnQuestBadgeUpdate;

        private void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        /// <summary>
        /// Updates progress for a specific objective type.
        /// </summary>
        public void UpdateObjectiveProgress(string objectiveKey, int progressIncrement)
        {
            bool statusChanged = false;

            foreach (var quest in ActiveQuests)
            {
                if (!quest.IsActive) continue;

                foreach (var objective in quest.Objectives)
                {
                    if (objective.Description.Contains(objectiveKey))
                    {
                        objective.CurrentAmount += progressIncrement;
                        statusChanged = true;
                        
                        if (objective.IsCompleted)
                        {
                            Debug.Log($"[QUEST] Objective Complete: {objective.Description}");
                        }
                    }
                }
            }

            if (statusChanged)
            {
                NotifyHUD();
            }
        }

        private void NotifyHUD()
        {
            int pendingRewards = 0;
            foreach (var quest in ActiveQuests)
            {
                if (quest.IsActive && quest.AllObjectivesComplete())
                {
                    pendingRewards++;
                }
            }

            // In a real integration, this would emit an event to the JavaScript HUD via a Bridge
            OnQuestBadgeUpdate?.Invoke(pendingRewards);
            Debug.Log($"[QUEST] HUD Badge Update: {pendingRewards} pending rewards.");
        }

        // Example trigger for debugging
        [ContextMenu("Simulate Construction Quest")]
        public void SimulateQuest()
        {
            ActiveQuests.Add(new Quest {
                Title = "Empire Expansion",
                IsActive = true,
                Objectives = new List<QuestObjective> {
                    new QuestObjective { Description = "Build 3 Lumber Mills", RequiredAmount = 3, CurrentAmount = 0 }
                }
            });
            UpdateObjectiveProgress("Lumber Mill", 1);
        }
    }
}
