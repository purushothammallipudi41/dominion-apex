using UnityEngine;

namespace DominionApex.Systems
{
    /// <summary>
    /// Implements a tactical Fog of War shroud that clears as player units explore the world.
    /// </summary>
    public class FogOfWarController : MonoBehaviour
    {
        [Header("Fog Settings")]
        public Texture2D ShroudTexture;
        public int TextureResolution = 128;
        public Color FogColor = new Color(0, 0, 0, 0.8f);
        public float RevealRadius = 5.0f;

        [Header("References")]
        public Transform PlayerBase;
        public LayerMask ExplorationLayer;

        private Color[] pixels;
        private float worldScale;

        private void Start()
        {
            InitializeShroud();
        }

        private void InitializeShroud()
        {
            ShroudTexture = new Texture2D(TextureResolution, TextureResolution, TextureFormat.RGBA32, false);
            pixels = new Color[TextureResolution * TextureResolution];

            // Fill with fog color
            for (int i = 0; i < pixels.Length; i++)
            {
                pixels[i] = FogColor;
            }

            ShroudTexture.SetPixels(pixels);
            ShroudTexture.Apply();

            // Assign to a material (Projector or World Space UI)
            Renderer rend = GetComponent<Renderer>();
            if (rend != null)
            {
                rend.material.mainTexture = ShroudTexture;
            }

            // Calculate world-to-texture scale
            worldScale = 100.0f; // Assuming 100x100 world area
        }

        private void Update()
        {
            if (PlayerBase != null)
            {
                RevealArea(PlayerBase.position, RevealRadius);
            }
        }

        /// <summary>
        /// Clears the fog at a specific world position.
        /// </summary>
        public void RevealArea(Vector3 worldPos, float radius)
        {
            int texX = (int)(((worldPos.x / worldScale) + 0.5f) * TextureResolution);
            int texY = (int)(((worldPos.z / worldScale) + 0.5f) * TextureResolution);
            int rad = (int)((radius / worldScale) * TextureResolution);

            bool changed = false;

            for (int x = texX - rad; x <= texX + rad; x++)
            {
                for (int y = texY - rad; y <= texY + rad; y++)
                {
                    if (x >= 0 && x < TextureResolution && y >= 0 && y < TextureResolution)
                    {
                        float dist = Vector2.Distance(new Vector2(x, y), new Vector2(texX, texY));
                        if (dist <= rad)
                        {
                            int index = y * TextureResolution + x;
                            float falloff = 1.0f - (dist / rad);
                            
                            // Gradually clear the fog
                            if (pixels[index].a > (1.0f - falloff))
                            {
                                pixels[index].a = Mathf.Lerp(pixels[index].a, 0, Time.deltaTime * 5.0f);
                                changed = true;
                            }
                        }
                    }
                }
            }

            if (changed)
            {
                ShroudTexture.SetPixels(pixels);
                ShroudTexture.Apply();
            }
        }
    }
}
