using UnityEngine;
using System.Collections;
using System.Collections.Generic;

public class NetworkManager : MonoBehaviour
{
    public static NetworkManager Instance;
    
    [Header("Server Configuration")]
    public string serverUrl = "http://localhost:3000";
    public string jwtToken;

    void Awake()
    {
        if (Instance == null) Instance = this;
        else Destroy(gameObject);
        DontDestroyOnLoad(gameObject);
    }

    public void ConnectToServer(string token)
    {
        this.jwtToken = token;
        Debug.Log("[Network] Connecting to Dominion Apex Backend with token...");
        // Integration Note: Use a WebSocket library like BestHTTP or native WebSockets here
    }

    public void SendMoveCommand(float x, float y)
    {
        Debug.Log($"[Network] Sending move command to ({x}, {y})");
        // emit('move_unit', { x, y })
    }
}
创新
