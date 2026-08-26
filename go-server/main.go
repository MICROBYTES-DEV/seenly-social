package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strings"
	"sync"

	"dencewance-go/microbyte_engine_v1"
	"github.com/gorilla/websocket"
	"github.com/joho/godotenv"
	_ "github.com/lib/pq"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true // Allow all origins for CORS
	},
}

type ClientManager struct {
	clients    map[*websocket.Conn]bool
	broadcast  chan []byte
	register   chan *websocket.Conn
	unregister chan *websocket.Conn
	mutex      sync.Mutex
}

var manager = ClientManager{
	clients:    make(map[*websocket.Conn]bool),
	broadcast:  make(chan []byte),
	register:   make(chan *websocket.Conn),
	unregister: make(chan *websocket.Conn),
}

var chatManager = ClientManager{
	clients:    make(map[*websocket.Conn]bool),
	broadcast:  make(chan []byte),
	register:   make(chan *websocket.Conn),
	unregister: make(chan *websocket.Conn),
}

func (manager *ClientManager) start() {
	for {
		select {
		case conn := <-manager.register:
			manager.mutex.Lock()
			manager.clients[conn] = true
			manager.mutex.Unlock()
			log.Println("Client connected. Total:", len(manager.clients))
		case conn := <-manager.unregister:
			manager.mutex.Lock()
			if _, ok := manager.clients[conn]; ok {
				delete(manager.clients, conn)
				conn.Close()
			}
			manager.mutex.Unlock()
			log.Println("Client disconnected. Total:", len(manager.clients))
		case message := <-manager.broadcast:
			manager.mutex.Lock()
			for conn := range manager.clients {
				err := conn.WriteMessage(websocket.TextMessage, message)
				if err != nil {
					log.Printf("Error writing to client: %v", err)
					conn.Close()
					delete(manager.clients, conn)
				}
			}
			manager.mutex.Unlock()
		}
	}
}

func main() {
	_ = godotenv.Load("../server/.env")

	// Initialize Database
	ConnectPostgres()
	
	// Initialize Storage
	InitS3()

	// Initialize Microbyte Engine v1
	microbyte_engine_v1.InitEngine(DB)

	// API Routes
	go manager.start()
	go chatManager.start()

	http.HandleFunc("/ws/reels", handleReelsWebSocket)
	http.HandleFunc("/ws/chat", handleChatWebSocket)
	http.HandleFunc("/ws/atoms", handleAtomsWebSocket)
	http.HandleFunc("/internal/broadcast", handleInternalBroadcast)

	// New Native API Routes
	http.HandleFunc("/api/upload/presign", handleApiPresign)
	http.HandleFunc("/api/upload", handleApiUpload)
	http.HandleFunc("/api/video/merge-audio", handleMergeVideoAudio)
	http.HandleFunc("/api/reels", handleApiReels)
	http.HandleFunc("/api/news", handleApiNews)
	http.HandleFunc("/api/interactions/like", handleApiLike)

	// Microbyte Engine Routes
	http.HandleFunc("/api/feed/godmode", microbyte_engine_v1.HandleFeedInjector)
	http.HandleFunc("/api/telemetry", microbyte_engine_v1.HandleTelemetry)
	http.HandleFunc("/api/godmode/analytics", microbyte_engine_v1.HandleGodModeAnalytics)

	// Push Notification Routes
	http.HandleFunc("/api/push/subscribe", handlePushSubscribe)
	http.HandleFunc("/api/push/vapid", handleVapidPublicKey)

	http.HandleFunc("/api/users/", func(w http.ResponseWriter, r *http.Request) {
		// Basic routing for /api/users/:id/follow
		if strings.HasSuffix(r.URL.Path, "/follow") {
			handleApiFollow(w, r)
			return
		}
		http.NotFound(w, r)
	})

	// Cloud hosts like Render inject the PORT environment variable
	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	log.Printf("🚀 Golang WebSocket relay server running on port %s", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}

func handleReelsWebSocket(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("Error upgrading to websocket:", err)
		return
	}
	manager.register <- conn

	// Fetch initial reels natively from Supabase
	supabaseUrl := os.Getenv("VITE_SUPABASE_URL")
	supabaseKey := os.Getenv("VITE_SUPABASE_ANON_KEY")

	if supabaseUrl != "" && supabaseKey != "" {
		req, _ := http.NewRequest("GET", supabaseUrl+"/rest/v1/collections?select=document&collection_name=eq.reels&order=created_at.desc&limit=100", nil)
		req.Header.Add("apikey", supabaseKey)
		req.Header.Add("Authorization", "Bearer "+supabaseKey)

		client := &http.Client{}
		resp, err := client.Do(req)

		if err == nil && resp.StatusCode == 200 {
			var result []map[string]interface{}
			if err := json.NewDecoder(resp.Body).Decode(&result); err == nil {
				var reels []interface{}
				for _, row := range result {
					reels = append(reels, row["document"])
				}

				payload, _ := json.Marshal(map[string]interface{}{
					"type": "initial_reels",
					"data": reels,
				})
				conn.WriteMessage(websocket.TextMessage, payload)
			}
		}
		if resp != nil {
			resp.Body.Close()
		}
	}

	// Keep connection alive
	for {
		_, _, err := conn.ReadMessage()
		if err != nil {
			manager.unregister <- conn
			break
		}
	}
}

var chatUserMap = make(map[*websocket.Conn]string) // conn -> userId
var chatConnMap = make(map[string]*websocket.Conn) // userId -> conn (reverse lookup)
var chatUserMutex sync.Mutex

