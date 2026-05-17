using UnityEngine;
using UnityEngine.UIElements;
using System.Collections.Generic;

public class SettingsUIController : MonoBehaviour
{
    private UIDocument uiDocument;
    private VisualElement root;

    // UI Elements
    private Slider sliderMaster;
    private Slider sliderMusic;
    private Slider sliderSFX;
    private DropdownField dropdownLanguage;

    void OnEnable()
    {
        // 1. UI DOCUMENT CACHING
        uiDocument = GetComponent<UIDocument>();
        root = uiDocument.rootVisualElement;

        sliderMaster = root.Q<Slider>("sliderMaster");
        sliderMusic = root.Q<Slider>("sliderMusic");
        sliderSFX = root.Q<Slider>("sliderSFX");
        dropdownLanguage = root.Q<DropdownField>("dropdownLanguage");

        InitializeSettings();
    }

    private void InitializeSettings()
    {
        // 2. MIXER AUDIO SLIDER BINDING
        sliderMaster?.RegisterValueChangedCallback(evt => {
            RTSAudioManager.Instance.SetMasterVolume(evt.newValue);
            SaveSetting("volume_master", evt.newValue);
        });

        sliderMusic?.RegisterValueChangedCallback(evt => {
            RTSAudioManager.Instance.SetMusicVolume(evt.newValue);
            SaveSetting("volume_music", evt.newValue);
        });

        sliderSFX?.RegisterValueChangedCallback(evt => {
            RTSAudioManager.Instance.SetSFXVolume(evt.newValue);
            SaveSetting("volume_sfx", evt.newValue);
        });

        // 3. LOCALIZATION DICTIONARY INJECTION
        dropdownLanguage?.RegisterValueChangedCallback(evt => {
            string langCode = evt.newValue;
            Debug.Log($"[Settings] Switching Language to {langCode}");
            
            // Invoke Addressable Loader to stream strings
            // AddressableAssetLoader.Instance.LoadLocalization(langCode);
            SaveSetting("rts_language", langCode);
        });
    }

    // 4. PREFERENCE COOKIE CACHING
    private void SaveSetting(string key, object value)
    {
        // Using PlayerPrefs as proxy for MobileStorage/Preferences bridge
        if (value is float f) PlayerPrefs.SetFloat(key, f);
        else if (value is string s) PlayerPrefs.SetString(key, s);
        
        PlayerPrefs.Save();
        Debug.Log($"[Settings] {key} persisted to native storage.");
    }
}
创新
