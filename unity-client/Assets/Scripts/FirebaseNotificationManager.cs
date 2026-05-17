using UnityEngine;
using UnityEngine.Networking;
using System.Collections;
using System.Collections.Generic;
using Firebase;
using Firebase.Messaging;

public class FirebaseNotificationManager : MonoBehaviour
{
    public static FirebaseNotificationManager Instance;

    void Awake()
    {
        Instance = this;
        DontDestroyOnLoad(gameObject);
    }

    void Start()
    {
        // 1. FIREBASE INTERFACE SETUP
        FirebaseApp.CheckAndFixDependenciesAsync().ContinueWith(task => {
            var dependencyStatus = task.Result;
            if (dependencyStatus == DependencyStatus.Available)
            {
                InitializeFirebaseMessaging();
            }
            else
            {
                Debug.LogError($"[Firebase] Could not resolve all dependencies: {dependencyStatus}");
            }
        });
    }

    private void InitializeFirebaseMessaging()
    {
        Debug.Log("[Firebase] Initializing Cloud Messaging...");
        FirebaseMessaging.TokenReceived += OnTokenReceived;
        FirebaseMessaging.MessageReceived += OnMessageReceived;
    }

    // 2. UNIQUE REGISTRATION CAPTURE
    public void OnTokenReceived(object sender, TokenReceivedEventArgs token)
    {
        Debug.Log($"[Firebase] Registration Token Received: {token.Token}");
        // 3. BACKEND TOKENS TRANSFER
        StartCoroutine(SendTokenToBackend(token.Token));
    }

    IEnumerator SendTokenToBackend(string token)
    {
        string url = "http://localhost:3000/api/notifications/subscribe";
        var payload = new { fcmToken = token };
        string json = JsonUtility.ToJson(payload);

        using (UnityWebRequest webRequest = UnityWebRequest.PostWwwForm(url, json))
        {
            byte[] bodyRaw = System.Text.Encoding.UTF8.GetBytes(json);
            webRequest.uploadHandler = new UploadHandlerRaw(bodyRaw);
            webRequest.downloadHandler = new DownloadHandlerBuffer();
            webRequest.SetRequestHeader("Content-Type", "application/json");

            // Include JWT for User identification
            string userToken = PlayerPrefs.GetString("rts_token", "");
            webRequest.SetRequestHeader("Authorization", $"Bearer {userToken}");

            yield return webRequest.SendWebRequest();

            if (webRequest.result == UnityWebRequest.Result.Success)
            {
                Debug.Log("[Firebase] Token successfully linked to player profile.");
            }
        }
    }

    // 4. BACKGROUND DATA LISTENERS (Foreground Interception)
    public void OnMessageReceived(object sender, MessageReceivedEventArgs e)
    {
        Debug.Log("[Firebase] Incoming Message Captured.");
        
        if (e.Message.Notification != null)
        {
            string title = e.Message.Notification.Title;
            string body = e.Message.Notification.Body;

            // Display in-game HUD alert
            UnityMainThreadDispatcher.Instance().Enqueue(() => {
                DisplayInGameAlert(title, body);
            });
        }
    }

    private void DisplayInGameAlert(string title, string body)
    {
        // Example: Simple Toast or HUD Overlay
        Debug.Log($"⚠️ ALERT: {title} - {body}");
        // HUDManager.Instance.ShowAlert(title, body);
    }

    void OnDestroy()
    {
        FirebaseMessaging.TokenReceived -= OnTokenReceived;
        FirebaseMessaging.MessageReceived -= OnMessageReceived;
    }
}
创新
