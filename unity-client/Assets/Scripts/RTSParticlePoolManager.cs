using UnityEngine;
using System.Collections;
using System.Collections.Generic;

[System.Serializable]
public class ParticleCategory
{
    public string key;
    public GameObject prefab;
    public int poolSize = 10;
}

public class RTSParticlePoolManager : MonoBehaviour
{
    public static RTSParticlePoolManager Instance;

    public List<ParticleCategory> categories = new List<ParticleCategory>();
    private Dictionary<string, List<ParticleSystem>> pool = new Dictionary<string, List<ParticleSystem>>();

    private bool isLowPowerMode = false;

    void Awake()
    {
        Instance = this;
        InitializePool();
    }

    // 1. COMPONENT POOL STRUCTURE
    private void InitializePool()
    {
        foreach (var category in categories)
        {
            List<ParticleSystem> systems = new List<ParticleSystem>();
            for (int i = 0; i < category.poolSize; i++)
            {
                GameObject obj = Instantiate(category.prefab, transform);
                obj.SetActive(false);
                systems.Add(obj.GetComponent<ParticleSystem>());
            }
            pool.Add(category.key, systems);
        }
    }

    // 2. FX SPAWN INVOCATION
    public void SpawnCombatFX(string fxKey, Vector3 worldPosition, Color teamColor)
    {
        if (!pool.ContainsKey(fxKey)) return;

        ParticleSystem ps = GetInactiveSystem(fxKey);
        if (ps != null)
        {
            ps.gameObject.SetActive(true);
            ps.transform.position = worldPosition;

            // Update Start Color for Team Identity
            var main = ps.main;
            main.startColor = teamColor;

            // 4. LOW-POWER PROFILE SCALING
            ApplyOptimization(ps);

            ps.Play();
            StartCoroutine(RecycleRoutine(ps));
        }
    }

    private ParticleSystem GetInactiveSystem(string key)
    {
        foreach (var ps in pool[key])
        {
            if (!ps.gameObject.activeSelf) return ps;
        }
        return null;
    }

    // 3. AUTO-RECYCLING ROUTINE
    IEnumerator RecycleRoutine(ParticleSystem ps)
    {
        yield return new WaitUntil(() => !ps.IsAlive(true));
        ps.gameObject.SetActive(false);
    }

    // 4. LOW-POWER PROFILE SCALING
    public void SetLowPowerMode(bool active)
    {
        isLowPowerMode = active;
        Debug.Log($"[VFX] Particle optimization toggled: {active}");
    }

    private void ApplyOptimization(ParticleSystem ps)
    {
        var main = ps.main;
        if (isLowPowerMode)
        {
            // Reduce maxParticles by 60%
            main.maxParticles = (int)(main.maxParticles * 0.4f);
            
            // Disable sub-emitters (via emission module if necessary, or just iterate children)
            var sub = ps.subEmitters;
            sub.enabled = false;
        }
        else
        {
            // Restore defaults (Simplified, usually store original values)
            main.maxParticles = 1000;
            var sub = ps.subEmitters;
            sub.enabled = true;
        }
    }
}
创新
