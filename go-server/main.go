package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"sync"
	"time"

	"github.com/gorilla/websocket"
	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true // Allow all origins for CORS
	},
}

// ClientManager maintains active websocket connections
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

var client *mongo.Client
var reelsCollection *mongo.Collection

func main() {
	// Load .env from the Node.js server directory
	err := godotenv.Load("../server/.env")
	if err != nil {
		log.Println("Warning: Error loading .env file, relying on environment variables")
	}

	mongoURI := os.Getenv("MONGODB_URI")
	if mongoURI == "" {
		log.Fatal("MONGODB_URI is not set in environment")
	}

	// Connect to MongoDB
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	clientOptions := options.Client().ApplyURI(mongoURI)
	client, err = mongo.Connect(ctx, clientOptions)
	if err != nil {
		log.Fatal(err)
	}

	err = client.Ping(ctx, nil)
	if err != nil {
		log.Fatal("Could not ping MongoDB:", err)
	}
	log.Println("Successfully connected to MongoDB!")

	dbName := "news.db" // default in the node app
	reelsCollection = client.Database(dbName).Collection("reels")

	go manager.start()

	http.HandleFunc("/ws/reels", handleReelsWebSocket)
	http.HandleFunc("/internal/broadcast", handleInternalBroadcast)

	port := os.Getenv("GO_PORT")
	if port == "" {
		port = "8081"
	}

	log.Printf("Golang WebSocket server starting on port %s", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}

func handleReelsWebSocket(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("Error upgrading to websocket:", err)
		return
	}
	manager.register <- conn

	// Send initial payload of recent reels immediately on connection
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	findOptions := options.Find()
	findOptions.SetSort(bson.D{{Key: "published_at", Value: -1}})
	findOptions.SetLimit(100)

	cursor, err := reelsCollection.Find(ctx, bson.M{"is_active": true}, findOptions)
	if err == nil {
		var reels []bson.M
		if err = cursor.All(ctx, &reels); err == nil {
			// Convert _id to id for the frontend
			for i, reel := range reels {
				if id, ok := reel["_id"]; ok {
					reel["id"] = id
					reels[i] = reel
				}
			}

			payload, _ := json.Marshal(map[string]interface{}{
				"type": "initial_reels",
				"data": reels,
			})
			conn.WriteMessage(websocket.TextMessage, payload)
		}
	} else {
		log.Println("Error fetching initial reels:", err)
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
