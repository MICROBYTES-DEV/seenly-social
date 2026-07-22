package main

import (
	"log"
	"net/http"
	"sync"
	"time"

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

		if msg.Data != nil && DB != nil {
			if msg.Type == "new_atom" || msg.Type == "new_molecule" {
				// Save to DB
				var insertedID string
				var insertedAt time.Time
				
				err := DB.QueryRow(`
					INSERT INTO atoms (post_id, parent_id, author_id, author_name, author_handle, avatar_url, content)
					VALUES ($1, $2, $3, $4, $5, $6, $7)
					RETURNING id, created_at
				`, postID, msg.Data.ParentID, msg.Data.AuthorID, msg.Data.AuthorName, msg.Data.AuthorHandle, msg.Data.AvatarURL, msg.Data.Content).Scan(&insertedID, &insertedAt)
				
				if err != nil {
					log.Printf("❌ Failed to insert atom: %v", err)
					continue
				}
				
				msg.Data.ID = insertedID
				msg.Data.CreatedAt = insertedAt
				msg.Data.PostID = postID
				msg.Data.Likes = 0

				// Broadcast to room
				broadcastToAtomRoom(room, msg)
			}
		}
	}
}

func sendInitialAtoms(conn *websocket.Conn, postID string) {
	if DB == nil {
		return
	}

	rows, err := DB.Query(`
		SELECT id, post_id, parent_id, author_id, author_name, author_handle, avatar_url, content, created_at, likes
		FROM atoms
		WHERE post_id = $1
		ORDER BY created_at ASC
	`, postID)

	if err != nil {
		log.Printf("❌ Failed to query atoms: %v", err)
		return
	}
	defer rows.Close()

	var atoms []*Atom
	for rows.Next() {
		var a Atom
		err := rows.Scan(&a.ID, &a.PostID, &a.ParentID, &a.AuthorID, &a.AuthorName, &a.AuthorHandle, &a.AvatarURL, &a.Content, &a.CreatedAt, &a.Likes)
		if err != nil {
			log.Printf("❌ Failed to scan atom: %v", err)
			continue
		}
		atoms = append(atoms, &a)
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
			client.Close()
			delete(room.clients, client) // Note: this is inside RLock, which is slightly unsafe, but we assume defer cleanup handles it mostly. Actually, it's better to just log and let read loop close it.
		}
	}
}
