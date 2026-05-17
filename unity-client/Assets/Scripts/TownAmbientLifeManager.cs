using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using DominionApex.UI;

namespace DominionApex.AI
{
    public class TownAmbientLifeManager : MonoBehaviour
    {
        [Header("Prefabs")]
        [SerializeField] private GameObject villagerPrefab;

        [Header("Settlement Anchors")]
        [SerializeField] private Transform townCenterTransform;
        [SerializeField] private Transform storageDropOff;

        [Header("Scan Settings")]
        [SerializeField] private float scanInterval = 5f;
        [SerializeField] private List<string> workableStructureNames = new List<string> { "Lumber Mill", "Gold Mine", "Farm" };

        private Dictionary<GameObject, VillagerAI> jobRegistry = new Dictionary<GameObject, VillagerAI>();

        private void Start()
        {
            StartCoroutine(TownScanCoroutine());
        }

        private IEnumerator TownScanCoroutine()
        {
            while (true)
            {
                ScanTownForActiveJobs();
                yield return new WaitForSeconds(scanInterval);
            }
        }

        private void ScanTownForActiveJobs()
        {
            // Find all potential job sites
            // In a real project, structures would likely have a specific 'IWorkable' component
            GameObject[] allObjects = GameObject.FindObjectsOfType<GameObject>();
            
            foreach (var obj in allObjects)
            {
                if (workableStructureNames.Contains(obj.name) && !jobRegistry.ContainsKey(obj))
                {
                    // Check if the structure is "Active" (not under construction)
                    // This mock assumes if it has a collider and is in the world, it's active
                    if (obj.activeInHierarchy)
                    {
                        SpawnAndAssignWorker(obj);
                    }
                }
            }

            // Cleanup: If a structure is destroyed, remove its registry entry
            List<GameObject> toRemove = new List<GameObject>();
            foreach (var entry in jobRegistry)
            {
                if (entry.Key == null) toRemove.Add(entry.Key);
            }
            foreach (var key in toRemove) jobRegistry.Remove(key);
        }

        private void SpawnAndAssignWorker(GameObject jobSite)
        {
            if (villagerPrefab == null || townCenterTransform == null) return;

            GameObject npc = Instantiate(villagerPrefab, townCenterTransform.position, Quaternion.identity);
            npc.name = $"Worker_{jobSite.name}";
            VillagerAI ai = npc.GetComponent<VillagerAI>();
            
            if (ai != null)
            {
                Transform dropOff = (storageDropOff != null) ? storageDropOff : townCenterTransform;
                
                // Determine animation tag based on structure name
                string animTag = "IsWorking";
                if (jobSite.name.Contains("Lumber")) animTag = "Chopping_Wood";
                else if (jobSite.name.Contains("Mine")) animTag = "Mining";
                else if (jobSite.name.Contains("Farm")) animTag = "Farming";

                ai.Initialize(jobSite.transform, dropOff, animTag);
                jobRegistry.Add(jobSite, ai);
                
                Debug.Log($"[AmbientLife] Assigned worker to {jobSite.name} with animation: {animTag}");
            }
        }
    }
}
