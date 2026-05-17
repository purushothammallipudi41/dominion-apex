using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using TMPro;

namespace DominionApex.UI
{
    [Serializable]
    public class ActionItemUI
    {
        public GameObject Root;
        public TextMeshProUGUI TaskNameText;
        public TextMeshProUGUI TimerText;
        public Slider ProgressSlider;
    }

    public class ActiveTask
    {
        public string Name;
        public float RemainingTime;
        public float TotalTime;
        public ActionItemUI UI;
    }

    /// <summary>
    /// Manages a dynamic vertical list of player tasks (marches, upgrades) on the right side of the HUD.
    /// </summary>
    public class RightSideActionDrawer : MonoBehaviour
    {
        [Header("References")]
        [SerializeField] private GameObject actionItemPrefab;
        [SerializeField] private Transform contentContainer;
        [SerializeField] private ScrollRect scrollRect;

        private List<ActiveTask> activeTasks = new List<ActiveTask>();

        private void Awake()
        {
            if (scrollRect != null)
            {
                scrollRect.vertical = false;
                scrollRect.horizontal = false;
            }
        }

        private void Update()
        {
            UpdateActiveTasks();
        }

        /// <summary>
        /// Adds a new task to the action drawer.
        /// </summary>
        /// <param name="taskName">The display name of the task.</param>
        /// <param name="durationInSeconds">The total countdown time.</param>
        public void AddTask(string taskName, float durationInSeconds)
        {
            if (actionItemPrefab == null || contentContainer == null) return;

            GameObject itemObj = Instantiate(actionItemPrefab, contentContainer);
            ActionItemUI ui = new ActionItemUI
            {
                Root = itemObj,
                TaskNameText = itemObj.transform.Find("TaskName")?.GetComponent<TextMeshProUGUI>(),
                TimerText = itemObj.transform.Find("Timer")?.GetComponent<TextMeshProUGUI>(),
                ProgressSlider = itemObj.GetComponentInChildren<Slider>()
            };

            if (ui.TaskNameText != null) ui.TaskNameText.text = taskName;

            ActiveTask newTask = new ActiveTask
            {
                Name = taskName,
                RemainingTime = durationInSeconds,
                TotalTime = durationInSeconds,
                UI = ui
            };

            activeTasks.Add(newTask);
            CheckScrollStatus();
        }

        private void UpdateActiveTasks()
        {
            for (int i = activeTasks.Count - 1; i >= 0; i--)
            {
                var task = activeTasks[i];
                task.RemainingTime -= Time.deltaTime;

                if (task.RemainingTime <= 0)
                {
                    DestroyTask(i);
                    continue;
                }

                // Update UI elements
                if (task.UI.TimerText != null)
                {
                    task.UI.TimerText.text = FormatTime(task.RemainingTime);
                }

                if (task.UI.ProgressSlider != null)
                {
                    task.UI.ProgressSlider.value = task.RemainingTime / task.TotalTime;
                }
            }
        }

        private void DestroyTask(int index)
        {
            if (activeTasks[index].UI.Root != null)
            {
                Destroy(activeTasks[index].UI.Root);
            }
            activeTasks.RemoveAt(index);
            CheckScrollStatus();
        }

        private void CheckScrollStatus()
        {
            if (scrollRect != null)
            {
                // Enable scrolling if more than 3 active tasks
                scrollRect.vertical = activeTasks.Count > 3;
            }
        }

        private string FormatTime(float seconds)
        {
            TimeSpan t = TimeSpan.FromSeconds(seconds);
            if (t.TotalHours >= 1)
                return string.Format("{0:D2}:{1:D2}:{2:D2}", t.Hours, t.Minutes, t.Seconds);
            
            return string.Format("{0:D2}:{1:D2}", t.Minutes, t.Seconds);
        }

        // Context menu for testing in the Editor
        [ContextMenu("Spawn Test Task")]
        private void SpawnTestTask()
        {
            AddTask("March to Rally Point", 120f);
        }

        [ContextMenu("Spawn Large Queue")]
        private void SpawnLargeQueue()
        {
            AddTask("Imperial Upgrade", 3600f);
            AddTask("Scout Mission", 45f);
            AddTask("Barracks Training", 300f);
            AddTask("Trade Caravan", 600f);
        }
    }
}
