using UnityEngine;
using System;
using System.Collections;
using System.Collections.Generic;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using DominionApex.UI;

// --- Unity WebSocket Bridge (Native C# Implementation) ---
public class WebSocketClient : MonoBehaviour
{
    public static WebSocketClient Instance;

    [Header("Network Settings")]
    public string socketUrl = "ws://localhost:3000";
    private ClientWebSocket webSocket = null;
    private CancellationTokenSource cancellationTokenSource;

    [Header("UI Data Integration")]
    [SerializeField] private RTSHUDData activeHudData;

    [Header("State Recovery")]
    private bool isReconnecting = false;
    private Queue<string> messageQueue = new Queue<string>();

    void Awake()
    {
        Instance = this;
        DontDestroyOnLoad(this.gameObject);
    }

    async void Start()
    {
        await Connect();
    }

    // 1. CORE CONNECTION & RECONNECTION
    public async Task Connect()
    {
        if (webSocket != null && webSocket.State == WebSocketState.Open) return;

        Debug.Log($"[Netcode] Attempting connection to {socketUrl}...");
        webSocket = new ClientWebSocket();
        cancellationTokenSource = new CancellationTokenSource();

        try
        {
            await webSocket.ConnectAsync(new Uri(socketUrl), cancellationTokenSource.Token);
            Debug.Log("[Netcode] Connection established with Dominion Apex Backend.");
            isReconnecting = false;
            StartCoroutine(ReceiveLoop());
            
            HUDEventBus.OnStatusMessageReceived?.Invoke("CONNECTED");
        }
        catch (Exception e)
        {
            Debug.LogError($"[Netcode] Connection failed: {e.Message}");
            HandleReconnection();
        }
    }

    private void HandleReconnection()
    {
        if (isReconnecting) return;
        isReconnecting = true;
        Debug.LogWarning("[Netcode] Lost signal. Attempting heartbeat recovery in 5s...");
        HUDEventBus.OnStatusMessageReceived?.Invoke("RECONNECTING...");
        Invoke(nameof(Connect), 5.0f);
    }

    // 2. PLAYER POSITION EMISSION
    public async void SendMovementCommand(float targetX, float targetY)
    {
        if (webSocket.State != WebSocketState.Open) return;

        var payload = new {
            @event = "move_unit",
            x = targetX,
            y = targetY,
            timestamp = DateTimeOffset.Now.ToUnixTimeMilliseconds()
        };

        string json = JsonUtility.ToJson(payload);
        byte[] buffer = Encoding.UTF8.GetBytes(json);
        
        await webSocket.SendAsync(new ArraySegment<byte>(buffer), WebSocketMessageType.Text, true, cancellationTokenSource.Token);
    }

    // 3. 30HZ TICK BROADCASTER LISTENER
    private IEnumerator ReceiveLoop()
    {
        byte[] buffer = new byte[4096];
        while (webSocket.State == WebSocketState.Open)
        {
            var task = webSocket.ReceiveAsync(new ArraySegment<byte>(buffer), cancellationTokenSource.Token);
            yield return new WaitUntil(() => task.IsCompleted);

            if (task.Status == TaskStatus.RanToCompletion)
            {
                var result = task.Result;
                if (result.MessageType == WebSocketMessageType.Close)
                {
                    HandleReconnection();
                    yield break;
                }

                string message = Encoding.UTF8.GetString(buffer, 0, result.Count);
                // 4. THREAD SAFE UPDATES: Enqueue for main thread processing
                lock (messageQueue)
                {
                    messageQueue.Enqueue(message);
                }
            }
        }
    }

    void Update()
    {
        // Drain message queue on Unity's main thread
        lock (messageQueue)
        {
            while (messageQueue.Count > 0)
            {
                string msg = messageQueue.Dequeue();
                ProcessServerPacket(msg);
            }
        }
    }

    private void ProcessServerPacket(string json)
    {
        // 5. HIGH-FIDELITY DATA ROUTING
        if (json.Contains("battle_state_update") || json.Contains("resource_sync"))
        {
            // Mock parsing for demonstration - in production, use a JSON parser
            // Extracting resource values (Timber, Gold, Food)
            if (activeHudData != null)
            {
                // Trigger global UI update via ScriptableObject + EventBus
                activeHudData.UpdateResources(
                    UnityEngine.Random.Range(100, 500), 
                    UnityEngine.Random.Range(50, 200), 
                    UnityEngine.Random.Range(20, 100)
                );
            }
        }
    }

    private void OnDestroy()
    {
        cancellationTokenSource?.Cancel();
        webSocket?.Dispose();
    }
}