// sendToUser sends a message to a specific user by their userId
func sendToUser(targetId string, message []byte) bool {
	chatUserMutex.Lock()
	targetConn, ok := chatConnMap[targetId]
	chatUserMutex.Unlock()
	if !ok {
		log.Printf("Target user %s not found online, cannot deliver message", targetId)
		return false
	}
	err := targetConn.WriteMessage(websocket.TextMessage, message)
	if err != nil {
		log.Printf("Error sending to user %s: %v", targetId, err)
		return false
	}
	log.Printf("Successfully delivered message to user %s", targetId)
	return true
}

func handleChatWebSocket(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("Error upgrading to chat websocket:", err)
		return
	}
	chatManager.register <- conn

	// Keep connection alive and relay messages
	for {
		_, message, err := conn.ReadMessage()
		if err != nil {
			chatManager.unregister <- conn

			// Broadcast offline status
			chatUserMutex.Lock()
			if userId, ok := chatUserMap[conn]; ok {
				delete(chatUserMap, conn)
				delete(chatConnMap, userId)
				chatUserMutex.Unlock()
				offlineMsg := `{"type":"presence","userId":"` + userId + `","status":"offline"}`
				chatManager.broadcast <- []byte(offlineMsg)
			} else {
				chatUserMutex.Unlock()
			}
			break
		}

		// Parse message
		var msgData map[string]interface{}
		if err := json.Unmarshal(message, &msgData); err != nil {
			chatManager.broadcast <- message
			continue
		}

		msgType, _ := msgData["type"].(string)

		// Handle identify for presence tracking
		if msgType == "identify" {
			if userId, ok := msgData["sender_id"].(string); ok {
				chatUserMutex.Lock()
				if oldConn, exists := chatConnMap[userId]; exists && oldConn != conn {
					delete(chatUserMap, oldConn)
				}
				chatUserMap[conn] = userId
				chatConnMap[userId] = conn
				chatUserMutex.Unlock()

				onlineMsg := `{"type":"presence","userId":"` + userId + `","status":"online"}`
				chatManager.broadcast <- []byte(onlineMsg)

				chatUserMutex.Lock()
				var onlineUsers []string
				for _, uid := range chatUserMap {
					onlineUsers = append(onlineUsers, uid)
				}
				chatUserMutex.Unlock()

				onlineUsersJSON, _ := json.Marshal(onlineUsers)
				syncMsg := `{"type":"presence_sync","users":` + string(onlineUsersJSON) + `}`
				conn.WriteMessage(websocket.TextMessage, []byte(syncMsg))
			}
			continue
		}

		// WebRTC signaling: targeted delivery to specific user
		if msgType == "call_offer" || msgType == "call_answer" || msgType == "ice_candidate" || msgType == "call_end" {
			targetId, _ := msgData["target_id"].(string)
			senderId, _ := msgData["sender_id"].(string)
			if targetId != "" {
				log.Printf("WebRTC [%s] from %s -> %s", msgType, senderId, targetId)
				sendToUser(targetId, message)
			} else {
				log.Printf("WebRTC [%s] missing target_id, broadcasting", msgType)
				chatManager.broadcast <- message
			}
			continue
		}

		// All other messages: broadcast to everyone
		chatManager.broadcast <- message

		// Trigger Phone Push Notifications for chat messages
		if msgType == "new_message" {
			go func() {
				payloadData, _ := msgData["payload"].(map[string]interface{})
				if payloadData == nil {
					payloadData = msgData
				}
				senderName, _ := payloadData["sender_name"].(string)
				if senderName == "" {
					senderName = "Someone"
				}
				content, _ := payloadData["content"].(string)
				if content == "" {
					content = "Sent you a message"
				}
				chatId, _ := payloadData["chat_id"].(string)
				// Find all participants of the chat except the sender
				senderId, _ := payloadData["sender_id"].(string)
				
				// Send push to all connected users except sender
				chatUserMutex.Lock()
				for _, uid := range chatUserMap {
					if uid != senderId {
						SendPushToUser(uid, "💬 "+senderName, content, chatId)
					}
				}
				chatUserMutex.Unlock()
			}()
		}
	}
}

func handleApiMusicDelete(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodDelete {
		handleDeleteMusic(w, r)
	}
}

func handleApiReels(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodGet {
		// Existing GET logic
		if DB == nil {
			http.Error(w, "Database not connected", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-cache, no-store, must-revalidate, private")

		rows, err := DB.Query("SELECT document FROM collections WHERE collection_name = 'reels' ORDER BY created_at DESC LIMIT 100")
		if err != nil {
			log.Printf("DB Query error: %v", err)
			http.Error(w, "Failed to query database", http.StatusInternalServerError)
			return
		}
		defer rows.Close()

		var reels []map[string]interface{}
		for rows.Next() {
			var docBytes []byte
			if err := rows.Scan(&docBytes); err != nil {
				log.Printf("Row scan error: %v", err)
				continue
			}

			var reel map[string]interface{}
			if err := json.Unmarshal(docBytes, &reel); err == nil {
				reels = append(reels, reel)
			}
		}

		response := map[string]interface{}{
			"data": reels,
		}

		json.NewEncoder(w).Encode(response)
	} else if r.Method == http.MethodPost || r.Method == http.MethodOptions {
		handlePostReels(w, r)
	} else {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
	}
}

func handleInternalBroadcast(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var newReel map[string]interface{}
	err := json.NewDecoder(r.Body).Decode(&newReel)
	if err != nil {
		http.Error(w, "Invalid JSON body", http.StatusBadRequest)
		return
	}

	payload, _ := json.Marshal(map[string]interface{}{
		"type": "new_reel",
		"data": newReel,
	})

	manager.broadcast <- payload
	w.WriteHeader(http.StatusOK)
	w.Write([]byte("Broadcast successful"))
}
