package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/gorilla/websocket"
)

type Atom struct {
	ID           string    `json:"id"`
	PostID       string    `json:"post_id"`
	ParentID     *string   `json:"parent_id"` // null for Atom, set for Molecule
	AuthorID     string    `json:"author_id"`
	AuthorName   string    `json:"author_name"`
	AuthorHandle string    `json:"author_handle"`
	AvatarURL    string    `json:"avatar_url"`
	Content      string    `json:"content"`
	CreatedAt    time.Time `json:"created_at"`
	Likes        int       `json:"likes"`
}

type AtomMessage struct {
	Type     string  `json:"type"`      // "init", "new_atom", "new_molecule", "like"
	Data     *Atom   `json:"data"`      // The single item being added/updated
	Atoms    []*Atom `json:"atoms"`     // Used for "init"
}

// Map post_id to connected clients
type AtomRoom struct {
	clients map[*websocket.Conn]bool
	mutex   sync.RWMutex
}

var (
	atomRooms = make(map[string]*AtomRoom)
	roomsLock sync.RWMutex
)

func getOrCreateAtomRoom(postID string) *AtomRoom {
	roomsLock.Lock()
	defer roomsLock.Unlock()
	if room, exists := atomRooms[postID]; exists {
		return room
	}
	room := &AtomRoom{
		clients: make(map[*websocket.Conn]bool),
	}
	atomRooms[postID] = room
	return room
}

func handleAtomsWebSocket(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("❌ Failed to upgrade to websocket: %v", err)
		return
	}

	postID := r.URL.Query().Get("post_id")
	if postID == "" {
		log.Println("⚠️ Atoms WS connection missing post_id")
		conn.Close()
		return
	}

	room := getOrCreateAtomRoom(postID)
	
	room.mutex.Lock()
	room.clients[conn] = true
	room.mutex.Unlock()

	defer func() {
		room.mutex.Lock()
		delete(room.clients, conn)
		room.mutex.Unlock()
		conn.Close()
	}()

	// 1. Send existing atoms for this post
	sendInitialAtoms(conn, postID)

	// 2. Listen for new incoming atoms/molecules
	for {
		var msg AtomMessage
		err := conn.ReadJSON(&msg)
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("Atoms WS error: %v", err)
			}
			break
		}

		if msg.Data != nil && SupabaseURL != "" {
			if msg.Type == "new_atom" || msg.Type == "new_molecule" {
				// Save to DB via REST API
				msg.Data.PostID = postID
				
				if msg.Data.ID == "" {
					msg.Data.ID = uuid.New().String()
				}
				if msg.Data.CreatedAt.IsZero() {
					msg.Data.CreatedAt = time.Now()
				}
				
				payload, err := json.Marshal(msg.Data)
				if err != nil {
					continue
				}

				url := fmt.Sprintf("%s/rest/v1/atoms", SupabaseURL)
				req, _ := http.NewRequest("POST", url, bytes.NewBuffer(payload))
				req.Header.Add("apikey", SupabaseKey)
				req.Header.Add("Authorization", "Bearer "+SupabaseKey)
				req.Header.Add("Content-Type", "application/json")
				req.Header.Add("Prefer", "return=representation")

				client := &http.Client{Timeout: 10 * time.Second}
				resp, err := client.Do(req)
				
				if err != nil {
					log.Printf("❌ Failed to insert atom: %v", err)
					continue
				}
				
				if resp.StatusCode >= 400 {
					body, _ := io.ReadAll(resp.Body)
					log.Printf("❌ Supabase POST error: %s", string(body))
					resp.Body.Close()
					continue
				}

				// Get inserted row to retrieve the generated ID and timestamp
				var returned []Atom
				if err := json.NewDecoder(resp.Body).Decode(&returned); err == nil && len(returned) > 0 {
					msg.Data = &returned[0]
				}
				resp.Body.Close()

				// Broadcast to room
				broadcastToAtomRoom(room, msg)
			}
		}
	}
}

func sendInitialAtoms(conn *websocket.Conn, postID string) {
	if SupabaseURL == "" || SupabaseKey == "" {
		return
	}

	url := fmt.Sprintf("%s/rest/v1/atoms?post_id=eq.%s&order=created_at.asc", SupabaseURL, postID)
	req, err := http.NewRequest("GET", url, nil)
	if err != nil {
		log.Printf("❌ Failed to create request: %v", err)
		return
	}

	req.Header.Add("apikey", SupabaseKey)
	req.Header.Add("Authorization", "Bearer "+SupabaseKey)

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		log.Printf("❌ Failed to fetch atoms: %v", err)
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		log.Printf("❌ Supabase API error: %s", string(body))
		return
	}

	var atoms []*Atom
	if err := json.NewDecoder(resp.Body).Decode(&atoms); err != nil {
		log.Printf("❌ Failed to decode atoms: %v", err)
		return
	}

	msg := AtomMessage{
		Type:  "init",
		Atoms: atoms,
	}
	
	if err := conn.WriteJSON(msg); err != nil {
		log.Printf("❌ Failed to send initial atoms: %v", err)
	}
}

func broadcastToAtomRoom(room *AtomRoom, msg AtomMessage) {
	room.mutex.RLock()
	defer room.mutex.RUnlock()

	for client := range room.clients {
		err := client.WriteJSON(msg)
		if err != nil {
			log.Printf("❌ Error broadcasting to atom client: %v", err)
			// Let the client's read loop handle the cleanup and closure
		}
	}
}
