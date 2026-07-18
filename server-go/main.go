package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"sync"

	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  2048,
	WriteBufferSize: 2048,
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

// Payload is the universal carrier for ALL events (Messages, E2EE Keys, WebRTC Signals)
type Payload struct {
	Type     string          `json:"type"`      // chat_message, typing, status, key_exchange, call_offer...
	SenderID string          `json:"sender_id"` // Who sent it
	TargetID string          `json:"target_id"` // Who should receive it (empty for broadcast/groups)
	Data     json.RawMessage `json:"data"`      // Encrypted data or signal info
}

type Client struct {
	hub    *Hub
	conn   *websocket.Conn
	send   chan []byte
	userID string // Assigned when they send an 'identify' or first message
}

type Hub struct {
	clients    map[*Client]bool
	users      map[string]*Client // Map UserID to their active Client
	broadcast  chan []byte
	register   chan *Client
	unregister chan *Client
	mu         sync.Mutex
}

func newHub() *Hub {
	return &Hub{
		clients:    make(map[*Client]bool),
		users:      make(map[string]*Client),
		broadcast:  make(chan []byte),
		register:   make(chan *Client),
		unregister: make(chan *Client),
	}
}

func (h *Hub) run() {
	for {
		select {
		case client := <-h.register:
			h.mu.Lock()
			h.clients[client] = true
			h.mu.Unlock()
			log.Println("New WebSocket client connected")

		case client := <-h.unregister:
			h.mu.Lock()
			if _, ok := h.clients[client]; ok {
				if client.userID != "" {
					delete(h.users, client.userID)
					log.Printf("User %s disconnected", client.userID)
				}
				delete(h.clients, client)
				close(client.send)
			}
			h.mu.Unlock()

		case message := <-h.broadcast:
			var p Payload
			json.Unmarshal(message, &p)

			h.mu.Lock()
			// If it's an identify event, register the user ID
			if p.Type == "identify" || p.SenderID != "" {
				// Find the client that sent this message (we have to search by IP or rely on the sender passing their ID)
				// For a production app, auth token should be used, but here we just map it.
			}

			// Targeted Routing (Zero Bandwidth Waste)
			if p.TargetID != "" {
				if targetClient, ok := h.users[p.TargetID]; ok {
					select {
					case targetClient.send <- message:
					default:
						close(targetClient.send)
						delete(h.clients, targetClient)
						delete(h.users, p.TargetID)
					}
				}
			} else {
				// Broadcast to everyone (Group Chats or general status)
				for client := range h.clients {
					select {
					case client.send <- message:
					default:
						close(client.send)
						delete(h.clients, client)
						if client.userID != "" {
							delete(h.users, client.userID)
						}
					}
				}
			}
			h.mu.Unlock()
		}
	}
}

func (c *Client) readPump(hub *Hub) {
	defer func() {
		hub.unregister <- c
		c.conn.Close()
	}()

	for {
		_, message, err := c.conn.ReadMessage()
		if err != nil {
			break
		}

		var p Payload
		if err := json.Unmarshal(message, &p); err == nil {
			// Register UserID on first message or identify event
			if p.SenderID != "" && c.userID == "" {
				hub.mu.Lock()
				c.userID = p.SenderID
				hub.users[p.SenderID] = c
				hub.mu.Unlock()
				log.Printf("Registered UserID: %s", p.SenderID)
			}

			if p.Type == "chat_message" {
				fmt.Printf("\n--- 🔒 SERVER INTERCEPT (E2EE PROOF) ---\n")
				fmt.Printf("Routing event [%s] from [%s] to [%s]\n", p.Type, p.SenderID, p.TargetID)
				fmt.Printf("Server can only see: %s\n", string(p.Data))
				fmt.Printf("----------------------------------------\n\n")
			}
			
			// Push into pipeline
			hub.broadcast <- message
		}
	}
}

func (c *Client) writePump() {
	defer func() {
		c.conn.Close()
	}()
	for {
		select {
		case message, ok := <-c.send:
			if !ok {
				c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}
			w, err := c.conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			w.Write(message)
			if err := w.Close(); err != nil {
				return
			}
		}
	}
}

func handleWebSocket(hub *Hub, w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("Upgrade error:", err)
		return
	}
	client := &Client{hub: hub, conn: conn, send: make(chan []byte, 256)}
	hub.register <- client
	go client.writePump()
	go client.readPump(hub)
}

func main() {
	fmt.Println("⚡ Starting Advanced Golang E2EE & WebRTC Routing Engine...")
	hub := newHub()
	go hub.run()

	http.HandleFunc("/ws", func(w http.ResponseWriter, r *http.Request) {
		handleWebSocket(hub, w, r)
	})

	err := http.ListenAndServe(":8080", nil)
	if err != nil {
		log.Fatal("ListenAndServe: ", err)
	}
}
