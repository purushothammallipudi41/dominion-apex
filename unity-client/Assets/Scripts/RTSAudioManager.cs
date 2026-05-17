using UnityEngine;
using UnityEngine.Audio;
using System.Collections;
using System.Collections.Generic;

public class RTSAudioManager : MonoBehaviour
{
    public static RTSAudioManager Instance;

    [Header("Pool Settings")]
    public int poolSize = 32;
    private List<AudioSource> audioSourcePool = new List<AudioSource>();

    [Header("Mixer Settings")]
    public AudioMixer mainMixer;

    void Awake()
    {
        if (Instance == null) Instance = this;
        else Destroy(gameObject);
        
        // 1. AUDIO SOURCES POOLING: Pre-allocate 32 sources
        for (int i = 0; i < poolSize; i++)
        {
            AudioSource source = gameObject.AddComponent<AudioSource>();
            source.playOnAwake = false;
            source.spatialBlend = 1.0f; // Default to 3D
            audioSourcePool.Add(source);
        }
    }

    // 2. SPATIAL PLAYBACK ALLOCATION
    public void PlaySpatialSFX(AudioClip clip, Vector3 spawnPosition, bool is3D = true, float volume = 1.0f)
    {
        AudioSource source = GetInactiveSource();
        if (source != null)
        {
            source.clip = clip;
            source.transform.position = spawnPosition;
            source.spatialBlend = is3D ? 1.0f : 0.0f;
            source.volume = volume;
            source.Play();

            // 3. AUDIO SOURCE RECYCLING
            StartCoroutine(RecycleSource(source));
        }
    }

    private AudioSource GetInactiveSource()
    {
        foreach (var source in audioSourcePool)
        {
            if (!source.isPlaying) return source;
        }
        return null; // All sources busy
    }

    IEnumerator RecycleSource(AudioSource source)
    {
        yield return new WaitUntil(() => !source.isPlaying);
        source.clip = null;
        // Source is now available again via GetInactiveSource()
    }

    // 4. UI GAIN ENGINE BINDING
    public void SetMasterVolume(float value)
    {
        // Parameter must be exposed in Unity AudioMixer as 'MasterVol'
        mainMixer.SetFloat("MasterVol", Mathf.Log10(value) * 20);
    }

    public void SetMusicVolume(float value)
    {
        mainMixer.SetFloat("MusicVol", Mathf.Log10(value) * 20);
    }

    public void SetSFXVolume(float value)
    {
        mainMixer.SetFloat("SFXVol", Mathf.Log10(value) * 20);
    }
}
创新
