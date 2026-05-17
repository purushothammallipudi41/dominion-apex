using System;
using UnityEngine;

namespace DominionApex.Logic
{
    [Serializable]
    public class BuildingTierVisuals
    {
        public int requiredLevel;
        
        [Tooltip("Path to the prefab in a 'Resources' folder. e.g., 'Buildings/Barracks_Lvl2'")]
        public string resourcePath;
        
        [Tooltip("Optional particle system for upgrade effects.")]
        public ParticleSystem constructionEffect;

        // Note: For projects with Addressables installed, 
        // you would use: public AssetReference prefabReference;
    }
}
